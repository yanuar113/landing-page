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
    return `Rp ${(safe / 1000).toFixed(1).replace('.0', '')}k`;
  }
  return formatRupiah(safe);
}

/**
 * Sanitizes plain user input text to prevent XSS / HTML injection
 * while keeping standard Indonesian punctuation intact.
 */
export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeMultilineText(input: string, maxLength = 2000): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeGoogleMapsSrc(rawInput: string, fallback: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return fallback;

  // Support if admin pasted full <iframe src="..."> snippet
  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const candidate = srcMatch ? srcMatch[1] : trimmed;

  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.google.com' ||
        parsed.hostname === 'maps.google.com' ||
        parsed.hostname.endsWith('.google.com'))
    ) {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function sanitizeSvgContent(svgRaw: string): string | null {
  const trimmed = svgRaw.trim();
  if (!trimmed.toLowerCase().includes('<svg')) return null;

  // Strip dangerous script tags, foreignObject, and inline event handlers
  const cleaned = trimmed
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

  return cleaned;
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

export function getTodayDayKey(): string {
  const dayIndex = new Date().getDay(); // 0 = Sunday
  const map = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  return map[dayIndex] || 'senin';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`;
}

/**
 * Center-crops an uploaded image to 4:3 and compresses it to WebP/JPEG data URL
 * so localStorage remains fast and under quota.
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
        const mime = file.type === 'image/png' && aspectRatio === 0 ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
