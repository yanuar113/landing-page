import React, { useEffect } from 'react';
import {
  DEFAULT_OG_IMAGE_URL,
  buildCanonicalUrl,
} from '../../utils/seo';

interface PageMetaProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  robots?: string;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(attrName: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attrName}="${key}"]`;
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertCanonical(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

const JSONLD_SCRIPT_ID = 'kopung-page-jsonld';

export const PageMeta: React.FC<PageMetaProps> = ({
  title,
  description,
  canonicalPath,
  ogImage = DEFAULT_OG_IMAGE_URL,
  ogType = 'website',
  robots = 'index, follow',
  structuredData,
}) => {
  useEffect(() => {
    document.title = title;
    upsertMeta('name', 'robots', robots);

    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }

    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:image', ogImage);
    upsertMeta('property', 'og:site_name', 'Kedai Kopi Kopung');
    upsertMeta('property', 'og:locale', 'id_ID');

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:image', ogImage);

    const isNoindex = robots.toLowerCase().includes('noindex');
    if (canonicalPath && !isNoindex) {
      const canonical = buildCanonicalUrl(canonicalPath);
      upsertCanonical(canonical);
      upsertMeta('property', 'og:url', canonical);
    } else if (isNoindex) {
      const existingCanonical = document.querySelector('link[rel="canonical"]');
      existingCanonical?.remove();
    }

    // Dynamic JSON-LD structured data (removed on admin / noindex pages)
    const existingScript = document.getElementById(JSONLD_SCRIPT_ID);
    if (structuredData && !isNoindex) {
      const script = existingScript || document.createElement('script');
      script.id = JSONLD_SCRIPT_ID;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(structuredData);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, canonicalPath, ogImage, ogType, robots, structuredData]);

  return null;
};
