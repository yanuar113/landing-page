import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request } from 'express';
import type { SecurityEventType, SessionRecord } from './types.ts';

const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 } as const;
const BCRYPT_HASH_RE = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export const SESSION_IDLE_MS = 2 * 60 * 60 * 1000; // 2 hours
export const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000; // 8 hours
export const MAX_ACTIVE_SESSIONS = 12;

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

function parseScryptHash(storedHash: string): { salt: string; hexDigest: string } | null {
  const delimiter = storedHash.startsWith('scrypt$')
    ? '$'
    : storedHash.startsWith('scrypt:')
    ? ':'
    : null;
  if (!delimiter) return null;
  const parts = storedHash.split(delimiter);
  if (parts.length !== 3 || parts[0] !== 'scrypt') return null;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest || hexDigest.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hexDigest)) {
    return null;
  }
  return { salt, hexDigest };
}

export function isSupportedPasswordHashFormat(storedHash: string): boolean {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const trimmed = storedHash.trim();
  return Boolean(parseScryptHash(trimmed) || BCRYPT_HASH_RE.test(trimmed));
}

export async function verifyPasswordHash(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') {
    return false;
  }
  const trimmed = storedHash.trim();

  if (BCRYPT_HASH_RE.test(trimmed)) {
    try {
      const normalized = trimmed.startsWith('$2y$')
        ? `$2b$${trimmed.slice(4)}`
        : trimmed;
      return await bcrypt.compare(password, normalized);
    } catch {
      return false;
    }
  }

  const parsedScrypt = parseScryptHash(trimmed);
  if (!parsedScrypt) {
    return false;
  }

  const expected = Buffer.from(parsedScrypt.hexDigest, 'hex');
  return new Promise((resolve) => {
    crypto.scrypt(
      password,
      parsedScrypt.salt,
      expected.length,
      SCRYPT_OPTIONS,
      (err, derivedKey) => {
        if (err || derivedKey.length !== expected.length) {
          resolve(false);
          return;
        }
        resolve(crypto.timingSafeEqual(derivedKey, expected));
      }
    );
  });
}

export function constantTimeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

const RUNTIME_IP_SALT = crypto.randomBytes(32).toString('hex');

export function hashClientIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT?.trim() || RUNTIME_IP_SALT;
  return sha256Hex(`${salt}:${ip}`).slice(0, 16);
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function logSecurityEvent(
  event: SecurityEventType,
  meta: Record<string, string | number | boolean | undefined> = {}
): void {
  const safeMeta: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (v === undefined) continue;
    // Never allow secret-bearing fields into logs
    if (/(password|passcode|token|secret|authorization|cookie)/i.test(k)) continue;
    safeMeta[k] = v;
  }
  const entry = {
    ts: new Date().toISOString(),
    level: 'security',
    event,
    ...safeMeta,
  };
  console.log(JSON.stringify(entry));
}

export class SessionManager {
  private sessions = new Map<string, SessionRecord>();

  createSession(ipHash: string): { token: string; expiresAt: number } {
    this.pruneExpired();
    if (this.sessions.size >= MAX_ACTIVE_SESSIONS) {
      // Evict oldest session
      let oldestKey: string | null = null;
      let oldestTime = Infinity;
      for (const [k, s] of this.sessions.entries()) {
        if (s.lastActiveAt < oldestTime) {
          oldestTime = s.lastActiveAt;
          oldestKey = k;
        }
      }
      if (oldestKey) this.sessions.delete(oldestKey);
    }

    const token = crypto.randomBytes(32).toString('base64url');
    const tokenHash = sha256Hex(token);
    const now = Date.now();
    const expiresAt = now + SESSION_ABSOLUTE_MS;
    this.sessions.set(tokenHash, {
      tokenHash,
      createdAt: now,
      lastActiveAt: now,
      expiresAt,
      ipHash,
    });
    return { token, expiresAt };
  }

  validateSession(rawToken: string | undefined): SessionRecord | null {
    if (!rawToken || rawToken.length < 20 || rawToken.length > 256) return null;
    const now = Date.now();
    const tokenHash = sha256Hex(rawToken);
    const record = this.sessions.get(tokenHash);
    if (!record) return null;
    if (now > record.expiresAt || now - record.lastActiveAt > SESSION_IDLE_MS) {
      this.sessions.delete(tokenHash);
      return null;
    }
    record.lastActiveAt = now;
    return record;
  }

  revokeSession(rawToken: string | undefined): void {
    if (!rawToken) return;
    this.sessions.delete(sha256Hex(rawToken));
  }

  revokeAllSessions(): void {
    this.sessions.clear();
  }

  getActiveCount(): number {
    this.pruneExpired();
    return this.sessions.size;
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [key, s] of this.sessions.entries()) {
      if (now > s.expiresAt || now - s.lastActiveAt > SESSION_IDLE_MS) {
        this.sessions.delete(key);
      }
    }
  }
}

interface RateBucket {
  timestamps: number[];
  cooldownUntil: number;
  consecutiveFailures: number;
}

/**
 * Sliding-window rate limiter with optional temporary cooldown and progressive backoff.
 * Note: For multi-instance Cloud Run horizontal scaling, replace this backing Map
 * with a shared store (Redis / Firestore / Cloud SQL).
 */
