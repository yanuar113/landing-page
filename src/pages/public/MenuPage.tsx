import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { CategoryTabs } from '../../components/CategoryTabs';
import { MenuCard } from '../../components/MenuCard';
import { MenuDetailModal } from '../../components/MenuDetailModal';
import { PageMeta } from '../../components/ui/PageMeta';
import { MenuItem } from '../../types/kopung';

export const MenuPage: React.FC = () => {
  const { db, sortedCategories, sortedMenus, getCategoryName } = useKopung();
  const [activeCategory, setActiveCategory] = useState('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);

  const visibleMenus = useMemo(
    () => sortedMenus.filter((m) => m.tersedia),
    [sortedMenus]
  );

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleMenus.filter((m) => {
      const matchCat =
        activeCategory === 'semua' || m.kategoriId === activeCategory;
      const matchSearch =
        !q ||
        m.nama.toLowerCase().includes(q) ||
        m.deskripsi.toLowerCase().includes(q) ||
        m.varian.some((v) => v.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [visibleMenus, activeCategory, searchQuery]);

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

  return (
    <>
      <PageMeta
        title={`Menu — ${db.settings.namaKedai}`}
        description={`Daftar lengkap menu kopi, non-kopi, dan camilan di ${db.settings.namaKedai}.`}
      />

      {/* Page Header */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pt-12 sm:pt-16 pb-10 sm:pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
            Menu
          </span>
          <h1 className="font-heading mt-4 mb-0 text-[44px] sm:text-[68px] lg:text-[80px] font-bold leading-none tracking-[-0.03em] text-white">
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
      <section className="w-full bg-[#EEF0FB] text-[#111218] rounded-t-[32px] sm:rounded-t-[40px] min-h-[60vh]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-10 py-12 sm:py-16 pb-20">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <CategoryTabs
              categories={sortedCategories}
              activeId={activeCategory}
              onChange={setActiveCategory}
              tone="light"
            />

            <div className="relative w-full sm:w-auto min-w-[240px]">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-[#6b7094] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu..."
                aria-label="Cari menu"
                className="w-full bg-white border border-[#D3D8F3] rounded-full pl-11 pr-10 py-3 text-sm text-[#111218] placeholder:text-[#6b7094] focus:outline-none focus:border-[#3B54FF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7094] hover:text-[#111218] p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Grid */}
          {filteredMenus.length === 0 ? (
            <div className="bg-white rounded-[28px] p-12 text-center">
              <p className="font-heading text-lg font-bold text-[#111218] m-0">
                Menu tidak ditemukan
              </p>
              <p className="text-sm text-[#6b7094] mt-2 mb-5">
                Coba kata kunci lain atau pilih semua kategori.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('semua');
                  setSearchQuery('');
                }}
                className="font-heading px-5 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-105 transition-transform cursor-pointer"
              >
                Tampilkan semua menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMenus.map((menu, idx) => (
                <MenuCard
                  key={menu.id}
                  menu={menu}
                  categoryName={getCategoryName(menu.kategoriId)}
                  onClick={(m) => setSelectedMenu(m)}
                  index={idx}
                />
              ))}
            </div>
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

      <MenuDetailModal
        menu={selectedMenu}
        allMenus={filteredMenus.length > 0 ? filteredMenus : visibleMenus}
        getCategoryName={getCategoryName}
        getCategoryNote={getCategoryNote}
        onSelectMenu={setSelectedMenu}
        onClose={() => setSelectedMenu(null)}
      />
    </>
  );
};
