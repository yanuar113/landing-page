export type NoteColor =
  | '#FFF3B8'
  | '#D9E6FF'
  | '#D6F2E4'
  | '#FFE0CC'
  | '#F7DDF0'
  | '#E6DDFC'
  | '#F3E6D3'
  | '#D4F1F4';

export type NoteStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'hidden'
  | 'reported';

export type LogoColorMode = 'asli' | 'krem' | 'putih';

export type AboutPhotoSlotKey = 'suasana' | 'racikan' | 'interior' | 'tim';

export type DayKey =
  | 'senin'
  | 'selasa'
  | 'rabu'
  | 'kamis'
  | 'jumat'
  | 'sabtu'
  | 'minggu';

export const ALLOWED_NOTE_COLORS: readonly NoteColor[] = [
  '#FFF3B8',
  '#D9E6FF',
  '#D6F2E4',
  '#FFE0CC',
  '#F7DDF0',
  '#E6DDFC',
  '#F3E6D3',
  '#D4F1F4',
];

export const ALLOWED_NOTE_STATUSES: readonly NoteStatus[] = [
  'pending',
  'approved',
  'rejected',
  'hidden',
  'reported',
];

export const ALLOWED_ABOUT_SLOTS: readonly AboutPhotoSlotKey[] = [
  'suasana',
  'racikan',
  'interior',
  'tim',
];

export const ALLOWED_DAY_KEYS: readonly DayKey[] = [
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
  'minggu',
];

export const ALLOWED_LOGO_MODES: readonly LogoColorMode[] = [
  'asli',
  'krem',
  'putih',
];

export const ALLOWED_ILLUSTRATIONS = [
  'iced-americano',
  'iced-latte',
  'iced-mocha',
  'iced-kopi-susu',
  'hot-chocolate',
  'iced-matcha',
  'plate-cireng',
  'plate-fries',
  'plate-banana',
] as const;

export const MAX_NOTE_NAME_LENGTH = 40;
export const MAX_NOTE_MESSAGE_LENGTH = 140;
export const MAX_IMAGE_DATA_URL_LENGTH = 2_800_000; // ~2 MB binary base64 overhead
export const MAX_SVG_LENGTH = 250_000;
export const BACKUP_FORMAT_VERSION = 2;

export function sanitizePlainText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeMultilineText(input: unknown, maxLength = 2000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLength);
}

/**
 * Allows only http: / https: URLs without embedded credentials.
 */
export function sanitizeSafeHttpUrl(rawInput: unknown, fallback = ''): string {
  if (typeof rawInput !== 'string') return fallback;
  const trimmed = rawInput.trim();
  if (!trimmed) return fallback;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return fallback;
    }
    if (parsed.username || parsed.password) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

/**
 * Strict Google Maps embed URL sanitizer.
 * Only permits https://(www.|maps.)google.com/maps/embed...
 */
export function sanitizeGoogleMapsSrc(rawInput: unknown, fallback: string): string {
  if (typeof rawInput !== 'string') return fallback;
  const trimmed = rawInput.trim();
  if (!trimmed) return fallback;

  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const candidate = (srcMatch ? srcMatch[1] : trimmed).trim();

  try {
    const parsed = new URL(candidate);
    const isAllowedHost =
      parsed.hostname === 'www.google.com' ||
      parsed.hostname === 'maps.google.com';
    const isEmbedPath =
      parsed.pathname === '/maps/embed' ||
      parsed.pathname.startsWith('/maps/embed/');
    if (
      parsed.protocol === 'https:' &&
      isAllowedHost &&
      isEmbedPath &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Allows local root-relative asset paths, safe https URLs, or bounded raster data URLs.
 */
export function sanitizeImageSrc(rawInput: unknown): string {
  if (typeof rawInput !== 'string') return '';
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) return '';

  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/images/')
  ) {
    if (trimmed.includes('..') || /[\u0000-\u001F\u007F"'<>\\]/.test(trimmed)) {
      return '';
    }
    return trimmed;
  }

  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#([0-9]+);?/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n');
}

const DISALLOWED_SVG_TAGS = [
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'style',
  'link',
  'meta',
  'animate',
  'animatemotion',
  'animatetransform',
  'set',
  'use',
  'image',
  'feimage',
  'a',
  'handler',
  'audio',
  'video',
];

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'title',
  'desc',
  'text',
  'tspan',
]);

