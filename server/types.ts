import type {
  AboutPhoto,
  Category,
  InstagramTile,
  MenuItem,
  ShopSettings,
  VisitorNote,
} from '../src/types/kopung.ts';

export interface ServerAuthState {
  adminPasswordHash: string | null;
  claimedAt: string | null;
  updatedAt: string | null;
}

export interface ServerIdempotencyRecord {
  key: string;
  noteId: string;
  createdAt: number;
}

export interface ServerCommentHashRecord {
  hash: string;
  createdAt: number;
}

export interface ServerReportRecord {
  key: string; // sha256(ipHash + ':' + noteId)
  createdAt: number;
}

export interface ServerDatabaseEnvelope {
  schemaVersion: number;
  settings: ShopSettings;
  categories: Category[];
  menus: MenuItem[];
  aboutPhotos: AboutPhoto[];
  instagramTiles: InstagramTile[];
  notes: VisitorNote[];
  auth: ServerAuthState;
  idempotencyRecords: ServerIdempotencyRecord[];
  commentHashes: ServerCommentHashRecord[];
  reportRecords: ServerReportRecord[];
}

export interface SessionRecord {
  tokenHash: string;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
  ipHash: string;
}

export type SecurityEventType =
  | 'auth.setup_claimed'
  | 'auth.setup_rejected'
  | 'auth.login_success'
  | 'auth.login_failed'
  | 'auth.login_throttled'
  | 'auth.credential_stuffing_detected'
  | 'auth.logout'
  | 'auth.password_changed'
  | 'auth.unauthorized_access'
  | 'comment.created'
  | 'comment.duplicate_blocked'
  | 'comment.spam_blocked'
  | 'comment.rate_limited'
  | 'comment.turnstile_failed'
  | 'comment.reported'
  | 'comment.board_closed'
  | 'validation.rejected'
  | 'backup.exported'
  | 'backup.imported'
  | 'backup.import_rejected'
  | 'admin.reset';
