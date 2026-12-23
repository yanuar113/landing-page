import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  AboutPhoto,
  AboutPhotoSlotKey,
  Category,
  KopungDatabase,
  MenuItem,
  NoteColor,
  NoteStatus,
  ShopSettings,
  VisitorNote,
} from '../types/kopung';
import { sanitizeMultilineText, sanitizePlainText } from '../utils/formatters';

const STORAGE_KEY = 'kopung_app_db_v1';
const AUTH_KEY = 'kopung_admin_auth_v1';
const NOTE_COOLDOWN_KEY = 'kopung_last_note_ts_v1';

export const NOTE_COOLDOWN_MS = 60 * 1000;

export function loadDatabase(): KopungDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_DATA));
      return structuredClone(INITIAL_SEED_DATA);
    }
    const parsed = JSON.parse(raw) as Partial<KopungDatabase>;
    return {
      settings: {
        ...INITIAL_SEED_DATA.settings,
        ...(parsed.settings || {}),
        jamOperasional:
          Array.isArray(parsed.settings?.jamOperasional) &&
          parsed.settings.jamOperasional.length === 7
            ? parsed.settings.jamOperasional
            : INITIAL_SEED_DATA.settings.jamOperasional,
      },
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
        : INITIAL_SEED_DATA.categories,
      menus: Array.isArray(parsed.menus) ? parsed.menus : INITIAL_SEED_DATA.menus,
      aboutPhotos:
        Array.isArray(parsed.aboutPhotos) && parsed.aboutPhotos.length === 4
          ? parsed.aboutPhotos
          : INITIAL_SEED_DATA.aboutPhotos,
      notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_SEED_DATA.notes,
    };
  } catch {
    return structuredClone(INITIAL_SEED_DATA);
  }
}

export function saveDatabase(db: KopungDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Gagal menyimpan data ke localStorage:', err);
  }
}

export function resetDatabase(): KopungDatabase {
  const fresh = structuredClone(INITIAL_SEED_DATA);
  saveDatabase(fresh);
  return fresh;
}

// ---------- MENU CRUD ----------

export function createMenuItem(
  db: KopungDatabase,
  payload: Omit<MenuItem, 'id' | 'urutan'>
): { db: KopungDatabase; item: MenuItem } {
  const maxOrder = db.menus.reduce((acc, m) => Math.max(acc, m.urutan), 0);
  const item: MenuItem = {
    ...payload,
    id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nama: sanitizePlainText(payload.nama, 80),
    deskripsi: sanitizeMultilineText(payload.deskripsi, 300),
    badge: sanitizePlainText(payload.badge, 30),
    varian: payload.varian.map((v) => sanitizePlainText(v, 40)).filter(Boolean),
    harga: Math.max(0, Math.round(Number(payload.harga) || 0)),
    urutan: maxOrder + 1,
    warnaLatar: payload.warnaLatar || '#E6EAFF',
  };
  const nextDb = { ...db, menus: [...db.menus, item] };
  saveDatabase(nextDb);
  return { db: nextDb, item };
}

