import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  RateLimiter,
  SessionManager,
  delay,
  extractBearerToken,
  getClientIp,
  hashClientIp,
  isSameOriginOrAllowed,
  isTurnstileEnabled,
  logSecurityEvent,
  verifyTurnstileToken,
} from './server/security.ts';
import { KopungServerStore } from './server/store.ts';
import { ALLOWED_ABOUT_SLOTS, isPlainObject } from './src/shared/validation.ts';
import type { AboutPhotoSlotKey } from './src/types/kopung.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const store = new KopungServerStore();
const sessions = new SessionManager();
const limiter = new RateLimiter();

// Periodic cleanup of expired rate-limit buckets
const pruneTimer = setInterval(() => limiter.prune(), 15 * 60 * 1000);
pruneTimer.unref?.();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// ---------- SECURITY HEADERS & CORS ----------

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  const proto = req.headers['x-forwarded-proto'];
  if (IS_PROD || proto === 'https') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  // Compatible with Google Fonts, Google Maps embed, Cloudflare Turnstile, Cloudflare Web Analytics, and AI Studio iframe preview
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "frame-src 'self' https://www.google.com https://maps.google.com https://challenges.cloudflare.com",
    "connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com",
  ].join('; ');
  res.setHeader('Content-Security-Policy', csp);

  // Prevent search engines from indexing API responses and admin panel routes
  if (
    req.path === '/api' ||
    req.path.startsWith('/api/') ||
    req.path === '/admin' ||
    req.path.startsWith('/admin/')
  ) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  // Strict origin-checked CORS for API routes (never wildcard on authenticated routes)
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
    const origin = req.headers.origin;
    if (origin && isSameOriginOrAllowed(req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, Idempotency-Key'
      );
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PUT, PATCH, DELETE, OPTIONS'
      );
    }
    if (req.method === 'OPTIONS') {
      res.status(origin && !isSameOriginOrAllowed(req) ? 403 : 204).end();
      return;
    }
  }

  next();
});

// Origin / CSRF defense on state-changing API requests
function verifyOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (!isSameOriginOrAllowed(req)) {
      logSecurityEvent('auth.unauthorized_access', {
        reason: 'origin_mismatch',
        path: req.path,
        ipHash: hashClientIp(getClientIp(req)),
      });
      res.status(403).json({ error: 'Asal permintaan tidak diizinkan.' });
      return;
    }
  }
  next();
}

const smallJson = express.json({ limit: '16kb', strict: true });
const mediaJson = express.json({ limit: '4mb', strict: true });

// Rate limit middleware for authenticated/admin APIs
function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const ipHash = hashClientIp(getClientIp(req));
  const rate = limiter.check(`admin-api:${ipHash}`, 120, 60 * 1000);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({ error: 'Terlalu banyak permintaan. Coba sebentar lagi.' });
    return;
  }
  limiter.record(`admin-api:${ipHash}`, 60 * 1000);

  const token = extractBearerToken(req);
  const session = sessions.validateSession(token);
  if (!session) {
    logSecurityEvent('auth.unauthorized_access', {
      path: req.path,
      method: req.method,
      ipHash,
    });
    res.status(401).json({ error: 'Sesi admin tidak valid atau sudah berakhir.' });
    return;
  }
  next();
}

// ---------- HEALTH & PUBLIC API ----------

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.get('/api/public/bootstrap', (_req: Request, res: Response) => {
  const snapshot = store.getPublicSnapshot();
  res.json({
    ...snapshot,
    turnstileSiteKey: isTurnstileEnabled()
      ? process.env.TURNSTILE_SITE_KEY!.trim()
      : null,
  });
});

