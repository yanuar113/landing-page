const LEGACY_STORAGE_KEY = 'kopung_app_db_v1';

export interface LegacyLocalSummary {
  menuCount: number;
  categoryCount: number;
  noteCount: number;
}

/**
 * Read-only inspection for legacy browser-only localStorage data.
 * Never deletes, mutates, or auto-migrates existing localStorage records.
 */
export function detectLegacyLocalData(): LegacyLocalSummary | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    const menuCount = Array.isArray(parsed.menus) ? parsed.menus.length : 0;
    const categoryCount = Array.isArray(parsed.categories)
      ? parsed.categories.length
      : 0;
    const noteCount = Array.isArray(parsed.notes) ? parsed.notes.length : 0;
    return { menuCount, categoryCount, noteCount };
  } catch {
    return null;
  }
}

export function readLegacyLocalDataForImport(): unknown | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    // Strip legacy plaintext adminPassword before sending over the network
    if (parsed.settings && typeof parsed.settings === 'object') {
      const safeSettings = { ...(parsed.settings as Record<string, unknown>) };
      delete safeSettings.adminPassword;
      return { ...parsed, settings: safeSettings };
    }
    return parsed;
  } catch {
    return null;
  }
}
