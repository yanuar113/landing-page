import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_MAPS_DIRECT_URL,
  DEFAULT_MAPS_EMBED_URL,
  INITIAL_SEED_DATA,
} from '../src/data/seedData.ts';
import {
  ALLOWED_DAY_KEYS,
  ALLOWED_ILLUSTRATIONS,
  ALLOWED_LOGO_MODES,
  ALLOWED_NOTE_STATUSES,
  BACKUP_FORMAT_VERSION,
  MAX_NOTE_MESSAGE_LENGTH,
  MAX_NOTE_NAME_LENGTH,
  detectCommentSpam,
  isPlainObject,
  normalizeCommentForHash,
  normalizeNoteStatus,
  normalizeOperatingTime,
  sanitizeGoogleMapsSrc,
  sanitizeImageSrc,
  sanitizeMultilineText,
  sanitizeNoteColor,
  sanitizePlainText,
  sanitizeSafeHttpUrl,
  sanitizeSvgContent,
  validateAdminPasswordStrength,
  validateBackupPayload,
} from '../src/shared/validation.ts';
import type {
  AboutPhoto,
  AboutPhotoSlotKey,
  Category,
  InstagramTile,
  MenuItem,
  NoteStatus,
  ShopSettings,
  VisitorNote,
} from '../src/types/kopung.ts';
import {
  constantTimeEqualString,
  hashPassword,
  isSupportedPasswordHashFormat,
  sha256Hex,
  verifyPasswordHash,
} from './security.ts';
import type { ServerDatabaseEnvelope } from './types.ts';

const SCHEMA_VERSION = 2;
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const REPORT_DEDUPE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function createInitialEnvelope(): ServerDatabaseEnvelope {
  const seed = structuredClone(INITIAL_SEED_DATA);
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: seed.settings,
    categories: seed.categories,
    menus: seed.menus,
    aboutPhotos: seed.aboutPhotos,
    instagramTiles: seed.instagramTiles,
    notes: seed.notes,
    auth: {
      adminPasswordHash: null,
      claimedAt: null,
      updatedAt: null,
    },
    idempotencyRecords: [],
    commentHashes: [],
    reportRecords: [],
  };
}

export class KopungServerStore {
  private readonly dbPath: string;
  private state: ServerDatabaseEnvelope;