export class RateLimiter {
  private buckets = new Map<string, RateBucket>();

  private getBucket(key: string): RateBucket {
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { timestamps: [], cooldownUntil: 0, consecutiveFailures: 0 };
      this.buckets.set(key, bucket);
    }
    return bucket;
  }

  check(
    key: string,
    maxRequests: number,
    windowMs: number
  ): { allowed: boolean; retryAfterSec: number; remaining: number } {
    const now = Date.now();
    const bucket = this.getBucket(key);

    if (bucket.cooldownUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((bucket.cooldownUntil - now) / 1000),
        remaining: 0,
      };
    }

    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);
    if (bucket.timestamps.length >= maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
        remaining: 0,
      };
    }

    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    };
  }

  record(key: string, windowMs: number): void {
    const now = Date.now();
    const bucket = this.getBucket(key);
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);
    bucket.timestamps.push(now);
  }

  recordLoginFailure(
    key: string,
    maxFailures: number,
    cooldownMs: number,
    windowMs: number
  ): { progressiveDelayMs: number; lockedOut: boolean; retryAfterSec: number } {
    const now = Date.now();
    const bucket = this.getBucket(key);
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);
    bucket.timestamps.push(now);
    bucket.consecutiveFailures += 1;

    const progressiveDelayMs = Math.min(
      2500,
      250 * Math.pow(2, Math.max(0, bucket.consecutiveFailures - 1))
    );

    if (bucket.timestamps.length >= maxFailures) {
      bucket.cooldownUntil = now + cooldownMs;
      return {
        progressiveDelayMs,
        lockedOut: true,
        retryAfterSec: Math.ceil(cooldownMs / 1000),
      };
    }

    return {
      progressiveDelayMs,
      lockedOut: false,
      retryAfterSec: 0,
    };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  prune(maxIdleMs = 60 * 60 * 1000): void {
    const now = Date.now();
    for (const [k, b] of this.buckets.entries()) {
      const latest = b.timestamps[b.timestamps.length - 1] ?? 0;
      if (b.cooldownUntil <= now && now - latest > maxIdleMs) {
        this.buckets.delete(k);
      }
    }
  }
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

export function isSameOriginOrAllowed(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser / same-origin fetch without Origin header

  try {
    const originUrl = new URL(origin);
    const forwardedHost = req.headers['x-forwarded-host'];
    const hostHeader =
      typeof forwardedHost === 'string' && forwardedHost.trim()
        ? forwardedHost.split(',')[0].trim()
        : req.headers.host;

    if (hostHeader && originUrl.host === hostHeader) {
      return true;
    }

    if (process.env.APP_URL) {
      try {
        const appUrl = new URL(process.env.APP_URL);
        if (originUrl.origin === appUrl.origin) return true;
      } catch {
        // ignore invalid APP_URL
      }
    }

    // Permit localhost dev origin when not in production
    if (
      process.env.NODE_ENV !== 'production' &&
      (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

const usedTurnstileTokens = new Map<string, number>();

export function isTurnstileEnabled(): boolean {
  return Boolean(
    process.env.TURNSTILE_SECRET_KEY?.trim() &&
      process.env.TURNSTILE_SITE_KEY?.trim()
  );
}

export async function verifyTurnstileToken(
  token: unknown,
  remoteIp: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret || !process.env.TURNSTILE_SITE_KEY?.trim()) {
    return { ok: true };
  }

  if (typeof token !== 'string' || token.trim().length < 10) {
    return { ok: false, error: 'Verifikasi keamanan (Turnstile) wajib diselesaikan.' };
  }

  const trimmed = token.trim();
  const tokenHash = sha256Hex(trimmed);
  const now = Date.now();

  // Prune expired token hashes (> 10 minutes) and cap memory footprint
  for (const [k, exp] of usedTurnstileTokens.entries()) {
    if (exp <= now) usedTurnstileTokens.delete(k);
  }
  if (usedTurnstileTokens.size >= 5000) {
    const oldestKey = usedTurnstileTokens.keys().next().value;
    if (oldestKey) usedTurnstileTokens.delete(oldestKey);
  }

  if (usedTurnstileTokens.has(tokenHash)) {
    return { ok: false, error: 'Token verifikasi sudah digunakan. Silakan ulangi.' };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: trimmed,
      remoteip: remoteIp,
    });
    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) {
      return { ok: false, error: 'Layanan verifikasi sedang sibuk. Coba lagi.' };
    }
    const data = (await res.json()) as {
      success?: boolean;
      hostname?: string;
    };
    if (!data.success) {
      return { ok: false, error: 'Verifikasi keamanan gagal. Silakan coba lagi.' };
    }

    if (process.env.APP_URL && data.hostname) {
      try {
        const expectedHost = new URL(process.env.APP_URL).hostname;
        if (
          process.env.NODE_ENV === 'production' &&
          data.hostname !== expectedHost
        ) {
          return { ok: false, error: 'Verifikasi domain tidak sesuai.' };
        }
      } catch {
        // ignore invalid APP_URL
      }
    }

    usedTurnstileTokens.set(tokenHash, now + 10 * 60 * 1000);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menghubungi layanan verifikasi. Coba lagi.' };
  }
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
