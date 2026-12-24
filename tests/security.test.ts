import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, before, after } from 'node:test';
import {
  detectCommentSpam,
  isValidOperatingTime,
  normalizeNoteStatus,
  sanitizeGoogleMapsSrc,
  sanitizeSafeHttpUrl,
  sanitizeSvgContent,
  validateAdminPasswordStrength,
  validateBackupPayload,
} from '../src/shared/validation.ts';
import bcrypt from 'bcryptjs';
import {
  RateLimiter,
  SessionManager,
  hashPassword,
  isSupportedPasswordHashFormat,
  verifyPasswordHash,
} from '../server/security.ts';
import { KopungServerStore } from '../server/store.ts';
import { DEFAULT_MAPS_DIRECT_URL, DEFAULT_MAPS_EMBED_URL, INITIAL_SEED_DATA } from '../src/data/seedData.ts';

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe('Sanitization & validation', () => {
  it('blocks malicious SVG payloads and allows clean minimal SVG', () => {
    const payloads = [
      '<svg><script>alert(1)</script></svg>',
      '<svg/onload=alert(1)></svg>',
      '<svg><scr<script></script>ipt>alert(1)</scr</script>ipt></svg>',
      '<svg><foreignObject><body onload=alert(1)></body></foreignObject></svg>',
      '<svg><style>@import url(https://evil.test/x.css);</style></svg>',
      '<svg><set attributeName="href" to="javascript:alert(1)"/></svg>',
      '<svg><image href="https://evil.test/track.png"/></svg>',
      '<svg><use xlink:href="javascript:alert(1)"/></svg>',
      '<svg><path d="M0 0" onclick="alert(1)"/></svg>',
      '<svg><a href="&#106;avascript:alert(1)"><text>x</text></a></svg>',
    ];

    for (const p of payloads) {
      assert.equal(sanitizeSvgContent(p), null, `Expected payload rejected: ${p}`);
    }

    const clean = sanitizeSvgContent(
      '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#1B2C57" /></svg>'
    );
    assert.ok(clean && clean.startsWith('<svg') && clean.endsWith('</svg>'));
    assert.ok(clean.includes('xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(clean.includes('<circle'));
  });

  it('restricts Google Maps embed URL strictly to Google Maps embed paths', () => {
    const fallback = 'https://www.google.com/maps/embed?pb=fallback';
    assert.equal(sanitizeGoogleMapsSrc('https://accounts.google.com/ServiceLogin', fallback), fallback);
    assert.equal(sanitizeGoogleMapsSrc('https://evil.com/maps/embed', fallback), fallback);
    assert.equal(sanitizeGoogleMapsSrc('javascript:alert(1)', fallback), fallback);
    assert.equal(sanitizeGoogleMapsSrc('http://www.google.com/maps/embed?pb=1', fallback), fallback);

    const valid = 'https://www.google.com/maps/embed?pb=!1m18!1m12';
    assert.equal(sanitizeGoogleMapsSrc(valid, fallback), valid);
    assert.equal(sanitizeGoogleMapsSrc(`<iframe src="${valid}"></iframe>`, fallback), valid);
  });

  it('blocks javascript:, data:, and credentialed URLs in sanitizeSafeHttpUrl', () => {
    assert.equal(sanitizeSafeHttpUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeSafeHttpUrl('data:text/html,<script>alert(1)</script>'), '');
    assert.equal(sanitizeSafeHttpUrl('https://user:pass@example.com'), '');
    assert.equal(sanitizeSafeHttpUrl('https://instagram.com/kedai.kopung'), 'https://instagram.com/kedai.kopung');
  });

  it('validates HH.MM operating hours and password strength', () => {
    assert.equal(isValidOperatingTime('17.00'), true);
    assert.equal(isValidOperatingTime('23:30'), true);
    assert.equal(isValidOperatingTime('25.99'), false);
    assert.equal(isValidOperatingTime('pagi'), false);

    assert.equal(validateAdminPasswordStrength('admin123').ok, false);
    assert.equal(validateAdminPasswordStrength('admin12345').ok, false);
    assert.equal(validateAdminPasswordStrength('abcdefghij').ok, false);
    assert.equal(validateAdminPasswordStrength('KopungAman2026!').ok, true);
  });

  it('maps legacy note statuses and detects comment spam', () => {
    assert.equal(normalizeNoteStatus('baru'), 'pending');
    assert.equal(normalizeNoteStatus('terbit'), 'approved');
    assert.equal(normalizeNoteStatus('disembunyikan'), 'hidden');
    assert.equal(normalizeNoteStatus('dilaporkan'), 'reported');

    assert.equal(detectCommentSpam('Budi', 'Kopi susunya enak sekali!').isSpam, false);
    assert.equal(detectCommentSpam('Spammer', 'Kunjungi https://evil.test sekarang').isSpam, true);
    assert.equal(detectCommentSpam('Bot', 'Slot gacor maxwin hari ini').isSpam, true);
    assert.equal(detectCommentSpam('Bot', 'aaaaaaaaaaaaaaa').isSpam, true);
  });
});

describe('Auth, sessions, and rate limiting', () => {
  it('hashes passwords with scrypt and verifies scrypt$, scrypt:, and bcrypt hashes', async () => {
    const hash = await hashPassword('KopungSecret2026!');
    assert.ok(hash.startsWith('scrypt$'));
    assert.equal(isSupportedPasswordHashFormat(hash), true);
    assert.equal(await verifyPasswordHash('KopungSecret2026!', hash), true);
    assert.equal(await verifyPasswordHash('WrongPass123!', hash), false);
    assert.equal(await verifyPasswordHash('KopungSecret2026!', 'plaintext'), false);

    // Colon-delimited scrypt format (legacy .env.example compatibility)
    const colonHash = hash.replaceAll('$', ':');
    assert.equal(isSupportedPasswordHashFormat(colonHash), true);
    assert.equal(await verifyPasswordHash('KopungSecret2026!', colonHash), true);
    assert.equal(await verifyPasswordHash('WrongPass123!', colonHash), false);

    // Standard bcrypt ($2b$, $2a$, $2y$) hashes
    const bcryptHash2b = await bcrypt.hash('KopungBcrypt2026!', 10);
    const bcryptHash2y = `$2y$${bcryptHash2b.slice(4)}`;
    assert.equal(isSupportedPasswordHashFormat(bcryptHash2b), true);
    assert.equal(isSupportedPasswordHashFormat(bcryptHash2y), true);
    assert.equal(await verifyPasswordHash('KopungBcrypt2026!', bcryptHash2b), true);
    assert.equal(await verifyPasswordHash('KopungBcrypt2026!', bcryptHash2y), true);
    assert.equal(await verifyPasswordHash('WrongPass123!', bcryptHash2b), false);

    assert.equal(isSupportedPasswordHashFormat('not-a-valid-hash'), false);
    assert.equal(isSupportedPasswordHashFormat('$2b$10$short'), false);
  });

  it('supports session creation, validation, and revocation', () => {
    const sm = new SessionManager();
    const s1 = sm.createSession('ip-hash-1');
    assert.ok(sm.validateSession(s1.token));
    assert.equal(sm.validateSession('invalid-token-value-123456'), null);
    sm.revokeSession(s1.token);
    assert.equal(sm.validateSession(s1.token), null);

    const s2 = sm.createSession('ip-hash-2');
    sm.revokeAllSessions();
    assert.equal(sm.validateSession(s2.token), null);
  });

  it('enforces progressive delay and temporary cooldown on login failures', () => {
    const rl = new RateLimiter();
    const f1 = rl.recordLoginFailure('k', 3, 60_000, 60_000);
    assert.equal(f1.lockedOut, false);
    const f2 = rl.recordLoginFailure('k', 3, 60_000, 60_000);
    assert.ok(f2.progressiveDelayMs > f1.progressiveDelayMs);
    const f3 = rl.recordLoginFailure('k', 3, 60_000, 60_000);
    assert.equal(f3.lockedOut, true);
    assert.equal(rl.check('k', 3, 60_000).allowed, false);
    rl.reset('k');
    assert.equal(rl.check('k', 3, 60_000).allowed, true);
  });
});

describe('Server store persistence, moderation, and backup v2', () => {
  it('handles first-run claim locking, password change, and env override precedence', async () => {
    const dir = makeTempDir('kopung-store-auth-');
    const prevEnvPass = process.env.ADMIN_PASSWORD;
    const prevEnvHash = process.env.ADMIN_PASSWORD_HASH;
    delete process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_PASSWORD_HASH;

    try {
      const store = new KopungServerStore(dir);
      assert.equal(store.isSetupRequired(), true);

      const claimed = await store.claimInitialAdmin('KopungKuat2026!');
      assert.equal(claimed.ok, true);
      assert.equal(store.isSetupRequired(), false);

      const secondClaim = await store.claimInitialAdmin('AnotherPass2026!');
      assert.equal(secondClaim.ok, false);
      assert.equal(secondClaim.status, 409);

      assert.equal(await store.verifyAdminPassword('KopungKuat2026!'), true);
      assert.equal(await store.verifyAdminPassword('admin123'), false);

      const changed = await store.changeAdminPassword('KopungKuat2026!', 'KopungBaru2026!');
      assert.equal(changed.ok, true);
      assert.equal(await store.verifyAdminPassword('KopungKuat2026!'), false);
      assert.equal(await store.verifyAdminPassword('KopungBaru2026!'), true);

      // Verify env override takes precedence and blocks claiming/changing
      process.env.ADMIN_PASSWORD = 'EnvOverridePassword99!';
      assert.equal(store.isEnvPasswordOverrideActive(), true);
      assert.equal(await store.verifyAdminPassword('EnvOverridePassword99!'), true);
      assert.equal(await store.verifyAdminPassword('KopungBaru2026!'), false);
      const envChange = await store.changeAdminPassword('EnvOverridePassword99!', 'KopungX2026!');
      assert.equal(envChange.ok, false);
      assert.equal(envChange.status, 409);
    } finally {
      if (prevEnvPass !== undefined) process.env.ADMIN_PASSWORD = prevEnvPass;
      else delete process.env.ADMIN_PASSWORD;
      if (prevEnvHash !== undefined) process.env.ADMIN_PASSWORD_HASH = prevEnvHash;
      else delete process.env.ADMIN_PASSWORD_HASH;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('defaults comments to pending, blocks honeypot/spam/duplicates, deduplicates idempotency & reports, and supports atomic bulk moderation', () => {
    const dir = makeTempDir('kopung-store-notes-');
    try {
      const store = new KopungServerStore(dir);
      // Pending by default
      const r1 = store.submitComment({
        nama: 'Rani',
        pesan: 'Sore yang nyaman dengan segelas americano dingin.',
        warna: '#FFF3B8',
        idempotencyKey: 'idem-key-123456',
      });
      assert.equal(r1.ok, true);
      if (!r1.ok) return;
      assert.equal(r1.note.status, 'pending');
      assert.equal(r1.publishedImmediately, false);
      assert.ok(!store.getPublicSnapshot().notes.some((n) => n.id === r1.note.id));

      // Idempotent retry returns same note without creating duplicate
      const r1Retry = store.submitComment({
        nama: 'Rani',
        pesan: 'Sore yang nyaman dengan segelas americano dingin.',
        warna: '#FFF3B8',
        idempotencyKey: 'idem-key-123456',
      });
      assert.equal(r1Retry.ok, true);
      if (r1Retry.ok) {
        assert.equal(r1Retry.deduplicated, true);
        assert.equal(r1Retry.note.id, r1.note.id);
      }

      // Duplicate text with different idempotency key is blocked
      const rDup = store.submitComment({
        nama: 'Other',
        pesan: 'sore yang nyaman dengan segelas americano dingin',
        warna: '#D9E6FF',
        idempotencyKey: 'idem-key-different',
      });
      assert.equal(rDup.ok, false);
      if (!rDup.ok) assert.equal(rDup.status, 409);

      // Honeypot & XSS stripping & max length
      const rHoney = store.submitComment({
        nama: 'Bot',
        pesan: 'Halo semua',
        honeypot: 'http://bot.example',
      });
      assert.equal(rHoney.ok, false);

      const rTooLong = store.submitComment({
        nama: 'Test',
        pesan: 'x'.repeat(141),
      });
      assert.equal(rTooLong.ok, false);

      const rXss = store.submitComment({
        nama: '<b>Siti</b>',
        pesan: '<script>alert(1)</script>Kopi terenak di kota',
        warna: '#D6F2E4',
      });
      assert.equal(rXss.ok, true);
      if (rXss.ok) {
        assert.equal(rXss.note.nama, 'Siti');
        assert.ok(!rXss.note.pesan.includes('<script>'));
      }

      // Approve and test deduplicated reporting
      const approved = store.updateNoteStatus(r1.note.id, 'approved');
      assert.equal(approved.ok, true);
      const rep1 = store.reportComment(r1.note.id, 'ip-a');
      assert.equal(rep1.ok, true);
      if (rep1.ok) assert.equal(rep1.alreadyReported, false);
      const rep2 = store.reportComment(r1.note.id, 'ip-a');
      assert.equal(rep2.ok, true);
      if (rep2.ok) assert.equal(rep2.alreadyReported, true);

      const noteAfterReport = store.getAdminSnapshot().notes.find((n) => n.id === r1.note.id);
      assert.equal(noteAfterReport?.status, 'reported');
      assert.equal(noteAfterReport?.reportCount, 1);

      // Atomic bulk moderation
      const bulk = store.bulkModerateNotes([r1.note.id], 'hidden');
      assert.equal(bulk.ok, true);
      if (bulk.ok) assert.equal(bulk.count, 1);
      assert.ok(!store.getPublicSnapshot().notes.some((n) => n.id === r1.note.id));

      // Re-approve one note, then close the board: existing note stays visible, new submit returns 403
      store.updateNoteStatus(r1.note.id, 'approved');
      assert.equal(store.getPublicSnapshot().notes.some((n) => n.id === r1.note.id), true);

      const closeRes = store.updateSettings({ notesBoardOpen: false });
      assert.equal(closeRes.ok, true);
      assert.equal(store.getPublicSnapshot().notes.some((n) => n.id === r1.note.id), true);
      assert.equal(store.getAdminSnapshot().notes.some((n) => n.id === r1.note.id), true);

      const blockedSubmit = store.submitComment({
        nama: 'Tamu',
        pesan: 'Coba kirim saat papan ditutup',
        warna: '#FFF3B8',
      });
      assert.equal(blockedSubmit.ok, false);
      if (!blockedSubmit.ok) {
        assert.equal(blockedSubmit.status, 403);
        assert.equal(blockedSubmit.code, 'board_closed');
      }

      const allowedReport = store.reportComment(r1.note.id, 'ip-b');
      assert.equal(allowedReport.ok, true);

      // Reopen restores visibility and submission
      store.updateSettings({ notesBoardOpen: true });
      assert.equal(store.getPublicSnapshot().notes.some((n) => n.id === r1.note.id), true);
      const reopenedSubmit = store.submitComment({
        nama: 'Tamu',
        pesan: 'Sekarang papan sudah buka lagi',
        warna: '#D6F2E4',
      });
      assert.equal(reopenedSubmit.ok, true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exports backup v2 without secrets, accepts valid v1/v2 imports, and rejects malicious SVG imports', async () => {
    const dir = makeTempDir('kopung-store-backup-');
    try {
      const store = new KopungServerStore(dir);
      await store.claimInitialAdmin('KopungBackup2026!');

      const exported = store.exportBackupV2();
      const exportedJson = JSON.stringify(exported);
      assert.equal(exported.version, 2);
      assert.ok(!exportedJson.includes('adminPassword'));
      assert.ok(!exportedJson.includes('adminPasswordHash'));
      assert.ok(!exportedJson.includes('scrypt$'));
      assert.ok(!exportedJson.includes('idempotencyRecords'));

      // Malicious SVG in import must be rejected without corrupting existing data
      const beforeCount = store.getAdminSnapshot().menus.length;
      const badBackup = {
        version: 2,
        data: {
          ...exported.data,
          settings: {
            ...exported.data.settings,
            logoType: 'svg',
            logoCustom: '<svg><script>alert(1)</script></svg>',
          },
          menus: [],
        },
      };
      const badImport = store.importBackup(badBackup);
      assert.equal(badImport.ok, false);
      assert.equal(store.getAdminSnapshot().menus.length, beforeCount);

      // Legacy v1 payload with plaintext adminPassword is accepted with password stripped
      const legacyV1 = {
        ...structuredClone(INITIAL_SEED_DATA),
        settings: {
          ...structuredClone(INITIAL_SEED_DATA.settings),
          adminPassword: 'legacy-plaintext-password',
        },
      };
      const validated = validateBackupPayload(legacyV1, {
        mapsEmbedUrl: DEFAULT_MAPS_EMBED_URL,
        mapsDirectUrl: DEFAULT_MAPS_DIRECT_URL,
        instagramUrl: INITIAL_SEED_DATA.settings.instagramUrl,
        aboutPhotos: INITIAL_SEED_DATA.aboutPhotos,
        instagramTiles: INITIAL_SEED_DATA.instagramTiles,
      });
      assert.equal(validated.ok, true);
      if (validated.ok) {
        assert.equal('adminPassword' in validated.data.settings, false);
      }
      const v1Import = store.importBackup(legacyV1);
      assert.equal(v1Import.ok, true);
      // Admin password remains unchanged after import
      assert.equal(await store.verifyAdminPassword('KopungBackup2026!'), true);
      assert.equal(await store.verifyAdminPassword('legacy-plaintext-password'), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('HTTP API security checks', () => {
  const testPort = 4100 + Math.floor(Math.random() * 800);
  const baseUrl = `http://127.0.0.1:${testPort}`;
  let dataDir = '';
  let child: ReturnType<typeof spawn> | null = null;

  before(async () => {
    dataDir = makeTempDir('kopung-http-test-');
    child = spawn(process.execPath, ['server.ts'], {
      env: {
        ...process.env,
        NODE_ENV: 'production',
        PORT: String(testPort),
        KOPUNG_DATA_DIR: dataDir,
        APP_URL: baseUrl,
      },
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    // Wait for /api/health
    const deadline = Date.now() + 12_000;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) return;
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error('Test server did not start in time');
  });

  after(async () => {
    if (child && child.exitCode === null) {
      const proc = child;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
          proc.kill('SIGKILL');
          resolve();
        }, 2000);
        proc.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
        proc.kill('SIGTERM');
      });
    }
    if (dataDir) {
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });

  it('sets security headers and blocks unauthenticated admin access', async () => {
    const pubRes = await fetch(`${baseUrl}/api/public/bootstrap`);
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(pubRes.headers.get('x-powered-by'), null);
    assert.ok(pubRes.headers.get('content-security-policy'));
    assert.equal(pubRes.headers.get('cache-control'), 'no-store');
    assert.equal(pubRes.headers.get('x-frame-options'), null);

    const adminRes = await fetch(`${baseUrl}/api/admin/bootstrap`);
    assert.equal(adminRes.status, 401);

    const backupRes = await fetch(`${baseUrl}/api/admin/backup`);
    assert.equal(backupRes.status, 401);
  });

  it('rejects cross-origin state-changing requests and oversized JSON bodies', async () => {
    const csrfRes = await fetch(`${baseUrl}/api/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://malicious.example',
      },
      body: JSON.stringify({ nama: 'X', pesan: 'Halo' }),
    });
    assert.equal(csrfRes.status, 403);

    const bigBody = JSON.stringify({ nama: 'A', pesan: 'x'.repeat(20_000) });
    const bigRes = await fetch(`${baseUrl}/api/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bigBody,
    });
    assert.equal(bigRes.status, 413);
  });

  it('enforces comment rate limiting and first-run admin setup over HTTP', async () => {
    const c1 = await fetch(`${baseUrl}/api/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Pengunjung',
        pesan: 'Tempat ngopi malam favorit di kota.',
        warna: '#FFF3B8',
      }),
    });
    assert.equal(c1.status, 201);

    const c2 = await fetch(`${baseUrl}/api/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Pengunjung',
        pesan: 'Catatan kedua terlalu cepat.',
        warna: '#D9E6FF',
      }),
    });
    assert.equal(c2.status, 429);
    assert.ok(c2.headers.get('retry-after'));

    const setup = await fetch(`${baseUrl}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'KopungHttpTest2026!' }),
    });
    assert.equal(setup.status, 201);
    const { token } = (await setup.json()) as { token: string };
    assert.ok(token);

    const adminOk = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(adminOk.status, 200);
    const adminBody = (await adminOk.json()) as { notes: Array<{ pesan: string; status: string }> };
    assert.ok(
      adminBody.notes.some(
        (n) => n.pesan === 'Tempat ngopi malam favorit di kota.' && n.status === 'pending'
      )
    );
  });
});