  constructor(dataDir?: string) {
    const resolvedDir = path.resolve(
      dataDir || process.env.KOPUNG_DATA_DIR || path.join(process.cwd(), 'data')
    );
    fs.mkdirSync(resolvedDir, { recursive: true, mode: 0o700 });
    this.dbPath = path.join(resolvedDir, 'kopung-db.json');
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): ServerDatabaseEnvelope {
    try {
      if (!fs.existsSync(this.dbPath)) {
        const fresh = createInitialEnvelope();
        this.persistAtomic(fresh);
        return fresh;
      }
      const raw = fs.readFileSync(this.dbPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabaseEnvelope>;
      if (!isPlainObject(parsed) || !isPlainObject(parsed.settings)) {
        const fresh = createInitialEnvelope();
        this.persistAtomic(fresh);
        return fresh;
      }

      const fresh = createInitialEnvelope();
      const merged: ServerDatabaseEnvelope = {
        schemaVersion: SCHEMA_VERSION,
        settings: {
          ...fresh.settings,
          ...(parsed.settings as Partial<ShopSettings>),
          notesBoardOpen:
            typeof (parsed.settings as Partial<ShopSettings>).notesBoardOpen === 'boolean'
              ? Boolean((parsed.settings as Partial<ShopSettings>).notesBoardOpen)
              : true,
        },
        categories: Array.isArray(parsed.categories)
          ? parsed.categories
          : fresh.categories,
        menus: Array.isArray(parsed.menus) ? parsed.menus : fresh.menus,
        aboutPhotos:
          Array.isArray(parsed.aboutPhotos) && parsed.aboutPhotos.length === 4
            ? parsed.aboutPhotos
            : fresh.aboutPhotos,
        instagramTiles:
          Array.isArray(parsed.instagramTiles) && parsed.instagramTiles.length === 6
            ? parsed.instagramTiles
            : fresh.instagramTiles,
        notes: Array.isArray(parsed.notes)
          ? parsed.notes.map((n) => ({
              ...n,
              status: normalizeNoteStatus(n.status),
              reportCount:
                typeof n.reportCount === 'number' && n.reportCount >= 0
                  ? n.reportCount
                  : 0,
            }))
          : fresh.notes,
        auth: {
          adminPasswordHash:
            typeof parsed.auth?.adminPasswordHash === 'string'
              ? parsed.auth.adminPasswordHash
              : null,
          claimedAt:
            typeof parsed.auth?.claimedAt === 'string' ? parsed.auth.claimedAt : null,
          updatedAt:
            typeof parsed.auth?.updatedAt === 'string' ? parsed.auth.updatedAt : null,
        },
        idempotencyRecords: Array.isArray(parsed.idempotencyRecords)
          ? parsed.idempotencyRecords
          : [],
        commentHashes: Array.isArray(parsed.commentHashes)
          ? parsed.commentHashes
          : [],
        reportRecords: Array.isArray(parsed.reportRecords)
          ? parsed.reportRecords
          : [],
      };
      // Ensure no legacy plaintext adminPassword ever lingers in memory/disk
      delete (merged.settings as unknown as Record<string, unknown>).adminPassword;
      return merged;
    } catch {
      const fresh = createInitialEnvelope();
      this.persistAtomic(fresh);
      return fresh;
    }
  }

  private persistAtomic(next: ServerDatabaseEnvelope): void {
    const dir = path.dirname(this.dbPath);
    const suffix = crypto.randomBytes(4).toString('hex');
    const tmpPath = path.join(
      dir,
      `.kopung-db.${process.pid}.${Date.now()}.${suffix}.tmp`
    );
    const payload = JSON.stringify(next, null, 2);
    try {
      fs.writeFileSync(tmpPath, payload, { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmpPath, this.dbPath);
    } catch (err) {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // ignore cleanup failure
      }
      throw err;
    }
  }

  private commit(): void {
    this.pruneTransientRecords();
    this.persistAtomic(this.state);
  }

  private pruneTransientRecords(): void {
    const now = Date.now();
    this.state.idempotencyRecords = this.state.idempotencyRecords.filter(
      (r) => now - r.createdAt < IDEMPOTENCY_TTL_MS
    );
    this.state.commentHashes = this.state.commentHashes.filter(
      (r) => now - r.createdAt < DUPLICATE_WINDOW_MS
    );
    this.state.reportRecords = this.state.reportRecords.filter(
      (r) => now - r.createdAt < REPORT_DEDUPE_TTL_MS
    );
  }

  // ---------- AUTH ----------

  isEnvPasswordHashValid(): boolean {
    const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    if (!envHash) return true;
    return isSupportedPasswordHashFormat(envHash);
  }

  isEnvPasswordOverrideActive(): boolean {
    return Boolean(
      process.env.ADMIN_PASSWORD_HASH?.trim() ||
        process.env.ADMIN_PASSWORD?.trim()
    );
  }

  isSetupRequired(): boolean {
    return (
      !this.isEnvPasswordOverrideActive() &&
      !this.state.auth.adminPasswordHash
    );
  }

  async verifyAdminPassword(candidate: string): Promise<boolean> {
    if (typeof candidate !== 'string' || !candidate) return false;

    const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    if (envHash) {
      if (!isSupportedPasswordHashFormat(envHash)) {
        console.error(
          JSON.stringify({
            ts: new Date().toISOString(),
            level: 'error',
            event: 'auth.invalid_env_hash_format',
            hint: 'Use scrypt$<salt>$<hex>, scrypt:<salt>:<hex>, or bcrypt ($2a$/$2b$/$2y$).',
          })
        );
        return false;
      }
      return verifyPasswordHash(candidate, envHash);
    }

    const envPlain = process.env.ADMIN_PASSWORD?.trim();
    if (envPlain) {
      return constantTimeEqualString(candidate, envPlain);
    }

    if (!this.state.auth.adminPasswordHash) {
      return false;
    }

    return verifyPasswordHash(candidate, this.state.auth.adminPasswordHash);
  }

  async claimInitialAdmin(
    password: string
  ): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    if (this.isEnvPasswordOverrideActive()) {
      return {
        ok: false,
        status: 409,
        error: 'Password admin sudah dikonfigurasi melalui environment variable server.',
      };
    }
    if (this.state.auth.adminPasswordHash) {
      return {
        ok: false,
        status: 409,
        error: 'Akun admin sudah diaktifkan sebelumnya.',
      };
    }

    const strength = validateAdminPasswordStrength(password);
    if (!strength.ok) {
      return {
        ok: false,
        status: 400,
        error: strength.error || 'Password tidak memenuhi syarat keamanan.',
      };
    }

    const hash = await hashPassword(password);
    const nowIso = new Date().toISOString();
    this.state.auth = {
      adminPasswordHash: hash,
      claimedAt: nowIso,
      updatedAt: nowIso,
    };
    this.commit();
    return { ok: true };
  }

  async changeAdminPassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    if (this.isEnvPasswordOverrideActive()) {
      return {
        ok: false,
        status: 409,
        error:
          'Password admin dikelola oleh environment variable server. Ubah melalui Secrets/env hosting.',
      };
    }
    const matches = await this.verifyAdminPassword(currentPassword);
    if (!matches) {
      return { ok: false, status: 403, error: 'Password saat ini tidak cocok.' };
    }
    const strength = validateAdminPasswordStrength(newPassword);
    if (!strength.ok) {
      return {
        ok: false,
        status: 400,
        error: strength.error || 'Password baru tidak memenuhi syarat keamanan.',
      };
    }

