export const loadMenuPage = () => import('../pages/public/MenuPage');
export const loadTentangPage = () => import('../pages/public/TentangPage');
export const loadKontakPage = () => import('../pages/public/KontakPage');

const PREFETCHERS: Record<string, () => Promise<unknown>> = {
  '/menu': loadMenuPage,
  '/tentang': loadTentangPage,
  '/kontak': loadKontakPage,
};

const prefetched = new Set<string>();

/** Prefetch a lazy public route chunk once on link hover/focus/touch. */
export function prefetchRoute(path: string): void {
  if (prefetched.has(path)) return;
  const loader = PREFETCHERS[path];
  if (!loader) return;
  prefetched.add(path);
  void loader().catch(() => {
    prefetched.delete(path);
  });
}
