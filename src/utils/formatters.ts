export {
  sanitizeGoogleMapsSrc,
  sanitizeMultilineText,
  sanitizePlainText,
  sanitizeSafeHttpUrl,
  sanitizeSvgContent,
  svgToSafeDataUrl,
  isValidOperatingTime,
  normalizeOperatingTime,
} from '../shared/validation.ts';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function formatShortRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  if (safe >= 1000 && safe % 1000 === 0) {
    return `Rp ${safe / 1000}k`;
  }
  if (safe >= 1000) {
    return `Rp ${(safe / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}k`;
  }
  return formatRupiah(safe);
}

export function formatRelativeTimeId(isoDate: string): string {
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time)) return 'Baru saja';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  return new Date(isoDate).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const DAY_KEYS_BY_INDEX = [
  'minggu',
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
] as const;

const DAY_LABELS: Record<string, string> = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat',
  sabtu: 'Sabtu',
  minggu: 'Minggu',
};

function getWibParts(date: Date = new Date()): {
  dayIndex: number;
  dayKey: string;
  minutes: number;
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value || '0');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || '0');

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayIndex = weekdayMap[weekday] ?? date.getDay();
  return {
    dayIndex,
    dayKey: DAY_KEYS_BY_INDEX[dayIndex] || 'senin',
    minutes: hour * 60 + minute,
  };
}

function parseTimeToMinutes(timeStr: string, fallbackMinutes: number): number {
  const normalized = (timeStr || '').trim().replace(':', '.');
  if (!normalized) return fallbackMinutes;
  const [hStr, mStr] = normalized.split('.');
  const h = Number(hStr);
  const m = Number(mStr || '0');
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallbackMinutes;
  }
  return h * 60 + m;
}

const DEFAULT_OPEN_MINS = 17 * 60; // 17.00 WIB
const DEFAULT_CLOSE_MINS = 23 * 60 + 30; // 23.30 WIB

export interface RealtimeOpenStatus {
  isOpen: boolean;
  label: string;
  shortLabel: string;
  wibTime: string;
  todayKey: string;
}

export function getTodayDayKey(date: Date = new Date()): string {
  return getWibParts(date).dayKey;
}

export function getRealtimeOpenStatus(
  jamOperasional: Array<{
    hari: string;
    label: string;
    buka: boolean;
    jamBuka: string;
    jamTutup: string;
  }>,
  now: Date = new Date()
): RealtimeOpenStatus {
  const { dayIndex, dayKey, minutes } = getWibParts(now);
  const wibH = String(Math.floor(minutes / 60)).padStart(2, '0');
  const wibM = String(minutes % 60).padStart(2, '0');
  const wibTime = `${wibH}.${wibM} WIB`;
  const findHour = (key: string) => jamOperasional.find((h) => h.hari === key);

  const todayHour = findHour(dayKey);
  const prevDayKey = DAY_KEYS_BY_INDEX[(dayIndex + 6) % 7];
  const prevHour = findHour(prevDayKey);

  // Check spillover from yesterday's overnight shift
  if (prevHour?.buka) {
    const pOpen = parseTimeToMinutes(prevHour.jamBuka, DEFAULT_OPEN_MINS);
    const pClose = parseTimeToMinutes(prevHour.jamTutup, DEFAULT_CLOSE_MINS);
    if (pClose <= pOpen && minutes < pClose) {
      return {
        isOpen: true,
        label: `Buka sekarang · tutup ${prevHour.jamTutup || '23.30'}`,
        shortLabel: `Buka · s/d ${prevHour.jamTutup || '23.30'}`,
        wibTime,
        todayKey: dayKey,
      };
    }
  }

  // Check today's shift
  if (todayHour?.buka) {
    const openLabel = todayHour.jamBuka || '17.00';
    const closeLabel = todayHour.jamTutup || '23.30';
    const openMins = parseTimeToMinutes(openLabel, DEFAULT_OPEN_MINS);
    const closeMins = parseTimeToMinutes(closeLabel, DEFAULT_CLOSE_MINS);
    const isOvernight = closeMins <= openMins;

    if (
      (isOvernight && minutes >= openMins) ||
      (!isOvernight && minutes >= openMins && minutes < closeMins)
    ) {
      return {
        isOpen: true,
        label: `Buka sekarang · tutup ${closeLabel}`,
        shortLabel: `Buka · s/d ${closeLabel}`,
        wibTime,
        todayKey: dayKey,
      };
    }

    if (minutes < openMins) {
      return {
        isOpen: false,
        label: `Tutup · buka pukul ${openLabel}`,
        shortLabel: `Tutup · buka ${openLabel}`,
        wibTime,
        todayKey: dayKey,
      };
    }
  }

  // Otherwise look for next open day within 7 days
  const isTodayOff = !todayHour?.buka;
  const closedPrefix = isTodayOff ? 'Libur' : 'Tutup';
  for (let offset = 1; offset <= 7; offset++) {
    const nextKey = DAY_KEYS_BY_INDEX[(dayIndex + offset) % 7];
    const nextHour = findHour(nextKey);
    if (nextHour?.buka) {
      const openLabel = nextHour.jamBuka || '17.00';
      const when =
        offset === 1 ? 'besok' : nextHour.label || DAY_LABELS[nextKey] || nextKey;
      return {
        isOpen: false,
        label: `${closedPrefix} · buka ${when} ${openLabel}`,
        shortLabel: `${closedPrefix} · ${when} ${openLabel}`,
        wibTime,
        todayKey: dayKey,
      };
    }
  }

  return {
    isOpen: false,
    label: 'Sementara libur',
    shortLabel: 'Libur',
    wibTime,
    todayKey: dayKey,
  };
}