app.post(
  '/api/comments',
  verifyOrigin,
  smallJson,
  async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const ipHash = hashClientIp(ip);

    if (!store.isNotesBoardOpen()) {
      logSecurityEvent('comment.board_closed', { ipHash });
      res.status(403).json({
        error: 'Pengiriman catatan baru sedang ditutup sementara.',
      });
      return;
    }

    // Rate limiting: max 1 comment / 60s AND max 5 / hour per IP
    const burst = limiter.check(`comment-burst:${ipHash}`, 1, 60 * 1000);
    if (!burst.allowed) {
      logSecurityEvent('comment.rate_limited', { ipHash, scope: 'burst' });
      res.setHeader('Retry-After', String(burst.retryAfterSec));
      res.status(429).json({
        error: `Tunggu ${burst.retryAfterSec} detik sebelum mengirim catatan berikutnya.`,
      });
      return;
    }

    const hourly = limiter.check(`comment-hour:${ipHash}`, 5, 60 * 60 * 1000);
    if (!hourly.allowed) {
      logSecurityEvent('comment.rate_limited', { ipHash, scope: 'hourly' });
      res.setHeader('Retry-After', String(hourly.retryAfterSec));
      res.status(429).json({
        error: 'Batas pengiriman catatan per jam tercapai. Coba lagi nanti.',
      });
      return;
    }

    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Format permintaan tidak valid.' });
      return;
    }

    // Cloudflare Turnstile server-side verification when enabled
    if (isTurnstileEnabled()) {
      const check = await verifyTurnstileToken(req.body.turnstileToken, ip);
      if (!check.ok) {
        logSecurityEvent('comment.turnstile_failed', { ipHash });
        res.status(403).json({ error: check.error || 'Verifikasi keamanan gagal.' });
        return;
      }
    }

    const idempotencyHeader = req.headers['idempotency-key'];
    const idempotencyKey =
      typeof idempotencyHeader === 'string' && idempotencyHeader.trim()
        ? idempotencyHeader.trim()
        : req.body.clientRequestId;

    const result = store.submitComment({
      nama: req.body.nama,
      pesan: req.body.pesan,
      warna: req.body.warna,
      honeypot: req.body.website,
      idempotencyKey,
    });

    if (!result.ok) {
      if (result.code === 'board_closed') {
        logSecurityEvent('comment.board_closed', { ipHash });
      } else if (result.code === 'spam') {
        logSecurityEvent('comment.spam_blocked', { ipHash });
      } else if (result.code === 'duplicate') {
        logSecurityEvent('comment.duplicate_blocked', { ipHash });
      } else {
        logSecurityEvent('validation.rejected', { ipHash, path: '/api/comments' });
      }
      res.status(result.status).json({ error: result.error });
      return;
    }

    if (!result.deduplicated) {
      limiter.record(`comment-burst:${ipHash}`, 60 * 1000);
      limiter.record(`comment-hour:${ipHash}`, 60 * 60 * 1000);
      logSecurityEvent('comment.created', {
        ipHash,
        publishedImmediately: result.publishedImmediately,
      });
    }

    res.status(result.deduplicated ? 200 : 201).json({
      note: result.note,
      publishedImmediately: result.publishedImmediately,
      deduplicated: result.deduplicated,
    });
  }
);

app.post('/api/comments/:id/report', verifyOrigin, smallJson, (req: Request, res: Response) => {
  const ipHash = hashClientIp(getClientIp(req));
  const rate = limiter.check(`report:${ipHash}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({ error: 'Terlalu banyak laporan. Coba lagi nanti.' });
    return;
  }

  const noteId = String(req.params.id || '').slice(0, 80);
  const result = store.reportComment(noteId, ipHash);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  limiter.record(`report:${ipHash}`, 15 * 60 * 1000);
  if (!result.alreadyReported) {
    logSecurityEvent('comment.reported', { ipHash, noteId });
  }
  res.json({ ok: true, alreadyReported: result.alreadyReported });
});

// ---------- AUTH API ----------

app.get('/api/auth/status', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  const session = sessions.validateSession(token);
  res.json({
    setupRequired: store.isSetupRequired(),
    envOverride: store.isEnvPasswordOverrideActive(),
    authenticated: Boolean(session),
    expiresAt: session?.expiresAt,
  });
});

app.post('/api/auth/setup', verifyOrigin, smallJson, async (req: Request, res: Response) => {
  const ipHash = hashClientIp(getClientIp(req));
  const rate = limiter.check(`auth-setup:${ipHash}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
    return;
  }
  limiter.record(`auth-setup:${ipHash}`, 15 * 60 * 1000);

  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Permintaan tidak valid.' });
    return;
  }

  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const result = await store.claimInitialAdmin(password);
  if (!result.ok) {
    logSecurityEvent('auth.setup_rejected', { ipHash, status: result.status });
    res.status(result.status).json({ error: result.error });
    return;
  }

  const session = sessions.createSession(ipHash);
  logSecurityEvent('auth.setup_claimed', { ipHash });
  res.status(201).json({ token: session.token, expiresAt: session.expiresAt });
});

