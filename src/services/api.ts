import type {
  AboutPhoto,
  AboutPhotoSlotKey,
  AdminBootstrapResponse,
  AuthStatusResponse,
  Category,
  InstagramTile,
  MenuItem,
  NoteColor,
  NoteStatus,
  PublicBootstrapResponse,
  ShopSettings,
  VisitorNote,
} from '../types/kopung';

// Held strictly in JS memory — never stored in localStorage or sessionStorage.
let memoryToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

export class ApiError extends Error {
  readonly status: number;
  readonly retryAfterSec?: number;
  readonly setupRequired?: boolean;

  constructor(
    message: string,
    status: number,
    options?: { retryAfterSec?: number; setupRequired?: boolean }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfterSec = options?.retryAfterSec;
    this.setupRequired = options?.setupRequired;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit & { skipUnauthorizedCallback?: boolean } = {}
): Promise<T> {
  const { skipUnauthorizedCallback, headers: extraHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
    ...(memoryToken ? { Authorization: `Bearer ${memoryToken}` } : {}),
    ...(extraHeaders as Record<string, string> | undefined),
  };

  let res: Response;
  try {
    res = await fetch(url, { ...rest, headers });
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.',
      0
    );
  }

  let body: Record<string, unknown> = {};
  try {
    const text = await res.text();
    body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    body = {};
  }

  if (!res.ok) {
    if (res.status === 401 && !skipUnauthorizedCallback) {
      memoryToken = null;
      onUnauthorizedHandler?.();
    }
    const retryAfter =
      typeof body.retryAfterSec === 'number'
        ? body.retryAfterSec
        : Number(res.headers.get('Retry-After')) || undefined;
    throw new ApiError(
      typeof body.error === 'string'
        ? body.error
        : 'Permintaan gagal diproses oleh server.',
      res.status,
      {
        retryAfterSec: retryAfter,
        setupRequired: Boolean(body.setupRequired),
      }
    );
  }

  return body as T;
}

export const kopungApi = {
  // Public
  fetchPublicBootstrap: () =>
    requestJson<PublicBootstrapResponse>('/api/public/bootstrap'),

  submitComment: (payload: {
    nama: string;
    pesan: string;
    warna: NoteColor;
    website?: string; // honeypot
    clientRequestId?: string;
    turnstileToken?: string | null;
  }) =>
    requestJson<{
      note: VisitorNote;
      publishedImmediately: boolean;
      deduplicated: boolean;
    }>('/api/comments', {
      method: 'POST',
      headers: payload.clientRequestId
        ? { 'Idempotency-Key': payload.clientRequestId }
        : undefined,
      body: JSON.stringify(payload),
    }),

  reportComment: (id: string) =>
    requestJson<{ ok: boolean; alreadyReported: boolean }>(
      `/api/comments/${encodeURIComponent(id)}/report`,
      { method: 'POST', body: JSON.stringify({}) }
    ),

  // Auth
  fetchAuthStatus: () =>
    requestJson<AuthStatusResponse>('/api/auth/status', {
      skipUnauthorizedCallback: true,
    }),

  setupAdmin: async (password: string) => {
    const res = await requestJson<{ token: string; expiresAt: number }>(
      '/api/auth/setup',
      {
        method: 'POST',
        body: JSON.stringify({ password }),
        skipUnauthorizedCallback: true,
      }
    );
    setAuthToken(res.token);
    return res;
  },

  loginAdmin: async (password: string) => {
    const res = await requestJson<{ token: string; expiresAt: number }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ password }),
        skipUnauthorizedCallback: true,
      }
    );
    setAuthToken(res.token);
    return res;
  },

  logoutAdmin: async () => {
    try {
      await requestJson<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
        skipUnauthorizedCallback: true,
      });
    } finally {
      setAuthToken(null);
    }
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await requestJson<{
      ok: boolean;
      token: string;
      expiresAt: number;
    }>('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setAuthToken(res.token);
    return res;
  },

  // Admin
  fetchAdminBootstrap: () =>
    requestJson<AdminBootstrapResponse>('/api/admin/bootstrap'),

  createMenu: (payload: Omit<MenuItem, 'id' | 'urutan'>) =>
    requestJson<{ item: MenuItem }>('/api/admin/menus', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMenu: (id: string, updates: Partial<MenuItem>) =>
    requestJson<{ item: MenuItem }>(
      `/api/admin/menus/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(updates) }
    ),

  deleteMenu: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/menus/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  createCategory: (nama: string, catatan: string) =>
    requestJson<{ category: Category }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ nama, catatan }),
    }),

  updateCategory: (id: string, updates: Partial<Category>) =>
    requestJson<{ category: Category }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(updates) }
    ),

  reorderCategories: (orderedIds: string[]) =>
    requestJson<{ categories: Category[] }>('/api/admin/categories/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    }),

  deleteCategory: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  updateSettings: (updates: Partial<ShopSettings>) =>
    requestJson<{ settings: ShopSettings; warnings: string[] }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(updates) }
    ),

  updateAboutPhoto: (slot: AboutPhotoSlotKey, updates: Partial<AboutPhoto>) =>
    requestJson<{ photo: AboutPhoto }>(
      `/api/admin/about-photos/${encodeURIComponent(slot)}`,
      { method: 'PUT', body: JSON.stringify(updates) }
    ),

  updateInstagramTile: (id: string, updates: Partial<InstagramTile>) =>
    requestJson<{ tile: InstagramTile }>(
      `/api/admin/instagram-tiles/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(updates) }
    ),

  updateNoteStatus: (id: string, status: NoteStatus) =>
    requestJson<{ note: VisitorNote }>(
      `/api/admin/notes/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    ),

  bulkModerateNotes: (ids: string[], action: NoteStatus | 'delete') =>
    requestJson<{ ok: boolean; count: number }>('/api/admin/notes/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, action }),
    }),

  deleteNote: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/notes/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  exportBackup: () =>
    requestJson<Record<string, unknown>>('/api/admin/backup'),

  importBackup: (raw: unknown) =>
    requestJson<{ ok: boolean; sourceVersion: number }>(
      '/api/admin/backup/import',
      { method: 'POST', body: JSON.stringify(raw) }
    ),

  resetAllData: () =>
    requestJson<{ ok: boolean }>('/api/admin/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