export function updateMenuItem(
  db: KopungDatabase,
  id: string,
  updates: Partial<MenuItem>
): KopungDatabase {
  const nextDb: KopungDatabase = {
    ...db,
    menus: db.menus.map((m) =>
      m.id === id
        ? {
            ...m,
            ...updates,
            nama:
              updates.nama !== undefined
                ? sanitizePlainText(updates.nama, 80)
                : m.nama,
            deskripsi:
              updates.deskripsi !== undefined
                ? sanitizeMultilineText(updates.deskripsi, 300)
                : m.deskripsi,
            badge:
              updates.badge !== undefined
                ? sanitizePlainText(updates.badge, 30)
                : m.badge,
            varian:
              updates.varian !== undefined
                ? updates.varian.map((v) => sanitizePlainText(v, 40)).filter(Boolean)
                : m.varian,
            harga:
              updates.harga !== undefined
                ? Math.max(0, Math.round(Number(updates.harga) || 0))
                : m.harga,
          }
        : m
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function deleteMenuItem(db: KopungDatabase, id: string): KopungDatabase {
  const nextDb = {
    ...db,
    menus: db.menus.filter((m) => m.id !== id),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- CATEGORY CRUD ----------

export function createCategory(
  db: KopungDatabase,
  nama: string,
  catatan: string
): { db: KopungDatabase; category: Category } {
  const maxOrder = db.categories.reduce((acc, c) => Math.max(acc, c.urutan), 0);
  const category: Category = {
    id: `kat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nama: sanitizePlainText(nama, 50),
    catatan: sanitizePlainText(catatan, 120),
    urutan: maxOrder + 1,
  };
  const nextDb = { ...db, categories: [...db.categories, category] };
  saveDatabase(nextDb);
  return { db: nextDb, category };
}

export function updateCategory(
  db: KopungDatabase,
  id: string,
  updates: Partial<Category>
): KopungDatabase {
  const nextDb = {
    ...db,
    categories: db.categories.map((c) =>
      c.id === id
        ? {
            ...c,
            ...updates,
            nama:
              updates.nama !== undefined ? sanitizePlainText(updates.nama, 50) : c.nama,
            catatan:
              updates.catatan !== undefined
                ? sanitizePlainText(updates.catatan, 120)
                : c.catatan,
          }
        : c
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function reorderCategories(
  db: KopungDatabase,
  orderedIds: string[]
): KopungDatabase {
  const map = new Map(db.categories.map((c) => [c.id, c]));
  const reordered: Category[] = [];
  orderedIds.forEach((id, idx) => {
    const cat = map.get(id);
    if (cat) {
      reordered.push({ ...cat, urutan: idx + 1 });
      map.delete(id);
    }
  });
  map.forEach((cat) => {
    reordered.push({ ...cat, urutan: reordered.length + 1 });
  });

  const nextDb = { ...db, categories: reordered };
  saveDatabase(nextDb);
  return nextDb;
}

export function deleteCategory(db: KopungDatabase, id: string): KopungDatabase {
  const nextDb = {
    ...db,
    categories: db.categories
      .filter((c) => c.id !== id)
      .map((c, idx) => ({ ...c, urutan: idx + 1 })),
    menus: db.menus.map((m) =>
      m.kategoriId === id ? { ...m, kategoriId: 'tanpa-kategori' } : m
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- SETTINGS & PHOTOS ----------

export function updateSettings(
  db: KopungDatabase,
  updates: Partial<ShopSettings>
): KopungDatabase {
  const nextDb = {
    ...db,
    settings: {
      ...db.settings,
      ...updates,
    },
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function updateAboutPhoto(
  db: KopungDatabase,
  slot: AboutPhotoSlotKey,
  updates: Partial<AboutPhoto>
): KopungDatabase {
  const nextDb = {
    ...db,
    aboutPhotos: db.aboutPhotos.map((p) =>
      p.slot === slot
        ? {
            ...p,
            ...updates,
            alt:
              updates.alt !== undefined ? sanitizePlainText(updates.alt, 140) : p.alt,
          }
        : p
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- NOTES CRUD & RATE LIMIT ----------

export function getRemainingNoteCooldownMs(): number {
  try {
    const last = Number(localStorage.getItem(NOTE_COOLDOWN_KEY) || '0');
    if (!last) return 0;
    const elapsed = Date.now() - last;
    return elapsed < NOTE_COOLDOWN_MS ? NOTE_COOLDOWN_MS - elapsed : 0;
  } catch {
    return 0;
  }
}

export function createVisitorNote(
  db: KopungDatabase,
  payload: { nama: string; pesan: string; warna: NoteColor }
): { db: KopungDatabase; note: VisitorNote } {
  const cleanName = sanitizePlainText(payload.nama, 40) || 'Anonim';
  const cleanMessage = sanitizePlainText(payload.pesan, 140);
  const rotations = [-2, -1.5, -1, 1, 1.5, 2];
  const rotasi = rotations[Math.floor(Math.random() * rotations.length)];

  const note: VisitorNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nama: cleanName,
    pesan: cleanMessage,
    warna: payload.warna,
    status: 'baru',
    createdAt: new Date().toISOString(),
    rotasi,
  };

  try {
    localStorage.setItem(NOTE_COOLDOWN_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }

  const nextDb = { ...db, notes: [note, ...db.notes] };
  saveDatabase(nextDb);
  return { db: nextDb, note };
}

export function updateNoteStatus(
  db: KopungDatabase,
  id: string,
  status: NoteStatus
): KopungDatabase {
  const nextDb = {
    ...db,
    notes: db.notes.map((n) => (n.id === id ? { ...n, status } : n)),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function deleteNote(db: KopungDatabase, id: string): KopungDatabase {
  const nextDb = {
    ...db,
    notes: db.notes.filter((n) => n.id !== id),
  };
  saveDatabase(nextDb);
  return nextDb;
}

// ---------- ADMIN AUTH SESSION ----------

export function isAdminAuthenticated(): boolean {
  try {
    if (sessionStorage.getItem(AUTH_KEY) === 'true') return true;
    return localStorage.getItem(AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdminSession(remember: boolean): void {
  try {
    sessionStorage.setItem(AUTH_KEY, 'true');
    if (remember) {
      localStorage.setItem(AUTH_KEY, 'true');
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearAdminSession(): void {
  try {
    sessionStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(AUTH_KEY);
  } catch {
    // ignore
  }
}