const ALLOWED_SVG_ATTRS = new Set([
  'xmlns',
  'viewbox',
  'width',
  'height',
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-miterlimit',
  'opacity',
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'transform',
  'id',
  'offset',
  'stop-color',
  'stop-opacity',
  'clip-path',
  'clip-rule',
  'mask',
  'font-family',
  'font-size',
  'font-weight',
  'letter-spacing',
  'text-anchor',
  'dominant-baseline',
  'preserveaspectratio',
  'gradientunits',
  'gradienttransform',
  'spreadmethod',
  'role',
  'aria-label',
  'aria-hidden',
  'version',
]);

/**
 * Strict allowlist SVG sanitizer that rejects active tags, event handlers,
 * entity-obfuscated schemes, stylesheets, and external references.
 * Returns null if input is not a safe <svg> document.
 */
export function sanitizeSvgContent(svgRaw: unknown): string | null {
  if (typeof svgRaw !== 'string') return null;
  if (svgRaw.length === 0 || svgRaw.length > MAX_SVG_LENGTH) return null;

  let cleaned = svgRaw
    .replace(/^\uFEFF/, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!ENTITY[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .trim();

  if (!/^<svg[\s>]/i.test(cleaned)) {
    return null;
  }

  // Reject any disallowed tag names outright (safer than trying to strip nested regexes)
  const decodedCheck = decodeBasicEntities(cleaned).toLowerCase();
  for (const badTag of DISALLOWED_SVG_TAGS) {
    const tagRe = new RegExp(`<\\s*\\/?\\s*${badTag}(?=[\\s/>]|$)`, 'i');
    if (tagRe.test(cleaned) || tagRe.test(decodedCheck)) {
      return null;
    }
  }

  // Reject javascript:, vbscript:, data:, or @import anywhere in SVG
  if (/(javascript|vbscript|data)\s*:/i.test(decodedCheck.replace(/\s+/g, ''))) {
    return null;
  }
  if (/@import|expression\s*\(/i.test(decodedCheck)) {
    return null;
  }

  // Parse and rebuild every tag strictly using the allowlists
  const tagPattern = /<\/?\s*([a-zA-Z][a-zA-Z0-9:-]*)([^>]*?)(\/?)>/g;
  const output: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(cleaned)) !== null) {
    // Text between tags: escape < and > defensively
    if (match.index > lastIndex) {
      const textChunk = cleaned.slice(lastIndex, match.index);
      output.push(textChunk.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    }

    const fullTag = match[0];
    const isClosing = fullTag.startsWith('</');
    const rawTagName = match[1].toLowerCase();
    const rawAttrs = match[2] || '';
    const isSelfClosing = match[3] === '/';

    if (!ALLOWED_SVG_TAGS.has(rawTagName)) {
      return null;
    }

    if (isClosing) {
      output.push(`</${rawTagName}>`);
    } else {
      const safeAttrs: string[] = [];
      // Handle slash-separated attribute evasion (e.g. <svg/onload=...>)
      const normalizedAttrs = rawAttrs.replace(/\//g, ' ');
      const attrPattern =
        /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
      let attrMatch: RegExpExecArray | null;

      while ((attrMatch = attrPattern.exec(normalizedAttrs)) !== null) {
        const attrName = attrMatch[1].toLowerCase();
        const attrVal = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '';

        if (attrName.startsWith('on')) return null;
        if (attrName === 'href' || attrName === 'xlink:href' || attrName === 'style') {
          return null;
        }
        if (!ALLOWED_SVG_ATTRS.has(attrName)) continue;

        const decodedVal = decodeBasicEntities(attrVal);
        if (
          /(javascript|vbscript|data)\s*:/i.test(decodedVal.replace(/\s+/g, '')) ||
          (/url\s*\(/i.test(decodedVal) && !/^url\(\s*#[a-zA-Z0-9_-]+\s*\)$/.test(decodedVal.trim()))
        ) {
          return null;
        }

        const escapedVal = attrVal
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        safeAttrs.push(`${attrName}="${escapedVal}"`);
      }

      if (rawTagName === 'svg' && !safeAttrs.some((a) => a.startsWith('xmlns='))) {
        safeAttrs.unshift('xmlns="http://www.w3.org/2000/svg"');
      }

      const attrStr = safeAttrs.length > 0 ? ` ${safeAttrs.join(' ')}` : '';
      output.push(`<${rawTagName}${attrStr}${isSelfClosing ? ' />' : '>'}`);
    }

    lastIndex = tagPattern.lastIndex;
  }

  if (lastIndex < cleaned.length) {
    const tail = cleaned.slice(lastIndex);
    if (tail.includes('<')) return null;
    output.push(tail.replace(/>/g, '&gt;'));
  }

  const finalSvg = output.join('').trim();
  if (!/^<svg[\s>]/i.test(finalSvg) || !/<\/svg>$/i.test(finalSvg)) {
    return null;
  }
  return finalSvg;
}

export function svgToSafeDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function isValidOperatingTime(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim().replace(':', '.');
  return /^([01]\d|2[0-3])\.[0-5]\d$/.test(trimmed);
}

export function normalizeOperatingTime(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().replace(':', '.');
  return isValidOperatingTime(trimmed) ? trimmed : fallback;
}

export function normalizeNoteStatus(raw: unknown): NoteStatus {
  if (raw === 'pending' || raw === 'baru') return 'pending';
  if (raw === 'approved' || raw === 'terbit') return 'approved';
  if (raw === 'rejected') return 'rejected';
  if (raw === 'hidden' || raw === 'disembunyikan') return 'hidden';
  if (raw === 'reported' || raw === 'dilaporkan') return 'reported';
  return 'pending';
}

export function normalizeCommentForHash(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SpamCheckResult {
  isSpam: boolean;
  reason?: string;
}

export function detectCommentSpam(nama: string, pesan: string): SpamCheckResult {
  const combined = `${nama} ${pesan}`.toLowerCase();

  // Block links/URLs to prevent spam & malicious URL drops in visitor notes
  if (
    /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|top|vip|site|click|id|me|ly|io)\b)/i.test(
      combined
    )
  ) {
    return { isSpam: true, reason: 'Tautan tidak diperbolehkan di papan catatan.' };
  }

  // Known Indonesian/global spam keywords
  if (
    /(slot\s*gacor|judi\s*online|togel|sbobet|pinjol|crypto\s*signal|whatsapp\s*\+?62|hubungi\s*wa|cek\s*bio\s*profit|maxwin)/i.test(
      combined
    )
  ) {
    return { isSpam: true, reason: 'Pesan terdeteksi mengandung konten terlarang.' };
  }

  // Excessive repeated single character (e.g. "aaaaaaaaaaaa")
  if (/(.)\1{9,}/u.test(pesan)) {
    return { isSpam: true, reason: 'Pesan mengandung pengulangan karakter berlebihan.' };
  }

  // Excessive uppercase screaming when message is long enough
  const letters = pesan.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 24) {
    const upperCount = pesan.replace(/[^A-Z]/g, '').length;
    if (upperCount / letters.length > 0.85) {
      return { isSpam: true, reason: 'Hindari penggunaan huruf kapital berlebihan.' };
    }
  }

  return { isSpam: false };
}

export function validateAdminPasswordStrength(password: unknown): {
  ok: boolean;
  error?: string;
} {
  if (typeof password !== 'string') {
    return { ok: false, error: 'Password wajib berupa teks.' };
  }
  if (password.length < 10) {
    return { ok: false, error: 'Password minimal 10 karakter.' };
  }
  if (password.length > 128) {
    return { ok: false, error: 'Password maksimal 128 karakter.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      ok: false,
      error: 'Password harus mengandung minimal satu huruf dan satu angka.',
    };
  }
  const lowered = password.toLowerCase();
  if (
    ['admin12345', 'password123', 'kopung1234', '1234567890'].includes(lowered)
  ) {
    return { ok: false, error: 'Password terlalu umum. Gunakan kombinasi lain.' };
  }
  return { ok: true };
}

export function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function sanitizeNoteColor(raw: unknown): NoteColor {
  if (ALLOWED_NOTE_COLORS.includes(raw as NoteColor)) {
    return raw as NoteColor;
  }
  return '#FFF3B8';
}

export interface ValidatedBackupData {
  version: number;
  settings: Record<string, unknown>;
  categories: Array<{
    id: string;
    nama: string;
    catatan: string;
    urutan: number;
  }>;
  menus: Array<{
    id: string;
    nama: string;
    deskripsi: string;
    harga: number;
    kategoriId: string;
    varian: string[];
    badge: string;
    foto: string;
    tersedia: boolean;
    featured: boolean;
    urutan: number;
    ilustrasi?: (typeof ALLOWED_ILLUSTRATIONS)[number];
    warnaLatar?: string;
  }>;
  aboutPhotos: Array<{
    slot: AboutPhotoSlotKey;
    judul: string;
    posisiLabel: string;
    foto: string;
    alt: string;
    fileName?: string;
    fileSizeText?: string;
    warnaPlaceholder: string;
  }>;
  instagramTiles: Array<{
    id: string;
    label: string;
    foto: string;
    bg: string;
    url?: string;
    fileName?: string;
    fileSizeText?: string;
  }>;
  notes: Array<{
    id: string;
    nama: string;
    pesan: string;
    warna: NoteColor;
    status: NoteStatus;
    createdAt: string;
    rotasi: number;
    reportCount?: number;
  }>;
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9A-Fa-f]{6}$/.test(raw.trim())) {
    return raw.trim().toUpperCase();
  }
  return fallback;
}

function sanitizeId(raw: unknown, fallbackPrefix: string, idx: number): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    if (cleaned.length > 0) return cleaned;
  }
  return `${fallbackPrefix}-${idx + 1}`;
}

