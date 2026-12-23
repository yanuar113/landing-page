import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  clearAdminSession,
  createCategory,
  createMenuItem,
  createVisitorNote,
  deleteCategory,
  deleteMenuItem,
  deleteNote,
  getRemainingNoteCooldownMs,
  isAdminAuthenticated,
  loadDatabase,
  reorderCategories,
  resetDatabase,
  saveDatabase,
  setAdminSession,
  updateAboutPhoto,
  updateCategory,
  updateMenuItem,
  updateNoteStatus,
  updateSettings,
} from '../store/kopungStore';
import {
  AboutPhoto,
  AboutPhotoSlotKey,
  Category,
  KopungDatabase,
  MenuItem,
  NoteColor,
  NoteStatus,
  ShopSettings,
  ToastMessage,
  ToastType,
  VisitorNote,
} from '../types/kopung';

interface KopungContextValue {
  db: KopungDatabase;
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

  // CRUD actions
  addMenu: (payload: Omit<MenuItem, 'id' | 'urutan'>) => MenuItem;
  editMenu: (id: string, updates: Partial<MenuItem>) => void;
  removeMenu: (id: string) => void;

  addCategory: (nama: string, catatan: string) => Category;
  editCategory: (id: string, updates: Partial<Category>) => void;
  reorderCategoryList: (orderedIds: string[]) => void;
  removeCategory: (id: string) => void;

  editSettings: (updates: Partial<ShopSettings>) => void;
  editAboutPhoto: (slot: AboutPhotoSlotKey, updates: Partial<AboutPhoto>) => void;

  submitVisitorNote: (payload: {
    nama: string;
    pesan: string;
    warna: NoteColor;
  }) => { ok: boolean; error?: string; note?: VisitorNote };
  setNoteStatus: (id: string, status: NoteStatus) => void;
  removeNote: (id: string) => void;

  importDatabaseJson: (raw: KopungDatabase) => void;
  resetAllData: () => void;

  // Admin auth
  isAuthenticated: boolean;
  loginAdmin: (password: string, remember: boolean) => boolean;
  logoutAdmin: () => void;
}

const KopungContext = createContext<KopungContextValue | null>(null);