app.post('/api/auth/login', verifyOrigin, smallJson, async (req: Request, res: Response) => {
  const ipHash = hashClientIp(getClientIp(req));
  const ipKey = `login-ip:${ipHash}`;
  const acctKey = 'login-account:admin';

  const ipCheck = limiter.check(ipKey, 10, 15 * 60 * 1000);
  const acctCheck = limiter.check(acctKey, 5, 15 * 60 * 1000);
  if (!ipCheck.allowed || !acctCheck.allowed) {
    const retryAfter = Math.max(ipCheck.retryAfterSec, acctCheck.retryAfterSec);
    logSecurityEvent('auth.login_throttled', { ipHash, retryAfterSec: retryAfter });
    res.setHeader('Retry-After', String(retryAfter));
    res.status(429).json({
      error: `Terlalu banyak percobaan masuk. Tunggu ${retryAfter} detik lalu coba lagi.`,
      retryAfterSec: retryAfter,
    });
    return;
  }

  if (store.isSetupRequired()) {
    res.status(409).json({
      error: 'Admin belum diaktifkan. Silakan buat password admin pertama kali.',
      setupRequired: true,
    });
    return;
  }

  const password =
    isPlainObject(req.body) && typeof req.body.password === 'string'
      ? req.body.password
      : '';

  const ok = await store.verifyAdminPassword(password);
  if (!ok) {
    const ipFail = limiter.recordLoginFailure(ipKey, 10, 15 * 60 * 1000, 15 * 60 * 1000);
    const acctFail = limiter.recordLoginFailure(acctKey, 5, 15 * 60 * 1000, 15 * 60 * 1000);
    if (ipFail.lockedOut) {
      logSecurityEvent('auth.credential_stuffing_detected', { ipHash });
    }
    logSecurityEvent('auth.login_failed', { ipHash });
    await delay(Math.max(ipFail.progressiveDelayMs, acctFail.progressiveDelayMs));
    res.status(401).json({ error: 'Kredensial tidak valid.' });
    return;
  }

  limiter.reset(ipKey);
  limiter.reset(acctKey);
  const session = sessions.createSession(ipHash);
  logSecurityEvent('auth.login_success', { ipHash });
  res.json({ token: session.token, expiresAt: session.expiresAt });
});

app.post('/api/auth/logout', verifyOrigin, (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    sessions.revokeSession(token);
    logSecurityEvent('auth.logout', { ipHash: hashClientIp(getClientIp(req)) });
  }
  res.json({ ok: true });
});

app.post(
  '/api/auth/password',
  verifyOrigin,
  requireAdmin,
  smallJson,
  async (req: Request, res: Response) => {
    const ipHash = hashClientIp(getClientIp(req));
    if (!isPlainObject(req.body)) {
      res.status(400).json({ error: 'Permintaan tidak valid.' });
      return;
    }
    const currentPassword =
      typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    const result = await store.changeAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      logSecurityEvent('auth.login_failed', { ipHash, context: 'password_change' });
      res.status(result.status).json({ error: result.error });
      return;
    }

    // Revoke all previous sessions and issue one fresh token for current device
    sessions.revokeAllSessions();
    const session = sessions.createSession(ipHash);
    logSecurityEvent('auth.password_changed', { ipHash });
    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  }
);