const ORDERED_DAY_KEYS = [
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
  'minggu',
] as const;

export interface OperatingScheduleSummary {
  hasOpenDays: boolean;
  openCount: number;
  firstOpenHour: string;
  firstCloseHour: string;
  statValue: string;
  statCaption: string;
  locationLine: string;
}

function formatDayLabel(hari: string, fallback?: string): string {
  return fallback || DAY_LABELS[hari] || hari;
}

function formatDayListId(days: Array<{ hari: string; label: string }>): string {
  const names = days.map((d) => formatDayLabel(d.hari, d.label));
  if (names.length <= 1) return names[0] || '';
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

function formatDayRangesId(
  orderedDays: Array<{ hari: string; label: string; buka: boolean }>
): string {
  const ranges: string[] = [];
  let start: number | null = null;

  for (let i = 0; i <= orderedDays.length; i++) {
    const isOpen = i < orderedDays.length && orderedDays[i].buka;
    if (isOpen && start === null) {
      start = i;
    } else if (!isOpen && start !== null) {
      const end = i - 1;
      const startLabel = formatDayLabel(orderedDays[start].hari, orderedDays[start].label);
      const endLabel = formatDayLabel(orderedDays[end].hari, orderedDays[end].label);
      if (start === end) {
        ranges.push(startLabel);
      } else if (end === start + 1) {
        ranges.push(`${startLabel}, ${endLabel}`);
      } else {
        ranges.push(`${startLabel}–${endLabel}`);
      }
      start = null;
    }
  }

  return ranges.join(', ');
}

export function getOperatingScheduleSummary(
  jamOperasional: Array<{
    hari: string;
    label: string;
    buka: boolean;
    jamBuka: string;
    jamTutup: string;
  }>
): OperatingScheduleSummary {
  const ordered = ORDERED_DAY_KEYS.map((key) => {
    const found = jamOperasional.find((h) => h.hari === key);
    return (
      found || {
        hari: key,
        label: DAY_LABELS[key] || key,
        buka: false,
        jamBuka: '',
        jamTutup: '',
      }
    );
  });

  const openDays = ordered.filter((d) => d.buka);
  const closedDays = ordered.filter((d) => !d.buka);

  if (openDays.length === 0) {
    return {
      hasOpenDays: false,
      openCount: 0,
      firstOpenHour: '—',
      firstCloseHour: '—',
      statValue: 'Libur',
      statCaption: 'Sementara libur',
      locationLine: 'Sementara libur — cek info terbaru secara berkala',
    };
  }

  const firstOpenHour = openDays[0].jamBuka || '17.00';
  const firstCloseHour = openDays[0].jamTutup || '23.30';
  const uniqueHours = new Set(
    openDays.map((d) => `${d.jamBuka || '17.00'}–${d.jamTutup || '23.30'}`)
  );
  const allSameHours = uniqueHours.size === 1;
  const hoursRange = `${firstOpenHour} – ${firstCloseHour} WIB`;

  let statCaption = 'Buka tiap hari';
  if (closedDays.length === 1) {
    statCaption = `Libur ${formatDayLabel(closedDays[0].hari, closedDays[0].label)}`;
  } else if (closedDays.length > 1) {
    statCaption = `Buka ${openDays.length} hari/minggu`;
  }

  let locationLine: string;
  if (closedDays.length === 0) {
    locationLine = allSameHours
      ? `Buka setiap hari ${hoursRange}`
      : 'Buka setiap hari · jam berbeda tiap hari';
  } else if (closedDays.length <= 2) {
    const liburText = `Libur ${formatDayListId(closedDays)}`;
    locationLine = allSameHours
      ? `Buka ${hoursRange} · ${liburText}`
      : `${liburText} · cek jam operasional di Info lengkap`;
  } else {
    const openRanges = formatDayRangesId(ordered);
    locationLine = allSameHours
      ? `Buka ${openRanges}, ${hoursRange}`
      : `Buka ${openRanges} · cek jam di Info lengkap`;
  }

  return {
    hasOpenDays: true,
    openCount: openDays.length,
    firstOpenHour,
    firstCloseHour,
    statValue: firstOpenHour,
    statCaption,
    locationLine,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`;
}

/**
 * Center-crops an uploaded image and compresses it to WebP/JPEG data URL.
 */
export async function compressAndCropImage(
  file: File,
  options: { aspectRatio?: number; maxWidth?: number; quality?: number } = {}
): Promise<string> {
  const { aspectRatio = 4 / 3, maxWidth = 960, quality = 0.82 } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.onload = () => {
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        if (!srcW || !srcH) {
          reject(new Error('Dimensi gambar tidak valid.'));
          return;
        }

        let cropW = srcW;
        let cropH = srcH;
        let cropX = 0;
        let cropY = 0;

        if (aspectRatio > 0) {
          const currentRatio = srcW / srcH;
          if (currentRatio > aspectRatio) {
            cropW = srcH * aspectRatio;
            cropX = (srcW - cropW) / 2;
          } else if (currentRatio < aspectRatio) {
            cropH = srcW / aspectRatio;
            cropY = (srcH - cropH) / 2;
          }
        }

        const outW = Math.min(maxWidth, Math.round(cropW));
        const outH = Math.round(outW / (aspectRatio || cropW / cropH));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di browser ini.'));
          return;
        }

        ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);
        const mime =
          file.type === 'image/png' && aspectRatio === 0
            ? 'image/png'
            : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
