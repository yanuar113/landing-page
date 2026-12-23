import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { Hero } from '../../components/Hero';
import { Marquee } from '../../components/Marquee';
import { CategoryTabs } from '../../components/CategoryTabs';
import { MenuCard } from '../../components/MenuCard';
import { MenuDetailModal } from '../../components/MenuDetailModal';
import { NotesBoard } from '../../components/NotesBoard';
import { PageMeta } from '../../components/ui/PageMeta';
import { formatShortRupiah } from '../../utils/formatters';
import { MenuItem } from '../../types/kopung';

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
    if (availableMenus.length === 0) return 7000;
    return Math.min(...availableMenus.map((m) => m.harga));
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

  return (
    <>
      <PageMeta
        title={`${s.namaKedai} — ${s.tagline}`}
        description={s.heroSubjudul}
      />

      <Hero onSelectMenu={(menu) => setSelectedMenu(menu)} />

      <Marquee />

      {/* Sekilas Tentang */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 py-20 sm:py-28 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-14 items-center">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
        >
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
            Sekilas Tentang
          </span>
          <h2 className="font-heading mt-4 mb-6 text-3xl sm:text-[46px] font-bold leading-[1.1] tracking-[-0.02em] text-white text-balance">
            {s.sekilasJudulPrefix}{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.sekilasJudulItalic}
            </span>{' '}
            {s.sekilasJudulSuffix}
          </h2>
          <p className="leading-[1.8] text-[#AAB0D6] text-base sm:text-[17px]">
            {s.sekilasDeskripsi}
          </p>

          <div className="flex flex-wrap gap-8 sm:gap-10 mt-9">
            <div>
              <div className="font-heading text-3xl sm:text-[44px] font-bold tabular-nums text-white">
                {firstOpenHour}
              </div>
              <div className="text-[13px] text-[#AAB0D6] mt-1">
                Buka setiap hari
              </div>
            </div>
            <div>
              <div className="font-heading text-3xl sm:text-[44px] font-bold tabular-nums text-white">
                {availableMenus.length}
              </div>
              <div className="text-[13px] text-[#AAB0D6] mt-1">
                Pilihan menu
              </div>
            </div>
            <div>
              <div className="font-heading text-3xl sm:text-[44px] font-bold tabular-nums text-white">
                {formatShortRupiah(minPrice)}
              </div>
              <div className="text-[13px] text-[#AAB0D6] mt-1">Harga mulai</div>
            </div>
          </div>
        </motion.div>

        {/* Day / Night Dual Panel */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-2 h-[320px] sm:h-[440px] rounded-[28px] overflow-hidden shadow-2xl"
        >
          <div
            style={{ background: 'linear-gradient(#F3B27A, #8A6B9E)' }}
            className="p-6 sm:p-7 flex flex-col justify-between text-[#111218]"
          >
            <span className="font-heading font-bold tracking-[0.2em] text-sm">
              DAY
            </span>
            <span className="font-heading text-2xl sm:text-[30px] font-bold tabular-nums">
              {firstOpenHour.replace('.', ':')}
            </span>
          </div>
          <div className="bg-[#050818] p-6 sm:p-7 flex flex-col justify-between text-right text-white">
            <span className="font-heading font-bold tracking-[0.2em] text-sm">
              NIGHT
            </span>
            <span className="font-heading text-2xl sm:text-[30px] font-bold tabular-nums">
              {firstCloseHour.replace('.', ':')}
            </span>
          </div>
        </motion.div>
      </section>

      {/* Menu Pilihan (Section Terang #EEF0FB) */}
      <section className="w-full bg-[#EEF0FB] text-[#111218] rounded-t-[32px] sm:rounded-t-[40px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-10 py-16 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="flex flex-wrap justify-between items-end gap-5 mb-10"
          >
            <div>
              <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#2B3FC0]">
                Menu Pilihan
              </span>
              <h2 className="font-heading mt-3 mb-0 text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-[#111218]">
                Apa yang{' '}
                <span className="font-editorial font-normal text-[#2B3FC0]">
                  kamu mau?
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
            <div className="bg-white rounded-[28px] p-10 text-center text-[#4a4d5c]">
              Belum ada menu tersedia di kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedMenus.map((menu, idx) => (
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

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="m-0 text-[13px] text-[#6b7094]">
              {kopiNote} untuk semua menu kopi.
            </p>
            <Link
              to="/menu"
              className="font-heading inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111218] text-white text-sm font-medium hover:bg-[#2B3FC0] transition-colors"
            >
              Lihat semua menu ({availableMenus.length}) →
            </Link>
          </div>
        </div>
      </section>

      {/* Catatan dari Pengunjung */}
      <NotesBoard />

      {/* Kartu Lokasi */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pb-20 sm:pb-24 grid grid-cols-1 md:grid-cols-2 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="bg-[#1B2A8F] rounded-[28px] p-8 sm:p-10 min-h-[280px] flex flex-col justify-between"
        >
          <div>
            <span className="font-heading text-xs tracking-[0.22em] uppercase text-white/90">
              Kunjungi Kami
            </span>
            <h3 className="font-heading text-3xl sm:text-4xl font-bold mt-4 mb-3 text-white">
              {s.julukanLokasi}
            </h3>
            <p className="text-[#C9D0FF] leading-relaxed text-base m-0">
              {s.alamat}
              <br />
              Buka setiap hari {firstOpenHour} – {firstCloseHour}
            </p>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={s.mapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white text-[#111218] font-medium text-[15px] hover:scale-105 transition-transform"
            >
              Buka di Maps
            </a>
            <Link
              to="/kontak"
              className="font-heading inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-white/30 text-white font-medium text-[15px] hover:bg-white/10 transition-colors"
            >
              Info lengkap
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          aria-hidden="true"
          className="bg-checker-light rounded-[28px] min-h-[220px] sm:min-h-[280px]"
        />
      </section>

      <MenuDetailModal
        menu={selectedMenu}
        allMenus={availableMenus}
        getCategoryName={getCategoryName}
        getCategoryNote={getCategoryNote}
        onSelectMenu={setSelectedMenu}
        onClose={() => setSelectedMenu(null)}
      />
    </>
  );
};
