import React, { Suspense, useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { CategoryTabs } from '../../components/CategoryTabs';
import { MenuCard } from '../../components/MenuCard';
import { PageMeta } from '../../components/ui/PageMeta';
import { buildBreadcrumbSchema, buildMenuSchema } from '../../utils/seo';
import {
  cardGridStaggerVariants,
  heroTextVariants,
} from '../../utils/motion';
import { MenuItem } from '../../types/kopung';

const MenuDetailModal = React.lazy(() =>
  import('../../components/MenuDetailModal').then((m) => ({
    default: m.MenuDetailModal,
  }))
);

type SortOption = 'default' | 'termurah' | 'termahal';

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bcoklat\b/g, 'cokelat')
    .replace(/\bkaramel\b/g, 'caramel')
    .replace(/\bexpreso\b|\bespreso\b/g, 'espresso')
    .replace(/\bkopsu\b/g, 'kopi susu')
    .replace(/\bcreamy\b/g, 'lembut')
    .replace(/\s+/g, ' ')
    .trim();
}

export const MenuPage: React.FC = () => {
  const { db, sortedCategories, sortedMenus, getCategoryName } = useKopung();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);

  const rawCategory = searchParams.get('kategori') || 'semua';
  const activeCategory = useMemo(() => {
    if (rawCategory === 'semua') return 'semua';
    if (sortedCategories.length === 0) return 'semua';
    return sortedCategories.some((c) => c.id === rawCategory)
      ? rawCategory
      : 'semua';
  }, [rawCategory, sortedCategories]);

  const searchQuery = searchParams.get('q') || '';

  const rawSort = searchParams.get('urut') || 'default';
  const sortBy: SortOption =
    rawSort === 'termurah' || rawSort === 'termahal' ? rawSort : 'default';

  const updateFilterParams = useCallback(
    (updates: { kategori?: string; q?: string; urut?: SortOption }) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          if ('kategori' in updates) {
            const val = updates.kategori || 'semua';
            if (val === 'semua') next.delete('kategori');
            else next.set('kategori', val);
          }

          if ('q' in updates) {
            const val = updates.q || '';
            if (val.trim().length === 0) next.delete('q');
            else next.set('q', val);
          }

          if ('urut' in updates) {
            const val = updates.urut || 'default';
            if (val === 'default') next.delete('urut');
            else next.set('urut', val);
          }

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setActiveCategory = useCallback(
    (kategori: string) => updateFilterParams({ kategori }),
    [updateFilterParams]
  );

  const setSearchQuery = useCallback(
    (q: string) => updateFilterParams({ q }),
    [updateFilterParams]
  );

  const setSortBy = useCallback(
    (urut: SortOption) => updateFilterParams({ urut }),
    [updateFilterParams]
  );

  const visibleMenus = useMemo(
    () => sortedMenus.filter((m) => m.tersedia),
    [sortedMenus]
  );

  const filteredMenus = useMemo(() => {
    const tokens = normalizeSearchText(searchQuery)
      .split(' ')
      .filter(Boolean);

    const matched = visibleMenus.filter((m) => {
      const matchCat =
        activeCategory === 'semua' || m.kategoriId === activeCategory;
      if (!matchCat) return false;
      if (tokens.length === 0) return true;

      const haystack = normalizeSearchText(
        [
          m.nama,
          m.deskripsi,
          m.badge,
          getCategoryName(m.kategoriId),
          ...m.varian,
        ].join(' ')
      );

      return tokens.every((tok) => haystack.includes(tok));
    });

    if (sortBy === 'termurah') {
      return [...matched].sort((a, b) => a.harga - b.harga || a.urutan - b.urutan);
    }
    if (sortBy === 'termahal') {
      return [...matched].sort((a, b) => b.harga - a.harga || a.urutan - b.urutan);
    }
    return matched;
  }, [visibleMenus, activeCategory, searchQuery, sortBy, getCategoryName]);

  const hasActiveFilters =
    activeCategory !== 'semua' ||
    searchQuery.trim().length > 0 ||
    sortBy !== 'default';

  const resetAllFilters = useCallback(() => {
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const activeCategoryNotes = useMemo(() => {
    if (activeCategory === 'semua') {
      return sortedCategories.filter((c) => c.catatan.trim().length > 0);
    }
    return sortedCategories.filter(
      (c) => c.id === activeCategory && c.catatan.trim().length > 0
    );
  }, [sortedCategories, activeCategory]);

  const getCategoryNote = (katId: string) =>
    db.categories.find((c) => c.id === katId)?.catatan || '';

  const menuStructuredData = useMemo(
    () => [
      buildMenuSchema(db.settings, sortedCategories, visibleMenus),
      buildBreadcrumbSchema([
        { name: 'Beranda', path: '/' },
        { name: 'Menu', path: '/menu' },
      ]),
    ],
    [db.settings, sortedCategories, visibleMenus]
  );

  return (
    <>
      <PageMeta
        title={`Menu — ${db.settings.namaKedai}`}
        description={`Jelajahi daftar menu kopi, non-kopi, dan camilan di ${db.settings.namaKedai}, Yogyakarta. Harga bersahabat untuk ngopi santai dan nongkrong.`}
        canonicalPath="/menu"
        structuredData={menuStructuredData}
      />

      {/* Page Header */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-7 sm:pt-16 pb-6 sm:pb-12">
        <motion.div
          variants={heroTextVariants}
          initial="hidden"
          animate="visible"
        >
          <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#7F93FF]">
            Daftar Menu
          </span>
          <h1 className="font-heading mt-2.5 sm:mt-4 mb-0 text-[34px] sm:text-[68px] lg:text-[80px] font-bold leading-[1.03] sm:leading-none tracking-[-0.03em] text-white">
            Semua yang ada
            <br />
            di{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              Kopung.
            </span>
          </h1>
        </motion.div>
      </section>

      {/* Light Content Container */}
      <section className="w-full bg-[#EEF0FB] text-[#111218] rounded-t-[26px] sm:rounded-t-[40px] min-h-[60vh]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-6 sm:py-16 pb-14 sm:pb-20">
          {/* Minimalist Single-Row Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4 mb-5 sm:mb-10">
            <CategoryTabs
              categories={sortedCategories}
              activeId={activeCategory}
              onChange={setActiveCategory}
              tone="light"
            />

            <div className="flex items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-[250px] lg:flex-none">
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-[#6b7094] absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari menu, bahan..."
                  aria-label="Cari menu berdasarkan nama, bahan, atau tag"
                  className="w-full bg-white border border-[#D3D8F3] rounded-full pl-10 sm:pl-11 pr-8 sm:pr-9 py-2 sm:py-2.5 text-xs sm:text-sm text-[#111218] placeholder:text-[#6b7094] focus:outline-none focus:border-[#3B54FF] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 text-[#6b7094] hover:text-[#111218] p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                )}
              </div>

              <div className="relative shrink-0">
                <label htmlFor="menu-sort" className="sr-only">
                  Urutkan menu
                </label>
                <select
                  id="menu-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="font-heading appearance-none bg-white border border-[#D3D8F3] rounded-full pl-3.5 sm:pl-4 pr-8 sm:pr-9 py-2 sm:py-2.5 text-xs sm:text-sm text-[#111218] focus:outline-none focus:border-[#3B54FF] transition-colors cursor-pointer"
                >
                  <option value="default">Urutkan</option>
                  <option value="termurah">Termurah</option>
                  <option value="termahal">Termahal</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#6b7094] absolute right-3 sm:right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
              </div>
            </div>
          </div>

          {/* Grid */}
          {filteredMenus.length === 0 ? (
            <div className="bg-white rounded-[22px] sm:rounded-[28px] p-8 sm:p-12 text-center">
              <p className="font-heading text-base sm:text-lg font-bold text-[#111218] m-0">
                Menu tidak ditemukan
              </p>
              <p className="text-xs sm:text-sm text-[#6b7094] mt-2 mb-5">
                Coba kata kunci lain atau pilih semua kategori.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-heading px-5 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-105 transition-transform cursor-pointer"
                >
                  Tampilkan semua menu
                </button>
              )}
            </div>
          ) : (
            <motion.div
              key={`${activeCategory}-${sortBy}`}
              variants={cardGridStaggerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6"
            >
              {filteredMenus.map((menu) => (
                <MenuCard
                  key={menu.id}
                  menu={menu}
                  categoryName={getCategoryName(menu.kategoriId)}
                  onClick={(m) => setSelectedMenu(m)}
                />
              ))}
            </motion.div>
          )}

          {/* Category Notes */}
          {activeCategoryNotes.length > 0 && (
            <div className="mt-8 space-y-1 text-[13px] text-[#6b7094]">
              {activeCategoryNotes.map((cat) => (
                <p key={cat.id} className="m-0">
                  <strong className="text-[#111218] font-medium">
                    {cat.nama}:
                  </strong>{' '}
                  {cat.catatan}
                </p>
              ))}
            </div>
          )}
        </div>
      </section>

      {selectedMenu && (
        <Suspense fallback={null}>
          <MenuDetailModal
            menu={selectedMenu}
            allMenus={filteredMenus.length > 0 ? filteredMenus : visibleMenus}
            getCategoryName={getCategoryName}
            getCategoryNote={getCategoryNote}
            onSelectMenu={setSelectedMenu}
            onClose={() => setSelectedMenu(null)}
          />
        </Suspense>
      )}
    </>
  );
};