// ---------- PROTECTED ADMIN API ----------

app.get('/api/admin/bootstrap', requireAdmin, (_req: Request, res: Response) => {
  const snapshot = store.getAdminSnapshot();
  res.json({
    ...snapshot,
    security: {
      turnstileEnabled: isTurnstileEnabled(),
      envPasswordOverride: store.isEnvPasswordOverrideActive(),
      storageMode: 'atomic-file',
      activeSessions: sessions.getActiveCount(),
      commentAutoApprove: snapshot.settings.commentAutoApprove,
      notesBoardOpen: snapshot.settings.notesBoardOpen,
    },
  });
});

app.post('/api/admin/menus', verifyOrigin, requireAdmin, mediaJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format data menu tidak valid.' });
    return;
  }
  const result = store.createMenu(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ item: result.item });
});

app.put('/api/admin/menus/:id', verifyOrigin, requireAdmin, mediaJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format data menu tidak valid.' });
    return;
  }
  const result = store.updateMenu(String(req.params.id), req.body);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ item: result.item });
});

app.delete('/api/admin/menus/:id', verifyOrigin, requireAdmin, (req: Request, res: Response) => {
  const ok = store.deleteMenu(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Menu tidak ditemukan.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/categories', verifyOrigin, requireAdmin, smallJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format data kategori tidak valid.' });
    return;
  }
  const result = store.createCategory(req.body.nama, req.body.catatan);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ category: result.category });
});

app.put('/api/admin/categories/reorder', verifyOrigin, requireAdmin, smallJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format urutan kategori tidak valid.' });
    return;
  }
  const categories = store.reorderCategories(req.body.orderedIds);
  res.json({ categories });
});

app.put('/api/admin/categories/:id', verifyOrigin, requireAdmin, smallJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format data kategori tidak valid.' });
    return;
  }
  const result = store.updateCategory(String(req.params.id), req.body);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ category: result.category });
});

app.delete('/api/admin/categories/:id', verifyOrigin, requireAdmin, (req: Request, res: Response) => {
  const ok = store.deleteCategory(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    return;
  }
  res.json({ ok: true });
});

app.put('/api/admin/settings', verifyOrigin, requireAdmin, mediaJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format pengaturan tidak valid.' });
    return;
  }
  const result = store.updateSettings(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ settings: result.settings, warnings: result.warnings });
});

app.put('/api/admin/about-photos/:slot', verifyOrigin, requireAdmin, mediaJson, (req: Request, res: Response) => {
  const slot = String(req.params.slot) as AboutPhotoSlotKey;
  if (!ALLOWED_ABOUT_SLOTS.includes(slot)) {
    res.status(400).json({ error: 'Slot foto tidak valid.' });
    return;
  }
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format foto tidak valid.' });
    return;
  }
  const result = store.updateAboutPhoto(slot, req.body);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ photo: result.photo });
});

app.put('/api/admin/instagram-tiles/:id', verifyOrigin, requireAdmin, mediaJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format tile Instagram tidak valid.' });
    return;
  }
  const result = store.updateInstagramTile(String(req.params.id), req.body);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ tile: result.tile });
});

app.patch('/api/admin/notes/:id/status', verifyOrigin, requireAdmin, smallJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format status tidak valid.' });
    return;
  }
  const result = store.updateNoteStatus(String(req.params.id), req.body.status);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ note: result.note });
});

app.post('/api/admin/notes/bulk', verifyOrigin, requireAdmin, smallJson, (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Format aksi massal tidak valid.' });
    return;
  }
  const result = store.bulkModerateNotes(req.body.ids, req.body.action);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true, count: result.count });
});