    const hash = await hashPassword(newPassword);
    this.state.auth = {
      ...this.state.auth,
      adminPasswordHash: hash,
      updatedAt: new Date().toISOString(),
    };
    this.commit();
    return { ok: true };
  }

  // ---------- READ ----------

  isNotesBoardOpen(): boolean {
    return this.state.settings.notesBoardOpen !== false;
  }

  getPublicSnapshot() {
    // Only return explicitly approved or reported notes publicly (never pending/rejected/hidden)
    const publicNotes = this.state.notes
      .filter((n) => n.status === 'approved' || n.status === 'reported')
      .map(({ reportCount: _rc, ...rest }) => rest);

    return {
      settings: structuredClone(this.state.settings),
      categories: structuredClone(this.state.categories),
      menus: structuredClone(this.state.menus),
      aboutPhotos: structuredClone(this.state.aboutPhotos),
      instagramTiles: structuredClone(this.state.instagramTiles),
      notes: publicNotes,
    };
  }

  getAdminSnapshot() {
    return {
      settings: structuredClone(this.state.settings),
      categories: structuredClone(this.state.categories),
      menus: structuredClone(this.state.menus),
      aboutPhotos: structuredClone(this.state.aboutPhotos),
      instagramTiles: structuredClone(this.state.instagramTiles),
      notes: structuredClone(this.state.notes),
    };
  }

  // ---------- MENUS ----------

  createMenu(
    payload: Record<string, unknown>
  ): { ok: true; item: MenuItem } | { ok: false; error: string } {
    const nama = sanitizePlainText(payload.nama, 80);
    const harga = Math.round(Number(payload.harga));
    if (!nama) return { ok: false, error: 'Nama menu wajib diisi.' };
    if (!Number.isFinite(harga) || harga <= 0 || harga > 10_000_000) {
      return { ok: false, error: 'Harga harus berupa angka positif yang valid.' };
    }
    const maxOrder = this.state.menus.reduce((acc, m) => Math.max(acc, m.urutan), 0);
    const rawVarian = Array.isArray(payload.varian) ? payload.varian : [];
    const varian = rawVarian
      .map((v) => sanitizePlainText(v, 40))
      .filter(Boolean)
      .slice(0, 20);

    const warnaLatar =
      typeof payload.warnaLatar === 'string' && /^#[0-9A-Fa-f]{6}$/.test(payload.warnaLatar)
        ? payload.warnaLatar.toUpperCase()
        : '#E6EAFF';

    const ilustrasi = ALLOWED_ILLUSTRATIONS.includes(
      payload.ilustrasi as (typeof ALLOWED_ILLUSTRATIONS)[number]
    )
      ? (payload.ilustrasi as MenuItem['ilustrasi'])
      : undefined;

    const item: MenuItem = {
      id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nama,
      deskripsi: sanitizeMultilineText(payload.deskripsi, 300),
      harga,
      kategoriId: sanitizePlainText(payload.kategoriId, 80) || 'tanpa-kategori',
      varian,
      badge: sanitizePlainText(payload.badge, 30),
      foto: sanitizeImageSrc(payload.foto),
      tersedia: typeof payload.tersedia === 'boolean' ? payload.tersedia : true,
      featured: typeof payload.featured === 'boolean' ? payload.featured : false,
      urutan: maxOrder + 1,
      ilustrasi,
      warnaLatar,
    };

    this.state.menus = [...this.state.menus, item];
    this.commit();
    return { ok: true, item };
  }

  updateMenu(
    id: string,
    updates: Record<string, unknown>
  ): { ok: true; item: MenuItem } | { ok: false; status: number; error: string } {
    const idx = this.state.menus.findIndex((m) => m.id === id);
    if (idx === -1) return { ok: false, status: 404, error: 'Menu tidak ditemukan.' };
    const existing = this.state.menus[idx];

    const nextHarga =
      updates.harga !== undefined ? Math.round(Number(updates.harga)) : existing.harga;
    if (!Number.isFinite(nextHarga) || nextHarga <= 0 || nextHarga > 10_000_000) {
      return { ok: false, status: 400, error: 'Harga harus berupa angka positif yang valid.' };
    }

    const nextNama =
      updates.nama !== undefined ? sanitizePlainText(updates.nama, 80) : existing.nama;
    if (!nextNama) {
      return { ok: false, status: 400, error: 'Nama menu wajib diisi.' };
    }

    const updated: MenuItem = {
      ...existing,
      nama: nextNama,
      deskripsi:
        updates.deskripsi !== undefined
          ? sanitizeMultilineText(updates.deskripsi, 300)
          : existing.deskripsi,
      harga: nextHarga,
      kategoriId:
        updates.kategoriId !== undefined
          ? sanitizePlainText(updates.kategoriId, 80) || 'tanpa-kategori'
          : existing.kategoriId,
      varian:
        updates.varian !== undefined
          ? (Array.isArray(updates.varian) ? updates.varian : [])
              .map((v) => sanitizePlainText(v, 40))
              .filter(Boolean)
              .slice(0, 20)
          : existing.varian,
      badge:
        updates.badge !== undefined
          ? sanitizePlainText(updates.badge, 30)
          : existing.badge,
      foto: updates.foto !== undefined ? sanitizeImageSrc(updates.foto) : existing.foto,
      tersedia:
        typeof updates.tersedia === 'boolean' ? updates.tersedia : existing.tersedia,
      featured:
        typeof updates.featured === 'boolean' ? updates.featured : existing.featured,
      warnaLatar:
        typeof updates.warnaLatar === 'string' &&
        /^#[0-9A-Fa-f]{6}$/.test(updates.warnaLatar)
          ? updates.warnaLatar.toUpperCase()
          : existing.warnaLatar,
      ilustrasi:
        updates.ilustrasi !== undefined &&
        ALLOWED_ILLUSTRATIONS.includes(
          updates.ilustrasi as (typeof ALLOWED_ILLUSTRATIONS)[number]
        )
          ? (updates.ilustrasi as MenuItem['ilustrasi'])
          : existing.ilustrasi,
    };

    this.state.menus = this.state.menus.map((m) => (m.id === id ? updated : m));
    this.commit();
    return { ok: true, item: updated };
  }

  deleteMenu(id: string): boolean {
    const before = this.state.menus.length;
    this.state.menus = this.state.menus.filter((m) => m.id !== id);
    if (this.state.menus.length === before) return false;
    this.commit();
    return true;
  }

  // ---------- CATEGORIES ----------

  createCategory(
    namaRaw: unknown,
    catatanRaw: unknown
  ): { ok: true; category: Category } | { ok: false; error: string } {
    const nama = sanitizePlainText(namaRaw, 50);
    if (!nama) return { ok: false, error: 'Nama kategori wajib diisi.' };
    const maxOrder = this.state.categories.reduce(
      (acc, c) => Math.max(acc, c.urutan),
      0
    );
    const category: Category = {
      id: `kat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nama,
      catatan: sanitizePlainText(catatanRaw, 120),
      urutan: maxOrder + 1,
    };
    this.state.categories = [...this.state.categories, category];
    this.commit();
    return { ok: true, category };
  }

  updateCategory(
    id: string,
    updates: Record<string, unknown>
  ): { ok: true; category: Category } | { ok: false; status: number; error: string } {
    const existing = this.state.categories.find((c) => c.id === id);
    if (!existing) {
      return { ok: false, status: 404, error: 'Kategori tidak ditemukan.' };
    }
    const nama =
      updates.nama !== undefined ? sanitizePlainText(updates.nama, 50) : existing.nama;
    if (!nama) {
      return { ok: false, status: 400, error: 'Nama kategori wajib diisi.' };
    }
    const updated: Category = {
      ...existing,
      nama,
      catatan:
        updates.catatan !== undefined
          ? sanitizePlainText(updates.catatan, 120)
          : existing.catatan,
    };
    this.state.categories = this.state.categories.map((c) =>
      c.id === id ? updated : c
    );
    this.commit();
    return { ok: true, category: updated };
  }

  reorderCategories(orderedIds: unknown): Category[] {
    const ids = Array.isArray(orderedIds)
      ? orderedIds.filter((x): x is string => typeof x === 'string')
      : [];
    const map = new Map(this.state.categories.map((c) => [c.id, c]));
    const reordered: Category[] = [];
    for (const id of ids) {
      const cat = map.get(id);
      if (cat) {
        reordered.push({ ...cat, urutan: reordered.length + 1 });
        map.delete(id);
      }
    }
    for (const cat of map.values()) {
      reordered.push({ ...cat, urutan: reordered.length + 1 });
    }
    this.state.categories = reordered;
    this.commit();
    return reordered;
  }

  deleteCategory(id: string): boolean {
    const before = this.state.categories.length;
    this.state.categories = this.state.categories
      .filter((c) => c.id !== id)
      .map((c, idx) => ({ ...c, urutan: idx + 1 }));
    if (this.state.categories.length === before) return false;
    this.state.menus = this.state.menus.map((m) =>
      m.kategoriId === id ? { ...m, kategoriId: 'tanpa-kategori' } : m
    );
    this.commit();
    return true;
  }

  // ---------- SETTINGS & MEDIA ----------

  updateSettings(
    updates: Record<string, unknown>
  ): { ok: true; settings: ShopSettings; warnings: string[] } | { ok: false; error: string } {
    const cur = this.state.settings;
    const warnings: string[] = [];

    let logoType = cur.logoType;
    let logoCustom = cur.logoCustom;

    if (updates.logoType === 'default') {
      logoType = 'default';
      logoCustom = '';
    } else if (updates.logoType === 'svg' && typeof updates.logoCustom === 'string') {
      const cleanedSvg = sanitizeSvgContent(updates.logoCustom);
      if (!cleanedSvg) {
        return {
          ok: false,
          error: 'File SVG mengandung elemen tidak aman atau format tidak valid.',
        };
      }
      logoType = 'svg';
      logoCustom = cleanedSvg;
    } else if (updates.logoType === 'image' && typeof updates.logoCustom === 'string') {
      const safeImg = sanitizeImageSrc(updates.logoCustom);
      if (!safeImg) {
        return { ok: false, error: 'Format gambar logo tidak valid atau terlalu besar.' };
      }
      logoType = 'image';
      logoCustom = safeImg;
    }

    let mapsEmbedUrl = cur.mapsEmbedUrl;
    if (updates.mapsEmbedUrl !== undefined) {
      const rawEmbed = typeof updates.mapsEmbedUrl === 'string' ? updates.mapsEmbedUrl.trim() : '';
      const sanitized = sanitizeGoogleMapsSrc(rawEmbed, '');
      if (!sanitized) {
        mapsEmbedUrl = DEFAULT_MAPS_EMBED_URL;
        if (rawEmbed) {
          warnings.push('URL embed Google Maps tidak valid dan dikembalikan ke bawaan.');
        }
      } else {
        mapsEmbedUrl = sanitized;
      }
    }

    let mapsDirectUrl = cur.mapsDirectUrl;
    if (updates.mapsDirectUrl !== undefined) {
      const rawDirect =
        typeof updates.mapsDirectUrl === 'string' ? updates.mapsDirectUrl.trim() : '';
      const sanitized = sanitizeSafeHttpUrl(rawDirect, '');
      if (!sanitized) {
        mapsDirectUrl = DEFAULT_MAPS_DIRECT_URL;
        if (rawDirect) {
          warnings.push('Tautan Google Maps harus diawali https:// atau http://.');
        }
      } else {
        mapsDirectUrl = sanitized;
      }
    }

    let instagram = cur.instagram;
    if (updates.instagram !== undefined) {
      const cleanIg = sanitizePlainText(updates.instagram, 60) || '@kedai.kopung';
      instagram = cleanIg.startsWith('@') ? cleanIg : `@${cleanIg}`;
    }

    let instagramUrl = cur.instagramUrl;
    if (updates.instagramUrl !== undefined) {
      const handle = instagram.replace(/^@/, '');
      const fallback = `https://instagram.com/${encodeURIComponent(handle)}`;
      const rawIgUrl =
        typeof updates.instagramUrl === 'string' ? updates.instagramUrl.trim() : '';
      const sanitized = sanitizeSafeHttpUrl(rawIgUrl, '');
      if (!sanitized) {
        instagramUrl = fallback;
        if (rawIgUrl) {
          warnings.push('URL Instagram harus diawali https:// atau http://.');
        }
      } else {
        instagramUrl = sanitized;
      }
    }

    let jamOperasional = cur.jamOperasional;
    if (Array.isArray(updates.jamOperasional)) {
      jamOperasional = cur.jamOperasional.map((day) => {
        if (!ALLOWED_DAY_KEYS.includes(day.hari)) return day;
        const incoming = updates.jamOperasional
          ? (updates.jamOperasional as unknown[]).find(
              (item) => isPlainObject(item) && item.hari === day.hari
            )
          : undefined;
        if (!isPlainObject(incoming)) return day;
        return {
          ...day,
          buka: typeof incoming.buka === 'boolean' ? incoming.buka : day.buka,
          jamBuka: normalizeOperatingTime(incoming.jamBuka, day.jamBuka),
          jamTutup: normalizeOperatingTime(incoming.jamTutup, day.jamTutup),
        };
      });
    }

    const next: ShopSettings = {
      ...cur,
      namaKedai:
        updates.namaKedai !== undefined
          ? sanitizePlainText(updates.namaKedai, 80) || cur.namaKedai
          : cur.namaKedai,
      tagline:
        updates.tagline !== undefined
          ? sanitizePlainText(updates.tagline, 160)
          : cur.tagline,
      julukanLokasi:
        updates.julukanLokasi !== undefined
          ? sanitizePlainText(updates.julukanLokasi, 80)
          : cur.julukanLokasi,
      alamat:
        updates.alamat !== undefined
          ? sanitizeMultilineText(updates.alamat, 300)
          : cur.alamat,
      instagram,
      instagramUrl,
      mapsEmbedUrl,
      mapsDirectUrl,
      heroLabel:
        updates.heroLabel !== undefined
          ? sanitizePlainText(updates.heroLabel, 80)
          : cur.heroLabel,
      heroHeadlinePrefix:
        updates.heroHeadlinePrefix !== undefined
          ? sanitizePlainText(updates.heroHeadlinePrefix, 60)
          : cur.heroHeadlinePrefix,
      heroHeadlineItalic:
        updates.heroHeadlineItalic !== undefined
          ? sanitizePlainText(updates.heroHeadlineItalic, 60)
          : cur.heroHeadlineItalic,
      heroHeadlineSuffix:
        updates.heroHeadlineSuffix !== undefined
          ? sanitizePlainText(updates.heroHeadlineSuffix, 60)
          : cur.heroHeadlineSuffix,
      heroSubjudul:
        updates.heroSubjudul !== undefined
          ? sanitizeMultilineText(updates.heroSubjudul, 280)
          : cur.heroSubjudul,
      heroTombolUtama:
        updates.heroTombolUtama !== undefined
          ? sanitizePlainText(updates.heroTombolUtama, 40) || cur.heroTombolUtama
          : cur.heroTombolUtama,
      heroTombolSekunder:
        updates.heroTombolSekunder !== undefined
          ? sanitizePlainText(updates.heroTombolSekunder, 40) || cur.heroTombolSekunder
          : cur.heroTombolSekunder,
      sekilasJudulPrefix:
        updates.sekilasJudulPrefix !== undefined
          ? sanitizePlainText(updates.sekilasJudulPrefix, 60)
          : cur.sekilasJudulPrefix,
      sekilasJudulItalic:
        updates.sekilasJudulItalic !== undefined
          ? sanitizePlainText(updates.sekilasJudulItalic, 60)
          : cur.sekilasJudulItalic,
      sekilasJudulSuffix:
        updates.sekilasJudulSuffix !== undefined
          ? sanitizePlainText(updates.sekilasJudulSuffix, 60)
          : cur.sekilasJudulSuffix,
      sekilasDeskripsi:
        updates.sekilasDeskripsi !== undefined
          ? sanitizeMultilineText(updates.sekilasDeskripsi, 500)
          : cur.sekilasDeskripsi,
      tentangHeadlinePrefix:
        updates.tentangHeadlinePrefix !== undefined
          ? sanitizePlainText(updates.tentangHeadlinePrefix, 60)
          : cur.tentangHeadlinePrefix,
      tentangHeadlineItalic:
        updates.tentangHeadlineItalic !== undefined
          ? sanitizePlainText(updates.tentangHeadlineItalic, 60)
          : cur.tentangHeadlineItalic,
      tentangJudulCeritaPrefix:
        updates.tentangJudulCeritaPrefix !== undefined
          ? sanitizePlainText(updates.tentangJudulCeritaPrefix, 60)
          : cur.tentangJudulCeritaPrefix,
      tentangJudulCeritaItalic:
        updates.tentangJudulCeritaItalic !== undefined
          ? sanitizePlainText(updates.tentangJudulCeritaItalic, 60)
          : cur.tentangJudulCeritaItalic,
      tentangJudulCeritaSuffix:
        updates.tentangJudulCeritaSuffix !== undefined
          ? sanitizePlainText(updates.tentangJudulCeritaSuffix, 60)
          : cur.tentangJudulCeritaSuffix,
      tentangParagraf1:
        updates.tentangParagraf1 !== undefined
          ? sanitizeMultilineText(updates.tentangParagraf1, 600)
          : cur.tentangParagraf1,
      tentangParagraf2:
        updates.tentangParagraf2 !== undefined
          ? sanitizeMultilineText(updates.tentangParagraf2, 600)
          : cur.tentangParagraf2,
      jamOperasional,
      logoCustom,
      logoType,
      logoColorMode: ALLOWED_LOGO_MODES.includes(
        updates.logoColorMode as ShopSettings['logoColorMode']
      )
        ? (updates.logoColorMode as ShopSettings['logoColorMode'])
        : cur.logoColorMode,
      useLogoAsFavicon:
        typeof updates.useLogoAsFavicon === 'boolean'
          ? updates.useLogoAsFavicon
          : cur.useLogoAsFavicon,
      commentAutoApprove:
        typeof updates.commentAutoApprove === 'boolean'
          ? updates.commentAutoApprove
          : cur.commentAutoApprove,
      notesBoardOpen:
        typeof updates.notesBoardOpen === 'boolean'
          ? updates.notesBoardOpen
          : cur.notesBoardOpen,
    };

    this.state.settings = next;
    this.commit();
    return { ok: true, settings: structuredClone(next), warnings };
  }

  updateAboutPhoto(
    slot: AboutPhotoSlotKey,
    updates: Record<string, unknown>
  ): { ok: true; photo: AboutPhoto } | { ok: false; status: number; error: string } {
    const existing = this.state.aboutPhotos.find((p) => p.slot === slot);
    if (!existing) {
      return { ok: false, status: 404, error: 'Slot foto tidak ditemukan.' };
    }
    const nextFoto =
      updates.foto !== undefined
        ? updates.foto === ''
          ? ''
          : sanitizeImageSrc(updates.foto)
        : existing.foto;

    if (updates.foto && updates.foto !== '' && !nextFoto) {
      return { ok: false, status: 400, error: 'Format foto tidak valid atau terlalu besar.' };
    }

    const updated: AboutPhoto = {
      ...existing,
      foto: nextFoto,
      alt:
        updates.alt !== undefined
          ? sanitizePlainText(updates.alt, 140)
          : existing.alt,
      fileName:
        updates.fileName === undefined
          ? existing.fileName
          : updates.fileName === null
          ? undefined
          : sanitizePlainText(updates.fileName, 120) || undefined,
      fileSizeText:
        updates.fileSizeText === undefined
          ? existing.fileSizeText
          : updates.fileSizeText === null
          ? undefined
          : sanitizePlainText(updates.fileSizeText, 40) || undefined,
    };

    this.state.aboutPhotos = this.state.aboutPhotos.map((p) =>
      p.slot === slot ? updated : p
    );
    this.commit();
    return { ok: true, photo: updated };
  }

  updateInstagramTile(
    id: string,
    updates: Record<string, unknown>
  ): { ok: true; tile: InstagramTile } | { ok: false; status: number; error: string } {
    const existing = this.state.instagramTiles.find((t) => t.id === id);
    if (!existing) {
      return { ok: false, status: 404, error: 'Tile Instagram tidak ditemukan.' };
    }

    const nextFoto =
      updates.foto !== undefined
        ? updates.foto === ''
          ? ''
          : sanitizeImageSrc(updates.foto)
        : existing.foto;
    if (updates.foto && updates.foto !== '' && !nextFoto) {
      return { ok: false, status: 400, error: 'Format foto tidak valid atau terlalu besar.' };
    }

    let nextUrl = existing.url;
    if (updates.url !== undefined) {
      const rawUrl = typeof updates.url === 'string' ? updates.url.trim() : '';
      if (!rawUrl) {
        nextUrl = undefined;
      } else {
        const safeUrl = sanitizeSafeHttpUrl(rawUrl, '');
        if (!safeUrl) {
          return {
            ok: false,
            status: 400,
            error: 'Link postingan harus berupa URL https:// atau http:// yang valid.',
          };
        }
        nextUrl = safeUrl;
      }
    }

    const updated: InstagramTile = {
      ...existing,
      label:
        updates.label !== undefined
          ? sanitizePlainText(updates.label, 40)
          : existing.label,
      foto: nextFoto,
      url: nextUrl,
      fileName:
        updates.fileName === undefined
          ? existing.fileName
          : updates.fileName === null
          ? undefined
          : sanitizePlainText(updates.fileName, 120) || undefined,
      fileSizeText:
        updates.fileSizeText === undefined
          ? existing.fileSizeText
          : updates.fileSizeText === null
          ? undefined
          : sanitizePlainText(updates.fileSizeText, 40) || undefined,
    };

    this.state.instagramTiles = this.state.instagramTiles.map((t) =>
      t.id === id ? updated : t
    );
    this.commit();
    return { ok: true, tile: updated };
  }

  // ---------- COMMENTS / VISITOR NOTES ----------

  submitComment(
    payload: {
      nama?: unknown;
      pesan?: unknown;
      warna?: unknown;
      idempotencyKey?: unknown;
      honeypot?: unknown;
    }
  ):
    | {
        ok: true;
        note: VisitorNote;
        deduplicated: boolean;
        publishedImmediately: boolean;
      }
    | { ok: false; status: number; code: string; error: string } {
    this.pruneTransientRecords();

    if (!this.isNotesBoardOpen()) {
      return {
        ok: false,
        status: 403,
        code: 'board_closed',
        error: 'Pengiriman catatan baru sedang ditutup sementara.',
      };
    }

    // Honeypot field — bots often fill hidden inputs
    if (typeof payload.honeypot === 'string' && payload.honeypot.trim().length > 0) {
      return {
        ok: false,
        status: 400,
        code: 'spam',
        error: 'Permintaan tidak dapat diproses.',
      };
    }

    const rawMsg = typeof payload.pesan === 'string' ? payload.pesan : '';
    const trimmedRaw = rawMsg.trim();
    if (!trimmedRaw) {
      return {
        ok: false,
        status: 400,
        code: 'empty',
        error: 'Pesan tidak boleh kosong.',
      };
    }
    if (trimmedRaw.length > MAX_NOTE_MESSAGE_LENGTH) {
      return {
        ok: false,
        status: 400,
        code: 'too_long',
        error: `Pesan maksimal ${MAX_NOTE_MESSAGE_LENGTH} karakter.`,
      };
    }

    const cleanName =
      sanitizePlainText(payload.nama, MAX_NOTE_NAME_LENGTH) || 'Anonim';
    const cleanMessage = sanitizePlainText(trimmedRaw, MAX_NOTE_MESSAGE_LENGTH);
    if (!cleanMessage) {
      return {
        ok: false,
        status: 400,
        code: 'invalid',
        error: 'Pesan tidak mengandung teks yang valid.',
      };
    }

    // Idempotency key prevents accidental double-clicks/retries from creating duplicates
    const idemKey =
      typeof payload.idempotencyKey === 'string' &&
      payload.idempotencyKey.trim().length >= 8
        ? sha256Hex(payload.idempotencyKey.trim().slice(0, 128))
        : null;
    if (idemKey) {
      const prevIdem = this.state.idempotencyRecords.find((r) => r.key === idemKey);
      if (prevIdem) {
        const existingNote = this.state.notes.find((n) => n.id === prevIdem.noteId);
        if (existingNote) {
          return {
            ok: true,
            note: existingNote,
            deduplicated: true,
            publishedImmediately: existingNote.status === 'approved',
          };
        }
      }
    }

    // Automated spam check
    const spamCheck = detectCommentSpam(cleanName, cleanMessage);
    if (spamCheck.isSpam) {
      return {
        ok: false,
        status: 400,
        code: 'spam',
        error: spamCheck.reason || 'Pesan terdeteksi sebagai spam.',
      };
    }

    // Duplicate message detection within 10-minute window
    const normalizedText = normalizeCommentForHash(cleanMessage);
    if (normalizedText.length >= 6) {
      const msgHash = sha256Hex(normalizedText);
      const isDup = this.state.commentHashes.some((r) => r.hash === msgHash);
      if (isDup) {
        return {
          ok: false,
          status: 409,
          code: 'duplicate',
          error: 'Catatan yang sama baru saja dikirim. Tulis pesan yang berbeda.',
        };
      }
      this.state.commentHashes.push({ hash: msgHash, createdAt: Date.now() });
    }

    const publishedImmediately = Boolean(this.state.settings.commentAutoApprove);
    const rotations = [-2, -1.5, -1, 1, 1.5, 2];
    const rotasi = rotations[Math.floor(Math.random() * rotations.length)];

    const note: VisitorNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nama: cleanName,
      pesan: cleanMessage,
      warna: sanitizeNoteColor(payload.warna),
      status: publishedImmediately ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
      rotasi,
      reportCount: 0,
    };

    if (idemKey) {
      this.state.idempotencyRecords.push({
        key: idemKey,
        noteId: note.id,
        createdAt: Date.now(),
      });
    }

    this.state.notes = [note, ...this.state.notes];
    this.commit();
    return { ok: true, note, deduplicated: false, publishedImmediately };
  }

  reportComment(
    noteId: string,
    ipHash: string
  ): { ok: true; alreadyReported: boolean } | { ok: false; status: number; error: string } {
    this.pruneTransientRecords();
    const note = this.state.notes.find((n) => n.id === noteId);
    if (!note || note.status === 'hidden' || note.status === 'rejected' || note.status === 'pending') {
      return { ok: false, status: 404, error: 'Catatan tidak ditemukan.' };
    }

    const dedupeKey = sha256Hex(`${ipHash}:${noteId}`);
    if (this.state.reportRecords.some((r) => r.key === dedupeKey)) {
      return { ok: true, alreadyReported: true };
    }

    this.state.reportRecords.push({ key: dedupeKey, createdAt: Date.now() });
    this.state.notes = this.state.notes.map((n) =>
      n.id === noteId
        ? {
            ...n,
            status: 'reported',
            reportCount: (n.reportCount ?? 0) + 1,
          }
        : n
    );
    this.commit();
    return { ok: true, alreadyReported: false };
  }

  updateNoteStatus(
    id: string,
    statusRaw: unknown
  ): { ok: true; note: VisitorNote } | { ok: false; status: number; error: string } {
    if (!ALLOWED_NOTE_STATUSES.includes(statusRaw as NoteStatus)) {
      return { ok: false, status: 400, error: 'Status moderasi tidak valid.' };
    }
    const existing = this.state.notes.find((n) => n.id === id);
    if (!existing) {
      return { ok: false, status: 404, error: 'Catatan tidak ditemukan.' };
    }
    const updated: VisitorNote = {
      ...existing,
      status: statusRaw as NoteStatus,
      reportCount: statusRaw === 'approved' ? 0 : existing.reportCount ?? 0,
    };
    this.state.notes = this.state.notes.map((n) => (n.id === id ? updated : n));
    this.commit();
    return { ok: true, note: updated };
  }

  bulkModerateNotes(
    idsRaw: unknown,
    action: unknown
  ): { ok: true; count: number } | { ok: false; error: string } {
    if (!Array.isArray(idsRaw) || idsRaw.length === 0) {
      return { ok: false, error: 'Pilih minimal satu catatan.' };
    }
    const idSet = new Set(idsRaw.filter((x): x is string => typeof x === 'string'));
    if (idSet.size === 0) {
      return { ok: false, error: 'ID catatan tidak valid.' };
    }

    if (action === 'delete') {
      const before = this.state.notes.length;
      this.state.notes = this.state.notes.filter((n) => !idSet.has(n.id));
      const removed = before - this.state.notes.length;
      this.commit();
      return { ok: true, count: removed };
    }

    if (ALLOWED_NOTE_STATUSES.includes(action as NoteStatus)) {
      const target = action as NoteStatus;
      let count = 0;
      this.state.notes = this.state.notes.map((n) => {
        if (!idSet.has(n.id)) return n;
        count += 1;
        return {
          ...n,
          status: target,
          reportCount: target === 'approved' ? 0 : n.reportCount ?? 0,
        };
      });
      this.commit();
      return { ok: true, count };
    }

    return { ok: false, error: 'Aksi moderasi massal tidak valid.' };
  }

  deleteNote(id: string): boolean {
    const before = this.state.notes.length;
    this.state.notes = this.state.notes.filter((n) => n.id !== id);
    if (this.state.notes.length === before) return false;
    this.commit();
    return true;
  }

  // ---------- BACKUP / RESTORE / RESET ----------

  exportBackupV2() {
    // Explicitly NEVER include auth hashes, sessions, idempotencyKeys, reportRecords, or commentHashes
    return {
      version: BACKUP_FORMAT_VERSION,
      app: 'kedai-kopi-kopung',
      exportedAt: new Date().toISOString(),
      data: {
        settings: structuredClone(this.state.settings),
        categories: structuredClone(this.state.categories),
        menus: structuredClone(this.state.menus),
        aboutPhotos: structuredClone(this.state.aboutPhotos),
        instagramTiles: structuredClone(this.state.instagramTiles),
        notes: structuredClone(this.state.notes),
      },
    };
  }

  importBackup(raw: unknown): { ok: true; sourceVersion: number } | { ok: false; error: string } {
    const result = validateBackupPayload(raw, {
      mapsEmbedUrl: DEFAULT_MAPS_EMBED_URL,
      mapsDirectUrl: DEFAULT_MAPS_DIRECT_URL,
      instagramUrl: INITIAL_SEED_DATA.settings.instagramUrl,
      aboutPhotos: INITIAL_SEED_DATA.aboutPhotos,
      instagramTiles: INITIAL_SEED_DATA.instagramTiles,
    });
    if (!result.ok) {
      return result;
    }

    const { data } = result;
    // Atomic replacement of CMS content while preserving server auth credentials
    this.state = {
      ...this.state,
      settings: data.settings as unknown as ShopSettings,
      categories: data.categories,
      menus: data.menus,
      aboutPhotos: data.aboutPhotos,
      instagramTiles: data.instagramTiles,
      notes: data.notes,
    };
    this.commit();
    return { ok: true, sourceVersion: data.version };
  }

  resetContentToSeed(): void {
    const seed = structuredClone(INITIAL_SEED_DATA);
    // Keep server auth credentials intact on content reset!
    this.state = {
      ...this.state,
      settings: seed.settings,
      categories: seed.categories,
      menus: seed.menus,
      aboutPhotos: seed.aboutPhotos,
      instagramTiles: seed.instagramTiles,
      notes: seed.notes,
      idempotencyRecords: [],
      commentHashes: [],
      reportRecords: [],
    };
    this.commit();
  }
}
