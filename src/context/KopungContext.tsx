import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  ApiError,
  getAuthToken,
  kopungApi,
  setAuthToken,
  setOnUnauthorized,
} from '../services/api';
import {
  detectLegacyLocalData,
  LegacyLocalSummary,
  readLegacyLocalDataForImport,
} from '../store/kopungStore';
import {
  AboutPhoto,
  AboutPhotoSlotKey,
  AuthStatusResponse,
  Category,
  InstagramTile,
  KopungDatabase,
  MenuItem,
  NoteColor,
  NoteStatus,
  SecurityStatusSummary,
  ShopSettings,
  ToastMessage,
  ToastType,
  VisitorNote,
} from '../types/kopung';
import { svgToSafeDataUrl } from '../shared/validation';

export interface MutationResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
  warnings?: string[];
  retryAfterSec?: number;
}

interface KopungContextValue {
  db: KopungDatabase;
  loading: boolean;
  loadError: string | null;
  refreshPublicData: () => Promise<void>;
  toasts: ToastMessage[];
  showToast: (
    message: string,
    type?: ToastType,
    options?: { actionLabel?: string; onAction?: () => void }
  ) => void;
  dismissToast: (id: string) => void;

  // Derived sorted / filtered helpers
  sortedCategories: Category[];
  sortedMenus: MenuItem[];
  visiblePublicNotes: VisitorNote[];
  newNotesCount: number;
  getCategoryName: (kategoriId: string) => string;

  // Security & Turnstile state
  turnstileSiteKey: string | null;
  securityStatus: SecurityStatusSummary | null;
  authStatus: AuthStatusResponse | null;
  refreshAuthStatus: () => Promise<AuthStatusResponse | null>;

  // CRUD actions (server-backed)
  addMenu: (payload: Omit<MenuItem, 'id' | 'urutan'>) => Promise<MutationResult<MenuItem>>;
  editMenu: (id: string, updates: Partial<MenuItem>) => Promise<MutationResult<MenuItem>>;
  removeMenu: (id: string) => Promise<MutationResult>;

  addCategory: (nama: string, catatan: string) => Promise<MutationResult<Category>>;
  editCategory: (id: string, updates: Partial<Category>) => Promise<MutationResult<Category>>;
  reorderCategoryList: (orderedIds: string[]) => Promise<MutationResult>;
  removeCategory: (id: string) => Promise<MutationResult>;

  editSettings: (updates: Partial<ShopSettings>) => Promise<MutationResult<ShopSettings>>;
  editAboutPhoto: (
    slot: AboutPhotoSlotKey,
    updates: Partial<AboutPhoto>
  ) => Promise<MutationResult<AboutPhoto>>;
  editInstagramTile: (
    id: string,
    updates: Partial<InstagramTile>
  ) => Promise<MutationResult<InstagramTile>>;

  submitVisitorNote: (payload: {
    nama: string;
    pesan: string;
    warna: NoteColor;
    website?: string;
    clientRequestId?: string;
    turnstileToken?: string | null;
  }) => Promise<{
    ok: boolean;
    error?: string;
    note?: VisitorNote;
    publishedImmediately?: boolean;
    deduplicated?: boolean;
    retryAfterSec?: number;
  }>;
  reportVisitorNote: (
    id: string
  ) => Promise<{ ok: boolean; alreadyReported?: boolean; error?: string }>;
  setNoteStatus: (id: string, status: NoteStatus) => Promise<MutationResult<VisitorNote>>;
  bulkModerateNotes: (
    ids: string[],
    action: NoteStatus | 'delete'
  ) => Promise<MutationResult<number>>;
  removeNote: (id: string) => Promise<MutationResult>;

  exportBackup: () => Promise<MutationResult<Record<string, unknown>>>;
  importBackup: (raw: unknown) => Promise<MutationResult<{ sourceVersion: number }>>;
  resetAllData: () => Promise<MutationResult>;

  // Legacy read-only browser data detection (never auto-migrated or deleted)
  legacyBackupSummary: LegacyLocalSummary | null;
  importLegacyLocalData: () => Promise<MutationResult<{ sourceVersion: number }>>;

  // Admin auth (server-verified in-memory Bearer token)
  isAuthenticated: boolean;
  setupAdmin: (password: string) => Promise<MutationResult>;
  loginAdmin: (password: string) => Promise<MutationResult>;
  logoutAdmin: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<MutationResult>;
}

const KopungContext = createContext<KopungContextValue | null>(null);