function buildDefaultFaviconHref(color = '#EDE3CF'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#2B3FC0"/><g transform="translate(12,6) scale(0.32)" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="square"><path d="M12 162V70L62 16L98 52M44 56L66 34L90 56"/><g fill="${color}" stroke="none" font-family="sans-serif" font-weight="700" font-size="22" text-anchor="middle"><text x="42" y="93">K</text><text x="76" y="93">O</text><text x="42" y="123">P</text><text x="76" y="123">U</text><text x="42" y="153">N</text><text x="76" y="153">G</text></g></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const KopungProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [db, setDb] = useState<KopungDatabase>(() => loadDatabase());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    isAdminAuthenticated()
  );

  // Sync across browser tabs if localStorage changes
  useEffect(() => {
    const onStorage = () => {
      setDb(loadDatabase());
      setIsAuthenticated(isAdminAuthenticated());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Sync browser tab favicon with current logo settings
  useEffect(() => {
    const { useLogoAsFavicon, logoType, logoCustom, logoColorMode } = db.settings;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }

    if (!useLogoAsFavicon) {
      link.href = buildDefaultFaviconHref('#EDE3CF');
      return;
    }

    if (logoType === 'image' && logoCustom) {
      link.href = logoCustom;
    } else if (logoType === 'svg' && logoCustom) {
      link.href = `data:image/svg+xml,${encodeURIComponent(logoCustom)}`;
    } else {
      const stroke = logoColorMode === 'putih' ? '#FFFFFF' : '#EDE3CF';
      link.href = buildDefaultFaviconHref(stroke);
    }
  }, [
    db.settings.useLogoAsFavicon,
    db.settings.logoType,
    db.settings.logoCustom,
    db.settings.logoColorMode,
  ]);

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
      }, 3800);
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
    () => db.notes.filter((n) => n.status !== 'disembunyikan'),
    [db.notes]
  );

  const newNotesCount = useMemo(
    () => db.notes.filter((n) => n.status === 'baru').length,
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

  const addMenu = useCallback((payload: Omit<MenuItem, 'id' | 'urutan'>) => {
    let created!: MenuItem;
    setDb((prev) => {
      const res = createMenuItem(prev, payload);
      created = res.item;
      return res.db;
    });
    return created;
  }, []);

  const editMenu = useCallback((id: string, updates: Partial<MenuItem>) => {
    setDb((prev) => updateMenuItem(prev, id, updates));
  }, []);

  const removeMenu = useCallback((id: string) => {
    setDb((prev) => deleteMenuItem(prev, id));
  }, []);

  const addCategory = useCallback((nama: string, catatan: string) => {
    let created!: Category;
    setDb((prev) => {
      const res = createCategory(prev, nama, catatan);
      created = res.category;
      return res.db;
    });
    return created;
  }, []);

  const editCategory = useCallback((id: string, updates: Partial<Category>) => {
    setDb((prev) => updateCategory(prev, id, updates));
  }, []);

  const reorderCategoryList = useCallback((orderedIds: string[]) => {
    setDb((prev) => reorderCategories(prev, orderedIds));
  }, []);

  const removeCategory = useCallback((id: string) => {
    setDb((prev) => deleteCategory(prev, id));
  }, []);

  const editSettings = useCallback((updates: Partial<ShopSettings>) => {
    setDb((prev) => updateSettings(prev, updates));
  }, []);

  const editAboutPhoto = useCallback(
    (slot: AboutPhotoSlotKey, updates: Partial<AboutPhoto>) => {
      setDb((prev) => updateAboutPhoto(prev, slot, updates));
    },
    []
  );

  const submitVisitorNote = useCallback(
    (payload: { nama: string; pesan: string; warna: NoteColor }) => {
      const remaining = getRemainingNoteCooldownMs();
      if (remaining > 0) {
        const secs = Math.ceil(remaining / 1000);
        return {
          ok: false,
          error: `Tunggu ${secs} detik sebelum menempel catatan berikutnya.`,
        };
      }
      const trimmedMsg = payload.pesan.trim();
      if (!trimmedMsg) {
        return { ok: false, error: 'Pesan tidak boleh kosong.' };
      }
      if (trimmedMsg.length > 140) {
        return { ok: false, error: 'Pesan maksimal 140 karakter.' };
      }
      let createdNote: VisitorNote | undefined;
      setDb((prev) => {
        const res = createVisitorNote(prev, payload);
        createdNote = res.note;
        return res.db;
      });
      return { ok: true, note: createdNote };
    },
    []
  );

  const setNoteStatus = useCallback((id: string, status: NoteStatus) => {
    setDb((prev) => updateNoteStatus(prev, id, status));
  }, []);

  const removeNote = useCallback((id: string) => {
    setDb((prev) => deleteNote(prev, id));
  }, []);

  const importDatabaseJson = useCallback((raw: KopungDatabase) => {
    saveDatabase(raw);
    setDb(loadDatabase());
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = resetDatabase();
    setDb(fresh);
  }, []);

  const loginAdmin = useCallback(
    (password: string, remember: boolean) => {
      if (password === db.settings.adminPassword) {
        setAdminSession(remember);
        setIsAuthenticated(true);
        return true;
      }
      return false;
    },
    [db.settings.adminPassword]
  );

  const logoutAdmin = useCallback(() => {
    clearAdminSession();
    setIsAuthenticated(false);
  }, []);

  const value: KopungContextValue = {
    db,
    toasts,
    showToast,
    dismissToast,
    sortedCategories,
    sortedMenus,
    visiblePublicNotes,
    newNotesCount,
    getCategoryName,
    addMenu,
    editMenu,
    removeMenu,
    addCategory,
    editCategory,
    reorderCategoryList,
    removeCategory,
    editSettings,
    editAboutPhoto,
    submitVisitorNote,
    setNoteStatus,
    removeNote,
    importDatabaseJson,
    resetAllData,
    isAuthenticated,
    loginAdmin,
    logoutAdmin,
  };

  return (
    <KopungContext.Provider value={value}>{children}</KopungContext.Provider>
  );
};

export function useKopung(): KopungContextValue {
  const ctx = useContext(KopungContext);
  if (!ctx) {
    throw new Error('useKopung harus digunakan di dalam KopungProvider');
  }
  return ctx;
}
