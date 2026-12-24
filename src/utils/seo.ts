import type { Category, MenuItem, OperatingHour, ShopSettings } from '../types/kopung';
import { sanitizeSafeHttpUrl } from '../shared/validation';

export const SITE_ORIGIN = 'https://kopi.bolpenbiru.my.id';
export const DEFAULT_OG_IMAGE_PATH = '/assets/aistudio/image_d0c83101.png';
export const DEFAULT_OG_IMAGE_URL = `${SITE_ORIGIN}${DEFAULT_OG_IMAGE_PATH}`;

const SCHEMA_DAY_MAP: Record<OperatingHour['hari'], string> = {
  senin: 'Monday',
  selasa: 'Tuesday',
  rabu: 'Wednesday',
  kamis: 'Thursday',
  jumat: 'Friday',
  sabtu: 'Saturday',
  minggu: 'Sunday',
};

function toSchemaTime(hhmm: string): string | null {
  const cleaned = hhmm.trim().replace('.', ':');
  if (!/^\d{1,2}:\d{2}$/.test(cleaned)) return null;
  const [h, m] = cleaned.split(':');
  return `${h.padStart(2, '0')}:${m}`;
}

export function buildCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const cleanPath = normalized === '/' ? '/' : normalized.replace(/\/+$/, '');
  return `${SITE_ORIGIN}${cleanPath}`;
}

export function buildOpeningHoursSpec(jamOperasional: OperatingHour[]) {
  return jamOperasional
    .filter((item) => item.buka)
    .map((item) => {
      const opens = toSchemaTime(item.jamBuka);
      const closes = toSchemaTime(item.jamTutup);
      if (!opens || !closes) return null;
      return {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: SCHEMA_DAY_MAP[item.hari],
        opens,
        closes,
      };
    })
    .filter((spec): spec is NonNullable<typeof spec> => spec !== null);
}

export function buildCoffeeShopSchema(settings: ShopSettings, minPrice?: number | null) {
  const sameAs: string[] = [];
  const safeIg = sanitizeSafeHttpUrl(settings.instagramUrl);
  if (safeIg) sameAs.push(safeIg);

  const openingHoursSpecification = buildOpeningHoursSpec(settings.jamOperasional);

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CafeOrCoffeeShop',
    '@id': `${SITE_ORIGIN}/#coffeeshop`,
    name: settings.namaKedai,
    description: settings.heroSubjudul || settings.tagline,
    url: SITE_ORIGIN,
    image: DEFAULT_OG_IMAGE_URL,
    logo: DEFAULT_OG_IMAGE_URL,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Yogyakarta',
      addressCountry: 'ID',
      streetAddress: settings.alamat || undefined,
    },
    servesCuisine: ['Kopi', 'Minuman', 'Camilan'],
  };

  if (openingHoursSpecification.length > 0) {
    schema.openingHoursSpecification = openingHoursSpecification;
  }

  if (sameAs.length > 0) {
    schema.sameAs = sameAs;
  }

  const safeMap = sanitizeSafeHttpUrl(settings.mapsDirectUrl);
  if (safeMap) {
    schema.hasMap = safeMap;
  }

  if (typeof minPrice === 'number' && Number.isFinite(minPrice) && minPrice > 0) {
    schema.priceRange = `Mulai Rp ${Math.round(minPrice).toLocaleString('id-ID')}`;
  }

  return schema;
}

export function buildWebSiteSchema(settings: ShopSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: settings.namaKedai,
    url: SITE_ORIGIN,
    inLanguage: 'id-ID',
    description: settings.tagline,
    publisher: {
      '@id': `${SITE_ORIGIN}/#coffeeshop`,
    },
  };
}

export function buildBreadcrumbSchema(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

export function buildMenuSchema(
  settings: ShopSettings,
  categories: Category[],
  menus: MenuItem[]
) {
  const available = menus.filter((m) => m.tersedia);
  const sections = categories
    .map((cat) => {
      const items = available.filter((m) => m.kategoriId === cat.id);
      if (items.length === 0) return null;
      return {
        '@type': 'MenuSection',
        name: cat.nama,
        hasMenuItem: items.map((item) => ({
          '@type': 'MenuItem',
          name: item.nama,
          description: item.deskripsi,
          offers: {
            '@type': 'Offer',
            price: item.harga,
            priceCurrency: 'IDR',
            availability: 'https://schema.org/InStock',
          },
        })),
      };
    })
    .filter((section): section is NonNullable<typeof section> => section !== null);

  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: `Menu ${settings.namaKedai}`,
    url: buildCanonicalUrl('/menu'),
    inLanguage: 'id-ID',
    hasMenuSection: sections,
  };
}
