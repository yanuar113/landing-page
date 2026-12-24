import type {
  AboutPhotoSlotKey,
  DayKey,
  LogoColorMode,
  NoteColor,
  NoteStatus,
} from '../shared/validation.ts';

export type {
  AboutPhotoSlotKey,
  DayKey,
  LogoColorMode,
  NoteColor,
  NoteStatus,
};

export interface OperatingHour {
  hari: DayKey;
  label: string;
  buka: boolean;
  jamBuka: string;
  jamTutup: string;
}

export interface Category {
  id: string;
  nama: string;
  catatan: string;
  urutan: number;
}

export type IllustrationKind =
  | 'iced-americano'
  | 'iced-latte'
  | 'iced-mocha'
  | 'iced-kopi-susu'
  | 'hot-chocolate'
  | 'iced-matcha'
  | 'plate-cireng'
  | 'plate-fries'
  | 'plate-banana';

export interface MenuItem {
  id: string;
  nama: string;
  deskripsi: string;
  harga: number;
  kategoriId: string;
  varian: string[];
  badge: string;
  foto: string; // URL, base64, or empty string
  tersedia: boolean;
  featured: boolean;
  urutan: number;
  ilustrasi?: IllustrationKind;
  warnaLatar?: string;
}

export interface AboutPhoto {
  slot: AboutPhotoSlotKey;
  judul: string;
  posisiLabel: string;
  foto: string; // base64, URL, or empty
  alt: string;
  fileName?: string;
  fileSizeText?: string;
  warnaPlaceholder: string;
}

export interface VisitorNote {
  id: string;
  nama: string;
  pesan: string;
  warna: NoteColor;
  status: NoteStatus;
  createdAt: string; // ISO string
  rotasi: number;
  reportCount?: number;
}

export interface ShopSettings {
  namaKedai: string;
  tagline: string;
  julukanLokasi: string;
  alamat: string;
  instagram: string;
  instagramUrl: string;
  mapsEmbedUrl: string;
  mapsDirectUrl: string;
  heroLabel: string;
  heroHeadlinePrefix: string;
  heroHeadlineItalic: string;
  heroHeadlineSuffix: string;
  heroSubjudul: string;
  heroTombolUtama: string;
  heroTombolSekunder: string;
  sekilasJudulPrefix: string;
  sekilasJudulItalic: string;
  sekilasJudulSuffix: string;
  sekilasDeskripsi: string;
  tentangHeadlinePrefix: string;
  tentangHeadlineItalic: string;
  tentangJudulCeritaPrefix: string;
  tentangJudulCeritaItalic: string;
  tentangJudulCeritaSuffix: string;
  tentangParagraf1: string;
  tentangParagraf2: string;
  jamOperasional: OperatingHour[];
  logoCustom: string; // sanitized SVG or raster data URL; empty means default Kopung PNG
  logoType: 'default' | 'svg' | 'image';
  logoColorMode: LogoColorMode;
  useLogoAsFavicon: boolean;
  commentAutoApprove: boolean;
  notesBoardOpen: boolean;
}

export interface InstagramTile {
  id: string;
  label: string;
  foto: string; // URL, base64, or empty string
  bg: string;
  url?: string;
  fileName?: string;
  fileSizeText?: string;
}

export interface KopungDatabase {
  settings: ShopSettings;
  categories: Category[];
  menus: MenuItem[];
  aboutPhotos: AboutPhoto[];
  instagramTiles: InstagramTile[];
  notes: VisitorNote[];
  mediaVersion?: number;
}

export interface SecurityStatusSummary {
  turnstileEnabled: boolean;
  envPasswordOverride: boolean;
  storageMode: 'atomic-file';
  activeSessions: number;
  commentAutoApprove: boolean;
  notesBoardOpen: boolean;
}

export interface PublicBootstrapResponse {
  settings: ShopSettings;
  categories: Category[];
  menus: MenuItem[];
  aboutPhotos: AboutPhoto[];
  instagramTiles: InstagramTile[];
  notes: VisitorNote[];
  turnstileSiteKey: string | null;
}

export interface AdminBootstrapResponse {
  settings: ShopSettings;
  categories: Category[];
  menus: MenuItem[];
  aboutPhotos: AboutPhoto[];
  instagramTiles: InstagramTile[];
  notes: VisitorNote[];
  security: SecurityStatusSummary;
}

export interface AuthStatusResponse {
  setupRequired: boolean;
  envOverride: boolean;
  authenticated: boolean;
  expiresAt?: number;
}

export type ToastType = 'success' | 'error' | 'info' | 'deleted';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