/**
 * Validates and sanitizes an imported backup JSON (supports v2 envelope and valid legacy v1 raw DB).
 * Explicitly strips any password, hash, session token, or unexpected properties.
 */
export function validateBackupPayload(
  raw: unknown,
  defaults: {
    mapsEmbedUrl: string;
    mapsDirectUrl: string;
    instagramUrl: string;
    aboutPhotos: ValidatedBackupData['aboutPhotos'];
    instagramTiles: ValidatedBackupData['instagramTiles'];
  }
): { ok: true; data: ValidatedBackupData } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Format file cadangan harus berupa objek JSON.' };
  }

  // Support v2 wrapper ({ version: 2, exportedAt, data: {...} }) and legacy v1 flat object
  let version = 1;
  let root: Record<string, unknown> = raw;
  if ('data' in raw && isPlainObject(raw.data) && typeof raw.version === 'number') {
    if (raw.version > BACKUP_FORMAT_VERSION || raw.version < 1) {
      return {
        ok: false,
        error: `Versi cadangan (${raw.version}) tidak didukung.`,
      };
    }
    version = raw.version;
    root = raw.data;
  }

  if (!isPlainObject(root.settings)) {
    return { ok: false, error: 'Bagian "settings" tidak ditemukan atau tidak valid.' };
  }
  if (!Array.isArray(root.menus) || root.menus.length > 300) {
    return { ok: false, error: 'Bagian "menus" tidak valid atau melebihi batas (300).' };
  }
  if (root.categories !== undefined && (!Array.isArray(root.categories) || root.categories.length > 50)) {
    return { ok: false, error: 'Bagian "categories" tidak valid atau melebihi batas (50).' };
  }
  if (root.notes !== undefined && (!Array.isArray(root.notes) || root.notes.length > 2000)) {
    return { ok: false, error: 'Bagian "notes" tidak valid atau melebihi batas (2000).' };
  }

  const s = root.settings;

  // Validate operating hours
  const defaultDays: Array<{ hari: DayKey; label: string }> = [
    { hari: 'senin', label: 'Senin' },
    { hari: 'selasa', label: 'Selasa' },
    { hari: 'rabu', label: 'Rabu' },
    { hari: 'kamis', label: 'Kamis' },
    { hari: 'jumat', label: 'Jumat' },
    { hari: 'sabtu', label: 'Sabtu' },
    { hari: 'minggu', label: 'Minggu' },
  ];

  const jamOperasional = defaultDays.map(({ hari, label }) => {
    const incoming = Array.isArray(s.jamOperasional)
      ? s.jamOperasional.find((item) => isPlainObject(item) && item.hari === hari)
      : undefined;
    const obj = isPlainObject(incoming) ? incoming : {};
    return {
      hari,
      label,
      buka: typeof obj.buka === 'boolean' ? obj.buka : true,
      jamBuka: normalizeOperatingTime(obj.jamBuka, '17.00'),
      jamTutup: normalizeOperatingTime(obj.jamTutup, '23.30'),
    };
  });

  // Strict logo validation (NEVER accept unsanitized SVG)
  let logoType: 'default' | 'svg' | 'image' = 'default';
  let logoCustom = '';
  if (s.logoType === 'svg' && typeof s.logoCustom === 'string' && s.logoCustom.trim()) {
    const safeSvg = sanitizeSvgContent(s.logoCustom);
    if (!safeSvg) {
      return {
        ok: false,
        error: 'Logo SVG di file cadangan mengandung elemen tidak aman dan ditolak.',
      };
    }
    logoType = 'svg';
    logoCustom = safeSvg;
  } else if (
    s.logoType === 'image' &&
    typeof s.logoCustom === 'string' &&
    s.logoCustom.trim()
  ) {
    const safeImg = sanitizeImageSrc(s.logoCustom);
    if (safeImg) {
      logoType = 'image';
      logoCustom = safeImg;
    }
  }

  const rawIg = sanitizePlainText(s.instagram, 60) || '@kedai.kopung';
  const normalizedIg = rawIg.startsWith('@') ? rawIg : `@${rawIg}`;
  const igHandle = normalizedIg.replace(/^@/, '');

  // Explicit allowlist of settings (never copies adminPassword / hashes / tokens / unknown fields)
  const cleanSettings: Record<string, unknown> = {
    namaKedai: sanitizePlainText(s.namaKedai, 80) || 'Kedai Kopi Kopung',
    tagline: sanitizePlainText(s.tagline, 160),
    julukanLokasi: sanitizePlainText(s.julukanLokasi, 80),
    alamat: sanitizeMultilineText(s.alamat, 300),
    instagram: normalizedIg,
    instagramUrl: sanitizeSafeHttpUrl(
      s.instagramUrl,
      defaults.instagramUrl || `https://instagram.com/${encodeURIComponent(igHandle)}`
    ),
    mapsEmbedUrl: sanitizeGoogleMapsSrc(s.mapsEmbedUrl, defaults.mapsEmbedUrl),
    mapsDirectUrl: sanitizeSafeHttpUrl(s.mapsDirectUrl, defaults.mapsDirectUrl),
    heroLabel: sanitizePlainText(s.heroLabel, 80),
    heroHeadlinePrefix: sanitizePlainText(s.heroHeadlinePrefix, 60),
    heroHeadlineItalic: sanitizePlainText(s.heroHeadlineItalic, 60),
    heroHeadlineSuffix: sanitizePlainText(s.heroHeadlineSuffix, 60),
    heroSubjudul: sanitizeMultilineText(s.heroSubjudul, 280),
    heroTombolUtama: sanitizePlainText(s.heroTombolUtama, 40) || 'Lihat Menu',
    heroTombolSekunder: sanitizePlainText(s.heroTombolSekunder, 40) || 'Cara ke sini',
    sekilasJudulPrefix: sanitizePlainText(s.sekilasJudulPrefix, 60),
    sekilasJudulItalic: sanitizePlainText(s.sekilasJudulItalic, 60),
    sekilasJudulSuffix: sanitizePlainText(s.sekilasJudulSuffix, 60),
    sekilasDeskripsi: sanitizeMultilineText(s.sekilasDeskripsi, 500),
    tentangHeadlinePrefix: sanitizePlainText(s.tentangHeadlinePrefix, 60),
    tentangHeadlineItalic: sanitizePlainText(s.tentangHeadlineItalic, 60),
    tentangJudulCeritaPrefix: sanitizePlainText(s.tentangJudulCeritaPrefix, 60),
    tentangJudulCeritaItalic: sanitizePlainText(s.tentangJudulCeritaItalic, 60),
    tentangJudulCeritaSuffix: sanitizePlainText(s.tentangJudulCeritaSuffix, 60),
    tentangParagraf1: sanitizeMultilineText(s.tentangParagraf1, 600),
    tentangParagraf2: sanitizeMultilineText(s.tentangParagraf2, 600),
    jamOperasional,
    logoCustom,
    logoType,
    logoColorMode: ALLOWED_LOGO_MODES.includes(s.logoColorMode as LogoColorMode)
      ? (s.logoColorMode as LogoColorMode)
      : 'krem',
    useLogoAsFavicon:
      typeof s.useLogoAsFavicon === 'boolean' ? s.useLogoAsFavicon : true,
    commentAutoApprove:
      typeof s.commentAutoApprove === 'boolean' ? s.commentAutoApprove : false,
    notesBoardOpen:
      typeof s.notesBoardOpen === 'boolean' ? s.notesBoardOpen : true,
  };

  // Validate categories
  const rawCats = Array.isArray(root.categories) ? root.categories : [];
  const categories: ValidatedBackupData['categories'] = [];
  const seenCatIds = new Set<string>();
  for (let i = 0; i < rawCats.length; i++) {
    const c = rawCats[i];
    if (!isPlainObject(c)) {
      return { ok: false, error: `Data kategori ke-${i + 1} tidak valid.` };
    }
    const nama = sanitizePlainText(c.nama, 50);
    if (!nama) {
      return { ok: false, error: `Nama kategori ke-${i + 1} kosong.` };
    }
    let id = sanitizeId(c.id, 'kat', i);
    while (seenCatIds.has(id)) id = `${id}-${i}`;
    seenCatIds.add(id);
    categories.push({
      id,
      nama,
      catatan: sanitizePlainText(c.catatan, 120),
      urutan: Number.isFinite(Number(c.urutan)) ? Math.max(1, Math.round(Number(c.urutan))) : i + 1,
    });
  }

  // Validate menus
  const menus: ValidatedBackupData['menus'] = [];
  const seenMenuIds = new Set<string>();
  for (let i = 0; i < root.menus.length; i++) {
    const m = root.menus[i];
    if (!isPlainObject(m)) {
      return { ok: false, error: `Data menu ke-${i + 1} tidak valid.` };
    }
    const nama = sanitizePlainText(m.nama, 80);
    const harga = Math.round(Number(m.harga));
    if (!nama || !Number.isFinite(harga) || harga < 0 || harga > 10_000_000) {
      return { ok: false, error: `Data menu ke-${i + 1} (nama/harga) tidak valid.` };
    }
    let id = sanitizeId(m.id, 'menu', i);
    while (seenMenuIds.has(id)) id = `${id}-${i}`;
    seenMenuIds.add(id);

    const rawVarian = Array.isArray(m.varian) ? m.varian : [];
    const varian = rawVarian
      .map((v) => sanitizePlainText(v, 40))
      .filter(Boolean)
      .slice(0, 20);

    const ilustrasi = ALLOWED_ILLUSTRATIONS.includes(
      m.ilustrasi as (typeof ALLOWED_ILLUSTRATIONS)[number]
    )
      ? (m.ilustrasi as (typeof ALLOWED_ILLUSTRATIONS)[number])
      : undefined;

    menus.push({
      id,
      nama,
      deskripsi: sanitizeMultilineText(m.deskripsi, 300),
      harga,
      kategoriId: sanitizePlainText(m.kategoriId, 80) || 'tanpa-kategori',
      varian,
      badge: sanitizePlainText(m.badge, 30),
      foto: sanitizeImageSrc(m.foto),
      tersedia: typeof m.tersedia === 'boolean' ? m.tersedia : true,
      featured: typeof m.featured === 'boolean' ? m.featured : false,
      urutan: Number.isFinite(Number(m.urutan)) ? Math.max(1, Math.round(Number(m.urutan))) : i + 1,
      ilustrasi,
      warnaLatar: sanitizeHexColor(m.warnaLatar, '#E6EAFF'),
    });
  }

  // Validate aboutPhotos
  const aboutPhotos = defaults.aboutPhotos.map((def) => {
    const found = Array.isArray(root.aboutPhotos)
      ? root.aboutPhotos.find((p) => isPlainObject(p) && p.slot === def.slot)
      : undefined;
    const obj = isPlainObject(found) ? found : {};
    return {
      slot: def.slot,
      judul: sanitizePlainText(obj.judul, 60) || def.judul,
      posisiLabel: sanitizePlainText(obj.posisiLabel, 40) || def.posisiLabel,
      foto: obj.foto !== undefined ? sanitizeImageSrc(obj.foto) : def.foto,
      alt: sanitizePlainText(obj.alt, 140) || def.alt,
      fileName: obj.fileName ? sanitizePlainText(obj.fileName, 120) : undefined,
      fileSizeText: obj.fileSizeText ? sanitizePlainText(obj.fileSizeText, 40) : undefined,
      warnaPlaceholder: sanitizeHexColor(obj.warnaPlaceholder, def.warnaPlaceholder),
    };
  });

  // Validate instagramTiles
  const instagramTiles = defaults.instagramTiles.map((def) => {
    const found = Array.isArray(root.instagramTiles)
      ? root.instagramTiles.find((t) => isPlainObject(t) && t.id === def.id)
      : undefined;
    const obj = isPlainObject(found) ? found : {};
    const safeUrl = sanitizeSafeHttpUrl(obj.url, '');
    return {
      id: def.id,
      label: sanitizePlainText(obj.label, 40) || def.label,
      foto: obj.foto !== undefined ? sanitizeImageSrc(obj.foto) : def.foto,
      bg: sanitizeHexColor(obj.bg, def.bg),
      url: safeUrl || undefined,
      fileName: obj.fileName ? sanitizePlainText(obj.fileName, 120) : undefined,
      fileSizeText: obj.fileSizeText ? sanitizePlainText(obj.fileSizeText, 40) : undefined,
    };
  });

  // Validate notes
  const rawNotes = Array.isArray(root.notes) ? root.notes : [];
  const notes: ValidatedBackupData['notes'] = [];
  const seenNoteIds = new Set<string>();
  for (let i = 0; i < rawNotes.length; i++) {
    const n = rawNotes[i];
    if (!isPlainObject(n)) continue;
    const pesan = sanitizePlainText(n.pesan, MAX_NOTE_MESSAGE_LENGTH);
    if (!pesan) continue;
    let id = sanitizeId(n.id, 'note', i);
    while (seenNoteIds.has(id)) id = `${id}-${i}`;
    seenNoteIds.add(id);

    const parsedDate =
      typeof n.createdAt === 'string' && !Number.isNaN(new Date(n.createdAt).getTime())
        ? new Date(n.createdAt).toISOString()
        : new Date().toISOString();

    const rotRaw = Number(n.rotasi);
    const rotasi =
      Number.isFinite(rotRaw) && rotRaw >= -6 && rotRaw <= 6 ? rotRaw : 0;

    notes.push({
      id,
      nama: sanitizePlainText(n.nama, MAX_NOTE_NAME_LENGTH) || 'Anonim',
      pesan,
      warna: sanitizeNoteColor(n.warna),
      status: normalizeNoteStatus(n.status),
      createdAt: parsedDate,
      rotasi,
      reportCount:
        Number.isFinite(Number(n.reportCount)) && Number(n.reportCount) >= 0
          ? Math.round(Number(n.reportCount))
          : 0,
    });
  }

  return {
    ok: true,
    data: {
      version,
      settings: cleanSettings,
      categories,
      menus,
      aboutPhotos,
      instagramTiles,
      notes,
    },
  };
}
