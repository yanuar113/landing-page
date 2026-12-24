import React, { Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { Hero } from '../../components/Hero';
import { Marquee } from '../../components/Marquee';
import { CategoryTabs } from '../../components/CategoryTabs';
import { MenuCard } from '../../components/MenuCard';
import { NotesBoard } from '../../components/NotesBoard';
import { PageMeta } from '../../components/ui/PageMeta';
import { formatRupiah, formatShortRupiah } from '../../utils/formatters';
import { sanitizeSafeHttpUrl } from '../../shared/validation';
import { prefetchRoute } from '../../utils/routePreload';
import { buildCoffeeShopSchema, buildWebSiteSchema } from '../../utils/seo';
import {
  REVEAL_VIEWPORT,
  cardGridStaggerVariants,
  fadeInVariants,
  fadeUpVariants,
  sectionStaggerVariants,
  staggerItemVariants,
} from '../../utils/motion';
import { MenuItem } from '../../types/kopung';

const MenuDetailModal = React.lazy(() =>
  import('../../components/MenuDetailModal').then((m) => ({
    default: m.MenuDetailModal,
  }))
);

export const HomePage: React.FC = () => {
  const { db, sortedCategories, sortedMenus, getCategoryName } = useKopung();
  const [activeCat, setActiveCat] = useState('semua');
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);

  const s = db.settings;

  const availableMenus = useMemo(
    () => sortedMenus.filter((m) => m.tersedia),
    [sortedMenus]
  );

  const minPrice = useMemo(() => {
    const prices = availableMenus
      .map((m) => m.harga)
      .filter((harga) => Number.isFinite(harga) && harga > 0);
    if (prices.length === 0) return null;
    return Math.min(...prices);
  }, [availableMenus]);

  const firstOpenHour = useMemo(() => {
    const openDay = s.jamOperasional.find((h) => h.buka);
    return openDay?.jamBuka || '17.00';
  }, [s.jamOperasional]);

  const firstCloseHour = useMemo(() => {
    const openDay = s.jamOperasional.find((h) => h.buka);
    return openDay?.jamTutup || '23.30';
  }, [s.jamOperasional]);

  // Menu Pilihan: featured items (or filtered by category when tab clicked)
  const displayedMenus = useMemo(() => {
    const featured = availableMenus.filter((m) => m.featured);
    if (activeCat === 'semua') {
      return featured.length > 0 ? featured : availableMenus.slice(0, 6);
    }
    return availableMenus.filter((m) => m.kategoriId === activeCat);
  }, [availableMenus, activeCat]);

  const kopiNote = useMemo(() => {
    const kopi = db.categories.find((c) => c.id === 'kopi');
    return kopi?.catatan || '+ Extra shot espresso Rp 3.000 untuk semua menu kopi.';
  }, [db.categories]);

  const getCategoryNote = (katId: string) =>
    db.categories.find((c) => c.id === katId)?.catatan || '';

  const homeStructuredData = useMemo(
    () => [buildCoffeeShopSchema(s, minPrice), buildWebSiteSchema(s)],
    [s, minPrice]
  );

  return (
    <>
      <PageMeta
        title={`${s.namaKedai} — ${s.tagline}`}
        description={s.heroSubjudul}
        canonicalPath="/"
        structuredData={homeStructuredData}
      />

      <Hero onSelectMenu={(menu) => setSelectedMenu(menu)} />

      <Marquee />

      {/* Sekilas Tentang */}
      <motion.section
        variants={sectionStaggerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={REVEAL_VIEWPORT}
        className="max-w-[1280px] mx-auto px-4 sm:px-10 py-12 sm:py-28 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-center"
      >
        <motion.div variants={staggerItemVariants}>
          <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#7F93FF]">
            Sekilas Kopung
          </span>
          <h2 className="font-heading mt-3 sm:mt-4 mb-4 sm:mb-6 text-[28px] sm:text-[46px] font-bold leading-[1.12] sm:leading-[1.1] tracking-[-0.02em] text-white text-balance">
            {s.sekilasJudulPrefix}{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.sekilasJudulItalic}
            </span>{' '}
            {s.sekilasJudulSuffix}
          </h2>
          <p className="leading-[1.7] sm:leading-[1.8] text-[#AAB0D6] text-[15px] sm:text-[17px]">
            {s.sekilasDeskripsi}
          </p>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-3 sm:gap-10 mt-6 sm:mt-9">
            <div>
              <div className="font-heading text-[24px] sm:text-[44px] font-bold tabular-nums text-white leading-tight">
                {firstOpenHour}
              </div>
              <div className="text-[11px] sm:text-[13px] text-[#AAB0D6] mt-0.5 sm:mt-1">
                Buka tiap hari
              </div>
            </div>
            <div>
              <div className="font-heading text-[24px] sm:text-[44px] font-bold tabular-nums text-white leading-tight">
                {availableMenus.length}
              </div>
              <div className="text-[11px] sm:text-[13px] text-[#AAB0D6] mt-0.5 sm:mt-1">
                Pilihan menu
              </div>
            </div>
            <div title={minPrice !== null ? `Mulai dari ${formatRupiah(minPrice)}` : 'Belum ada menu tersedia'}>
              <div className="font-heading text-[24px] sm:text-[44px] font-bold tabular-nums text-white leading-tight">
                {minPrice !== null ? formatShortRupiah(minPrice) : '—'}
              </div>
              <div className="text-[11px] sm:text-[13px] text-[#AAB0D6] mt-0.5 sm:mt-1">
                Harga mulai
              </div>
            </div>
          </div>
        </motion.div>

        {/* Day / Night Dual Panel */}
        <motion.div
          variants={fadeInVariants}
          className="grid grid-cols-2 h-[190px] sm:h-[440px] rounded-[22px] sm:rounded-[28px] overflow-hidden shadow-2xl"
        >
          <div
            style={{ background: 'linear-gradient(#F3B27A, #8A6B9E)' }}
            className="p-4 sm:p-7 flex flex-col justify-between text-[#111218]"
          >
            <span className="font-heading font-bold tracking-[0.2em] text-xs sm:text-sm">
              DAY
            </span>
            <span className="font-heading text-xl sm:text-[30px] font-bold tabular-nums">
              {firstOpenHour.replace('.', ':')}
            </span>
          </div>
          <div className="bg-[#0B122B] p-4 sm:p-7 flex flex-col justify-between text-right text-white">
            <span className="font-heading font-bold tracking-[0.2em] text-xs sm:text-sm">
              NIGHT
            </span>
            <span className="font-heading text-xl sm:text-[30px] font-bold tabular-nums">
              {firstCloseHour.replace('.', ':')}
            </span>
          </div>
        </motion.div>
      </motion.section>

      {/* Menu Pilihan (Section Terang #EEF0FB) */}
      <section className="w-full bg-[#EEF0FB] text-[#111218] rounded-t-[26px] sm:rounded-t-[40px]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-10 sm:py-24">
          <motion.div
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={REVEAL_VIEWPORT}
            className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4 sm:gap-5 mb-6 sm:mb-10"
          >
            <div>
              <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#2B3FC0]">
                Menu Pilihan
              </span>
              <h2 className="font-heading mt-2 sm:mt-3 mb-0 text-[28px] sm:text-5xl font-bold tracking-[-0.02em] text-[#111218]">
                Yang sering{' '}
                <span className="font-editorial font-normal text-[#2B3FC0]">
                  dipesan.
                </span>
              </h2>
            </div>

            <CategoryTabs
              categories={sortedCategories}
              activeId={activeCat}
              onChange={setActiveCat}
              tone="light"
            />
          </motion.div>

          {displayedMenus.length === 0 ? (
            <div className="bg-white rounded-[22px] sm:rounded-[28px] p-8 sm:p-10 text-center text-sm text-[#4a4d5c]">
              Belum ada menu tersedia di kategori ini.
            </div>
          ) : (
            <motion.div
              key={activeCat}
              variants={cardGridStaggerVariants}
              initial="hidden"
              {...(activeCat === 'semua'
                ? { whileInView: 'visible', viewport: REVEAL_VIEWPORT }
                : { animate: 'visible' })}
              className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6"
            >
              {displayedMenus.map((menu) => (
                <MenuCard
                  key={menu.id}
                  menu={menu}
                  categoryName={getCategoryName(menu.kategoriId)}
                  onClick={(m) => setSelectedMenu(m)}
                />
              ))}
            </motion.div>
          )}

          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <p className="m-0 text-xs sm:text-[13px] text-[#6b7094]">
              {kopiNote}
            </p>
            <Link
              to="/menu"
              onMouseEnter={() => prefetchRoute('/menu')}
              onFocus={() => prefetchRoute('/menu')}
              className="font-heading inline-flex items-center justify-center gap-2 px-5 py-3 sm:px-6 rounded-full bg-[#111218] text-white text-sm font-medium hover:bg-[#2B3FC0] transition-colors"
            >
              Lihat semua menu ({availableMenus.length}) →
            </Link>
          </div>
        </div>
      </section>

      {/* Catatan dari Pengunjung */}
      <NotesBoard />

      {/* Kartu Lokasi */}
      <motion.section
        variants={sectionStaggerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={REVEAL_VIEWPORT}
        className="max-w-[1280px] mx-auto px-4 sm:px-10 pb-14 sm:pb-24 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
      >
        <motion.div
          variants={staggerItemVariants}
          className="bg-[#1B2C57] rounded-[22px] sm:rounded-[28px] p-6 sm:p-10 sm:min-h-[280px] flex flex-col justify-between border border-white/10 shadow-xl"
        >
          <div>
            <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#D8C2A9]">
              Kunjungi Kami
            </span>
            <h3 className="font-heading text-2xl sm:text-4xl font-bold mt-3 sm:mt-4 mb-2 sm:mb-3 text-white">
              {s.julukanLokasi}
            </h3>
            <p className="text-[#C9D0FF] leading-relaxed text-sm sm:text-base m-0">
              {s.alamat}
              <br />
              Buka setiap hari {firstOpenHour} – {firstCloseHour} WIB
            </p>
          </div>
          <div className="mt-5 sm:mt-7 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
            <a
              href={
                sanitizeSafeHttpUrl(s.mapsDirectUrl) ||
                'https://maps.google.com/?q=Kedai+Kopi+Kopung'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading inline-flex items-center justify-center px-4 py-3 sm:px-7 sm:py-3.5 rounded-full bg-white text-[#111218] font-medium text-sm sm:text-[15px] whitespace-nowrap hover:scale-105 transition-transform"
            >
              Buka di Maps
            </a>
            <Link
              to="/kontak"
              onMouseEnter={() => prefetchRoute('/kontak')}
              onFocus={() => prefetchRoute('/kontak')}
              className="font-heading inline-flex items-center justify-center px-4 py-3 sm:px-6 sm:py-3.5 rounded-full border border-white/30 text-white font-medium text-sm sm:text-[15px] whitespace-nowrap hover:bg-white/10 transition-colors"
            >
              Info lengkap
            </Link>
          </div>
        </motion.div>

        <motion.div
          variants={fadeInVariants}
          aria-hidden="true"
          className="bg-checker-light rounded-[22px] sm:rounded-[28px] min-h-[120px] sm:min-h-[280px]"
        />
      </motion.section>

      {selectedMenu && (
        <Suspense fallback={null}>
          <MenuDetailModal
            menu={selectedMenu}
            allMenus={availableMenus}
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