const DEFAULT_FAVICON_URL = '/assets/aistudio/image_d0c83101.png';
const SYNC_CHANNEL_NAME = 'kopung-data-sync';
const FOCUS_REFRESH_THROTTLE_MS = 4000;

function toErrorMessage(err: unknown, fallback = 'Terjadi kesalahan pada server.'): {
  error: string;
  retryAfterSec?: number;
} {
  if (err instanceof ApiError) {
    return { error: err.message, retryAfterSec: err.retryAfterSec };
  }
  if (err instanceof Error && err.message) {
    return { error: err.message };
  }
  return { error: fallback };
}

export const KopungProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [db, setDb] = useState<KopungDatabase>(() => ({
    ...INITIAL_SEED_DATA,
    notes: [],
  }));
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(getAuthToken()));
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatusSummary | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [legacyBackupSummary, setLegacyBackupSummary] = useState<LegacyLocalSummary | null>(
    () => detectLegacyLocalData()
  );

  const lastRefreshAtRef = useRef<number>(0);
  const refreshInFlightRef = useRef<boolean>(false);
  const syncChannelRef = useRef<BroadcastChannel | null>(null);

  const broadcastDataUpdate = useCallback(() => {
    try {
      syncChannelRef.current?.postMessage({ type: 'data-updated', at: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors in restricted browsers
    }
  }, []);

  const refreshPublicData = useCallback(async () => {
    if (refreshInFlightRef.current) return;
    refreshInFlightRef.current = true;
    try {
      setLoadError(null);
      const data = await kopungApi.fetchPublicBootstrap();
      setDb({
        settings: data.settings,
        categories: data.categories,
        menus: data.menus,
        aboutPhotos: data.aboutPhotos,
        instagramTiles: data.instagramTiles,
        notes: data.notes,
      });
      setTurnstileSiteKey(data.turnstileSiteKey || null);
      lastRefreshAtRef.current = Date.now();
    } catch (err) {
      const { error } = toErrorMessage(err, 'Gagal memuat data kedai dari server.');
      setLoadError(error);
    } finally {
      refreshInFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const data = await kopungApi.fetchAdminBootstrap();
      setDb({
        settings: data.settings,
        categories: data.categories,
        menus: data.menus,
        aboutPhotos: data.aboutPhotos,
        instagramTiles: data.instagramTiles,
        notes: data.notes,
      });
      setSecurityStatus(data.security);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setIsAuthenticated(false);
        setSecurityStatus(null);
      }
    }
  }, []);

  const refreshAuthStatus = useCallback(async (): Promise<AuthStatusResponse | null> => {
    try {
      const status = await kopungApi.fetchAuthStatus();
      setAuthStatus(status);
      if (!status.authenticated && getAuthToken()) {
        setAuthToken(null);
        setIsAuthenticated(false);
        setSecurityStatus(null);
      }
      return status;
    } catch {
      return null;
    }
  }, []);

  // Register global 401 handler so expired/revoked tokens cleanly clear session state
  useEffect(() => {
    setOnUnauthorized(() => {
      setAuthToken(null);
      setIsAuthenticated(false);
      setSecurityStatus(null);
      setAuthStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
    });
    return () => setOnUnauthorized(null);
  }, []);

  // Initial public data load + auth status check + live sync across tabs/focus
  useEffect(() => {
    void refreshPublicData();
    void refreshAuthStatus();
    setLegacyBackupSummary(detectLegacyLocalData());

    const maybeRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastRefreshAtRef.current < FOCUS_REFRESH_THROTTLE_MS) return;
      void refreshPublicData();
    };

    window.addEventListener('focus', maybeRefresh);
    document.addEventListener('visibilitychange', maybeRefresh);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        syncChannelRef.current = channel;
        channel.onmessage = (event) => {
          if (event.data?.type === 'data-updated') {
            void refreshPublicData();
          }
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener('focus', maybeRefresh);
      document.removeEventListener('visibilitychange', maybeRefresh);
      if (channel) {
        channel.close();
        if (syncChannelRef.current === channel) {
          syncChannelRef.current = null;
        }
      }
    };
  }, [refreshPublicData, refreshAuthStatus]);

  // Sync browser tab favicon with current logo settings (safely sanitized SVG data URL)
  useEffect(() => {
    const { useLogoAsFavicon, logoType, logoCustom } = db.settings;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }

    if (!useLogoAsFavicon) {
      link.type = 'image/png';
      link.href = DEFAULT_FAVICON_URL;
      return;
    }

    if (logoType === 'image' && logoCustom) {
      link.type = 'image/png';
      link.href = logoCustom;
    } else if (logoType === 'svg' && logoCustom) {
      const safeSvgUrl = svgToSafeDataUrl(logoCustom);
      if (safeSvgUrl) {
        link.type = 'image/svg+xml';
        link.href = safeSvgUrl;
      } else {
        link.type = 'image/png';
        link.href = DEFAULT_FAVICON_URL;
      }
    } else {
      link.type = 'image/png';
      link.href = DEFAULT_FAVICON_URL;
    }
  }, [db.settings.useLogoAsFavicon, db.settings.logoType, db.settings.logoCustom]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      type: ToastType = 'success',
      options?: { actionLabel?: string; onAction?: () => void }
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message, ...options }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const sortedCategories = useMemo(
    () => [...db.categories].sort((a, b) => a.urutan - b.urutan),
    [db.categories]
  );

  const sortedMenus = useMemo(
    () => [...db.menus].sort((a, b) => a.urutan - b.urutan),
    [db.menus]
  );

  const visiblePublicNotes = useMemo(
    () => db.notes.filter((n) => n.status === 'approved' || n.status === 'reported'),
    [db.notes]
  );

  const newNotesCount = useMemo(
    () => db.notes.filter((n) => n.status === 'pending' || n.status === 'reported').length,
    [db.notes]
  );

  const getCategoryName = useCallback(
    (kategoriId: string) => {
      if (kategoriId === 'tanpa-kategori') return 'Tanpa kategori';
      const found = db.categories.find((c) => c.id === kategoriId);
      return found ? found.nama : 'Tanpa kategori';
    },
    [db.categories]
  );

  // Admin Menu CRUD
  const addMenu = useCallback(
    async (payload: Omit<MenuItem, 'id' | 'urutan'>): Promise<MutationResult<MenuItem>> => {
      try {
        const res = await kopungApi.createMenu(payload);
        setDb((prev) => ({ ...prev, menus: [...prev.menus, res.item] }));
        broadcastDataUpdate();
        return { ok: true, data: res.item };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [broadcastDataUpdate]
  );

  const editMenu = useCallback(
    async (id: string, updates: Partial<MenuItem>): Promise<MutationResult<MenuItem>> => {
      try {
        const res = await kopungApi.updateMenu(id, updates);
        setDb((prev) => ({
          ...prev,
          menus: prev.menus.map((m) => (m.id === id ? res.item : m)),
        }));
        broadcastDataUpdate();
        return { ok: true, data: res.item };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [broadcastDataUpdate]
  );

  const removeMenu = useCallback(async (id: string): Promise<MutationResult> => {
    try {
      await kopungApi.deleteMenu(id);
      setDb((prev) => ({ ...prev, menus: prev.menus.filter((m) => m.id !== id) }));
      broadcastDataUpdate();
      return { ok: true };
    } catch (err) {
      return { ok: false, ...toErrorMessage(err) };
    }
  }, [broadcastDataUpdate]);

  // Admin Category CRUD
  const addCategory = useCallback(
    async (nama: string, catatan: string): Promise<MutationResult<Category>> => {
      try {
        const res = await kopungApi.createCategory(nama, catatan);
        setDb((prev) => ({ ...prev, categories: [...prev.categories, res.category] }));
        return { ok: true, data: res.category };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  const editCategory = useCallback(
    async (id: string, updates: Partial<Category>): Promise<MutationResult<Category>> => {
      try {
        const res = await kopungApi.updateCategory(id, updates);
        setDb((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? res.category : c)),
        }));
        return { ok: true, data: res.category };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  const reorderCategoryList = useCallback(
    async (orderedIds: string[]): Promise<MutationResult> => {
      try {
        const res = await kopungApi.reorderCategories(orderedIds);
        setDb((prev) => ({ ...prev, categories: res.categories }));
        return { ok: true };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  const removeCategory = useCallback(async (id: string): Promise<MutationResult> => {
    try {
      await kopungApi.deleteCategory(id);
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
        menus: prev.menus.map((m) =>
          m.kategoriId === id ? { ...m, kategoriId: 'tanpa-kategori' } : m
        ),
      }));
      return { ok: true };
    } catch (err) {
      return { ok: false, ...toErrorMessage(err) };
    }
  }, []);

  // Settings, About Photos, Instagram Tiles
  const editSettings = useCallback(
    async (updates: Partial<ShopSettings>): Promise<MutationResult<ShopSettings>> => {
      try {
        const res = await kopungApi.updateSettings(updates);
        setDb((prev) => ({ ...prev, settings: res.settings }));
        if (
          typeof updates.commentAutoApprove === 'boolean' ||
          typeof updates.notesBoardOpen === 'boolean'
        ) {
          setSecurityStatus((prev) =>
            prev
              ? {
                  ...prev,
                  commentAutoApprove: res.settings.commentAutoApprove,
                  notesBoardOpen: res.settings.notesBoardOpen,
                }
              : prev
          );
        }
        broadcastDataUpdate();
        return { ok: true, data: res.settings, warnings: res.warnings };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [broadcastDataUpdate]
  );

  const editAboutPhoto = useCallback(
    async (
      slot: AboutPhotoSlotKey,
      updates: Partial<AboutPhoto>
    ): Promise<MutationResult<AboutPhoto>> => {
      try {
        const res = await kopungApi.updateAboutPhoto(slot, updates);
        setDb((prev) => ({
          ...prev,
          aboutPhotos: prev.aboutPhotos.map((p) => (p.slot === slot ? res.photo : p)),
        }));
        return { ok: true, data: res.photo };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  const editInstagramTile = useCallback(
    async (
      id: string,
      updates: Partial<InstagramTile>
    ): Promise<MutationResult<InstagramTile>> => {
      try {
        const res = await kopungApi.updateInstagramTile(id, updates);
        setDb((prev) => ({
          ...prev,
          instagramTiles: prev.instagramTiles.map((t) => (t.id === id ? res.tile : t)),
        }));
        return { ok: true, data: res.tile };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  // Visitor Notes
  const submitVisitorNote = useCallback(
    async (payload: {
      nama: string;
      pesan: string;
      warna: NoteColor;
      website?: string;
      clientRequestId?: string;
      turnstileToken?: string | null;
    }) => {
      try {
        const res = await kopungApi.submitComment(payload);
        if (res.publishedImmediately || isAuthenticated) {
          setDb((prev) => {
            if (prev.notes.some((n) => n.id === res.note.id)) return prev;
            return { ...prev, notes: [res.note, ...prev.notes] };
          });
        }
        return {
          ok: true,
          note: res.note,
          publishedImmediately: res.publishedImmediately,
          deduplicated: res.deduplicated,
        };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [isAuthenticated]
  );

  const reportVisitorNote = useCallback(async (id: string) => {
    try {
      const res = await kopungApi.reportComment(id);
      return { ok: true, alreadyReported: res.alreadyReported };
    } catch (err) {
      return { ok: false, ...toErrorMessage(err) };
    }
  }, []);

  const setNoteStatus = useCallback(
    async (id: string, status: NoteStatus): Promise<MutationResult<VisitorNote>> => {
      try {
        const res = await kopungApi.updateNoteStatus(id, status);
        setDb((prev) => ({
          ...prev,
          notes: prev.notes.map((n) => (n.id === id ? res.note : n)),
        }));
        return { ok: true, data: res.note };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  const bulkModerateNotes = useCallback(
    async (ids: string[], action: NoteStatus | 'delete'): Promise<MutationResult<number>> => {
      try {
        const res = await kopungApi.bulkModerateNotes(ids, action);
        await refreshAdminData();
        return { ok: true, data: res.count };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [refreshAdminData]
  );

  const removeNote = useCallback(async (id: string): Promise<MutationResult> => {
    try {
      await kopungApi.deleteNote(id);
      setDb((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
      return { ok: true };
    } catch (err) {
      return { ok: false, ...toErrorMessage(err) };
    }
  }, []);

  // Backup / Import / Reset
  const exportBackup = useCallback(async (): Promise<MutationResult<Record<string, unknown>>> => {
    try {
      const data = await kopungApi.exportBackup();
      return { ok: true, data };
    } catch (err) {
      return { ok: false, ...toErrorMessage(err) };
    }
  }, []);

  const importBackup = useCallback(
    async (raw: unknown): Promise<MutationResult<{ sourceVersion: number }>> => {
      try {
        const res = await kopungApi.importBackup(raw);
        await refreshAdminData();
        broadcastDataUpdate();
        return { ok: true, data: { sourceVersion: res.sourceVersion } };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [refreshAdminData, broadcastDataUpdate]
  );

  const importLegacyLocalData = useCallback(async (): Promise<
    MutationResult<{ sourceVersion: number }>
  > => {
    const legacy = readLegacyLocalDataForImport();
    if (!legacy) {
      return { ok: false, error: 'Data lama di browser tidak ditemukan atau tidak valid.' };
    }
    return importBackup(legacy);
  }, [importBackup]);

  const resetAllData = useCallback(async (): Promise<MutationResult> => {
    try {
      await kopungApi.resetAllData();
      await refreshAdminData();
      broadcastDataUpdate();
      return { ok: true };
    } catch (err) {
      return { ok: false, ...toErrorMessage(err) };
    }
  }, [refreshAdminData, broadcastDataUpdate]);

  // Auth
  const setupAdmin = useCallback(
    async (password: string): Promise<MutationResult> => {
      try {
        const res = await kopungApi.setupAdmin(password);
        setIsAuthenticated(true);
        setAuthStatus((prev) => ({
          setupRequired: false,
          envOverride: prev?.envOverride ?? false,
          authenticated: true,
          expiresAt: res.expiresAt,
        }));
        await refreshAdminData();
        return { ok: true };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [refreshAdminData]
  );

  const loginAdmin = useCallback(
    async (password: string): Promise<MutationResult> => {
      try {
        const res = await kopungApi.loginAdmin(password);
        setIsAuthenticated(true);
        setAuthStatus((prev) => ({
          setupRequired: false,
          envOverride: prev?.envOverride ?? false,
          authenticated: true,
          expiresAt: res.expiresAt,
        }));
        await refreshAdminData();
        return { ok: true };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    [refreshAdminData]
  );

  const logoutAdmin = useCallback(async () => {
    await kopungApi.logoutAdmin();
    setIsAuthenticated(false);
    setSecurityStatus(null);
    setAuthStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
    await refreshPublicData();
  }, [refreshPublicData]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<MutationResult> => {
      try {
        const res = await kopungApi.changePassword(currentPassword, newPassword);
        setAuthStatus((prev) => (prev ? { ...prev, expiresAt: res.expiresAt } : prev));
        return { ok: true };
      } catch (err) {
        return { ok: false, ...toErrorMessage(err) };
      }
    },
    []
  );

  const value = useMemo<KopungContextValue>(
    () => ({
      db,
      loading,
      loadError,
      refreshPublicData,
      toasts,
      showToast,
      dismissToast,
      sortedCategories,
      sortedMenus,
      visiblePublicNotes,
      newNotesCount,
      getCategoryName,
      turnstileSiteKey,
      securityStatus,
      authStatus,
      refreshAuthStatus,
      addMenu,
      editMenu,
      removeMenu,
      addCategory,
      editCategory,
      reorderCategoryList,
      removeCategory,
      editSettings,
      editAboutPhoto,
      editInstagramTile,
      submitVisitorNote,
      reportVisitorNote,
      setNoteStatus,
      bulkModerateNotes,
      removeNote,
      exportBackup,
      importBackup,
      resetAllData,
      legacyBackupSummary,
      importLegacyLocalData,
      isAuthenticated,
      setupAdmin,
      loginAdmin,
      logoutAdmin,
      changePassword,
    }),
    [
      db,
      loading,
      loadError,
      refreshPublicData,
      toasts,
      showToast,
      dismissToast,
      sortedCategories,
      sortedMenus,
      visiblePublicNotes,
      newNotesCount,
      getCategoryName,
      turnstileSiteKey,
      securityStatus,
      authStatus,
      refreshAuthStatus,
      addMenu,
      editMenu,
      removeMenu,
      addCategory,
      editCategory,
      reorderCategoryList,
      removeCategory,
      editSettings,
      editAboutPhoto,
      editInstagramTile,
      submitVisitorNote,
      reportVisitorNote,
      setNoteStatus,
      bulkModerateNotes,
      removeNote,
      exportBackup,
      importBackup,
      resetAllData,
      legacyBackupSummary,
      importLegacyLocalData,
      isAuthenticated,
      setupAdmin,
      loginAdmin,
      logoutAdmin,
      changePassword,
    ]
  );

  return <KopungContext.Provider value={value}>{children}</KopungContext.Provider>;
};

export function useKopung(): KopungContextValue {
  const ctx = useContext(KopungContext);
  if (!ctx) {
    throw new Error('useKopung harus digunakan di dalam KopungProvider');
  }
  return ctx;
}