app.delete('/api/admin/notes/:id', verifyOrigin, requireAdmin, (req: Request, res: Response) => {
  const ok = store.deleteNote(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Catatan tidak ditemukan.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/backup', requireAdmin, (req: Request, res: Response) => {
  logSecurityEvent('backup.exported', { ipHash: hashClientIp(getClientIp(req)) });
  res.json(store.exportBackupV2());
});

app.post('/api/admin/backup/import', verifyOrigin, requireAdmin, mediaJson, (req: Request, res: Response) => {
  const ipHash = hashClientIp(getClientIp(req));
  const result = store.importBackup(req.body);
  if (!result.ok) {
    logSecurityEvent('backup.import_rejected', { ipHash });
    res.status(400).json({ error: result.error });
    return;
  }
  logSecurityEvent('backup.imported', { ipHash, sourceVersion: result.sourceVersion });
  res.json({ ok: true, sourceVersion: result.sourceVersion });
});

app.post('/api/admin/reset', verifyOrigin, requireAdmin, (req: Request, res: Response) => {
  store.resetContentToSeed();
  logSecurityEvent('admin.reset', { ipHash: hashClientIp(getClientIp(req)) });
  res.json({ ok: true });
});

// Unknown API route returns JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

// Body parse / oversized / unexpected errors (never leak stack traces)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const anyErr = err as { type?: string; status?: number };
  if (anyErr?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Ukuran payload melebihi batas yang diizinkan.' });
    return;
  }
  if (anyErr?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Format JSON tidak valid.' });
    return;
  }
  res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

// ---------- STATIC / VITE FRONTEND ----------

async function startServer() {
  const KNOWN_SPA_ROUTES = new Set([
    '/',
    '/menu',
    '/tentang',
    '/kontak',
    '/admin',
    '/admin/login',
    '/admin/menu',
    '/admin/kategori',
    '/admin/halaman',
    '/admin/logo',
    '/admin/foto-tentang',
    '/admin/catatan',
    '/admin/pengaturan',
  ]);
  const MISSING_ASSET_RE =
    /^\/assets\/|\.(?:js|mjs|cjs|css|map|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|json|xml|txt)$/i;

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');

    // Explicit SEO endpoints with clean Content-Type and caching
    app.get('/robots.txt', (_req: Request, res: Response) => {
      const file = path.join(distDir, 'robots.txt');
      if (fs.existsSync(file)) {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.sendFile(file);
        return;
      }
      res.status(404).type('text/plain').send('Not found');
    });

    app.get('/sitemap.xml', (_req: Request, res: Response) => {
      const file = path.join(distDir, 'sitemap.xml');
      if (fs.existsSync(file)) {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.sendFile(file);
        return;
      }
      res.status(404).type('text/plain').send('Not found');
    });

    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
        fallthrough: true,
      })
    );
    app.use(
      '/src/assets/images',
      express.static(path.join(distDir, 'src/assets/images'), {
        maxAge: '7d',
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );

    // SPA fallback for BrowserRouter clean URLs
    app.get('*', (req: Request, res: Response) => {
      const cleanPath =
        req.path === '/' ? '/' : req.path.replace(/\/+$/, '');

      // Never return HTML for missing static assets
      if (MISSING_ASSET_RE.test(req.path)) {
        res.status(404).type('text/plain').send('Asset not found.');
        return;
      }

      const indexHtml = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtml)) {
        res.status(404).send('Build belum tersedia. Jalankan npm run build.');
        return;
      }

      res.setHeader('Cache-Control', 'no-cache');
      const status = KNOWN_SPA_ROUTES.has(cleanPath) ? 200 : 404;
      res.status(status).sendFile(indexHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const adminHashValid = store.isEnvPasswordHashValid();
    if (!adminHashValid) {
      console.error(
        JSON.stringify({
          ts: new Date().toISOString(),
          level: 'error',
          event: 'auth.invalid_env_hash_format',
          hint: 'ADMIN_PASSWORD_HASH harus berformat scrypt$<salt>$<hex>, scrypt:<salt>:<hex>, atau bcrypt ($2a$/$2b$/$2y$).',
        })
      );
    }
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: 'info',
        event: 'server.started',
        port: PORT,
        env: IS_PROD ? 'production' : 'development',
        setupRequired: store.isSetupRequired(),
        turnstileEnabled: isTurnstileEnabled(),
        adminHashValid,
      })
    );
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
