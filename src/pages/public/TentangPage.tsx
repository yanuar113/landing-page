import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { PageMeta } from '../../components/ui/PageMeta';
import { formatRupiah } from '../../utils/formatters';
import { buildBreadcrumbSchema } from '../../utils/seo';
import {
  REVEAL_VIEWPORT,
  fadeInVariants,
  heroTextVariants,
  sectionStaggerVariants,
  staggerItemVariants,
} from '../../utils/motion';

const VALUES = [
  {
    num: '01',
    title: 'Jujur',
    desc: 'Menu jelas dengan racikan yang konsisten tiap hari.',
    bg: 'bg-white',
  },
  {
    num: '02',
    title: 'Hangat',
    desc: 'Tempat santai buat ngobrol, nongkrong, atau mabar bersama teman.',
    bg: 'bg-[#D9E6FF]',
  },
  {
    num: '03',
    title: 'Terjangkau',
    desc: 'Harga tetap ramah di kantong',
    bg: 'bg-[#FFE9C2]',
  },
];

export const TentangPage: React.FC = () => {
  const { db, sortedMenus } = useKopung();
  const s = db.settings;

  const availableMenus = sortedMenus.filter((m) => m.tersedia);
  const minPrice = availableMenus.length
    ? Math.min(...availableMenus.map((m) => m.harga))
    : 7000;

  const openHour = s.jamOperasional.find((h) => h.buka)?.jamBuka || '17.00';
  const closeHour = s.jamOperasional.find((h) => h.buka)?.jamTutup || '23.30';

  const photoHeights: Record<string, string> = {
    suasana: 'h-[150px] sm:h-[240px]',
    racikan: 'h-[185px] sm:h-[300px]',
    interior: 'h-[185px] sm:h-[300px]',
    tim: 'h-[150px] sm:h-[240px]',
  };

  const tentangStructuredData = useMemo(
    () =>
      buildBreadcrumbSchema([
        { name: 'Beranda', path: '/' },
        { name: 'Tentang', path: '/tentang' },
      ]),
    []
  );

  return (
    <>
      <PageMeta
        title={`Tentang Kami — ${s.namaKedai}`}
        description={s.tentangParagraf1}
        canonicalPath="/tentang"
        structuredData={tentangStructuredData}
      />

      {/* Header */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-7 sm:pt-16 pb-4 sm:pb-10">
        <motion.div
          variants={heroTextVariants}
          initial="hidden"
          animate="visible"
        >
          <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#7F93FF]">
            Tentang Kami
          </span>
          <h1 className="font-heading mt-2.5 sm:mt-4 mb-0 text-[36px] sm:text-[68px] lg:text-[80px] font-bold leading-[1.03] sm:leading-none tracking-[-0.03em] text-white">
            {s.tentangHeadlinePrefix}{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.tentangHeadlineItalic}
            </span>
          </h1>
        </motion.div>
      </section>

      {/* Story + 2x2 Photo Grid */}
      <motion.section
        variants={sectionStaggerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={REVEAL_VIEWPORT}
        className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-4 sm:pt-6 pb-12 sm:pb-24 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-center"
      >
        <motion.div variants={staggerItemVariants}>
          <h2 className="font-heading mt-0 mb-4 sm:mb-6 text-[24px] sm:text-[38px] font-bold leading-[1.15] tracking-[-0.02em] text-white text-balance">
            {s.tentangJudulCeritaPrefix}{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.tentangJudulCeritaItalic}
            </span>{' '}
            {s.tentangJudulCeritaSuffix}
          </h2>
          <p className="leading-[1.7] sm:leading-[1.8] text-[#AAB0D6] text-[15px] sm:text-[17px] mb-4 sm:mb-5">
            {s.tentangParagraf1}
          </p>
          <p className="leading-[1.7] sm:leading-[1.8] text-[#AAB0D6] text-[15px] sm:text-[17px] m-0">
            {s.tentangParagraf2}
          </p>
        </motion.div>

        <motion.div
          variants={fadeInVariants}
          className="grid grid-cols-2 gap-3 sm:gap-4 items-start"
        >
          {db.aboutPhotos.map((slot) => (
            <div
              key={slot.slot}
              style={{ backgroundColor: slot.warnaPlaceholder }}
              className={`group rounded-2xl sm:rounded-3xl overflow-hidden relative border border-white/10 shadow-lg transition-transform duration-300 hover:-translate-y-1.5 ${
                photoHeights[slot.slot] || 'h-[170px] sm:h-[240px]'
              }`}
            >
              {slot.foto ? (
                <>
                  <img
                    src={slot.foto}
                    alt={slot.alt || slot.judul}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0E1736]/85 via-[#0E1736]/30 to-transparent p-4">
                    <span className="font-heading text-xs tracking-[0.12em] uppercase text-[#F7F1E8]">
                      {slot.judul}
                    </span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex items-end p-4 sm:p-5 text-[#111218] font-heading text-xs tracking-[0.1em] uppercase">
                  {slot.judul}
                </div>
              )}
            </div>
          ))}
        </motion.div>
      </motion.section>

      {/* Tiga Hal Sederhana + Open/Close Banner */}
      <section className="w-full bg-[#EEF0FB] text-[#111218] rounded-t-[26px] sm:rounded-t-[40px]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-10 sm:py-24">
          <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#2B3FC0]">
            Prinsip Kami
          </span>
          <h2 className="font-heading mt-2 sm:mt-3 mb-6 sm:mb-10 text-[28px] sm:text-5xl font-bold tracking-[-0.02em] text-[#111218]">
            Tiga hal{' '}
            <span className="font-editorial font-normal text-[#2B3FC0]">
              utama.
            </span>
          </h2>

          <motion.div
            variants={sectionStaggerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={REVEAL_VIEWPORT}
            className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5"
          >
            {VALUES.map((val) => (
              <motion.div
                key={val.num}
                variants={staggerItemVariants}
                className={`${val.bg} rounded-[20px] sm:rounded-[28px] p-5 sm:p-9 sm:min-h-[210px] transition-transform duration-300 hover:-translate-y-1.5`}
              >
                <div className="font-heading text-[32px] sm:text-[44px] font-bold text-[#2B3FC0] tabular-nums leading-none">
                  {val.num}
                </div>
                <h3 className="font-heading text-xl sm:text-[26px] font-bold mt-2.5 sm:mt-4 mb-1.5 sm:mb-2 text-[#111218]">
                  {val.title}
                </h3>
                <p className="m-0 leading-relaxed text-[#4a4d5c] text-sm sm:text-[15px]">
                  {val.num === '03'
                    ? `${val.desc}, mulai ${formatRupiah(minPrice)}.`
                    : val.desc}
                </p>
              </motion.div>
            ))}
          </motion.div>

          {/* BUKA 17:00 / TUTUP 23:30 Banner */}
          <motion.div
            variants={fadeInVariants}
            initial="hidden"
            whileInView="visible"
            viewport={REVEAL_VIEWPORT}
            className="mt-8 sm:mt-16 grid grid-cols-2 h-[140px] sm:h-[240px] rounded-[22px] sm:rounded-[32px] overflow-hidden shadow-lg"
          >
            <div
              style={{ background: 'linear-gradient(#F3B27A, #8A6B9E)' }}
              className="p-4 sm:p-8 flex flex-col justify-between text-[#111218]"
            >
              <span className="font-heading font-bold tracking-[0.2em] text-xs sm:text-sm">
                BUKA
              </span>
              <span className="font-heading text-2xl sm:text-[44px] font-bold tabular-nums">
                {openHour.replace('.', ':')}
              </span>
            </div>
            <div className="bg-[#0B122B] text-white p-4 sm:p-8 flex flex-col justify-between text-right">
              <span className="font-heading font-bold tracking-[0.2em] text-xs sm:text-sm">
                TUTUP
              </span>
              <span className="font-heading text-2xl sm:text-[44px] font-bold tabular-nums">
                {closeHour.replace('.', ':')}
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 py-14 sm:py-28 text-center">
        <h2 className="font-heading m-0 mb-5 sm:mb-7 text-[32px] sm:text-[60px] font-bold tracking-[-0.02em] text-white">
          <span className="font-editorial font-normal text-[#7F93FF]">
            Mampir
          </span>{' '}
          malam ini?
        </h2>
        <Link
          to="/kontak"
          className="font-heading inline-flex items-center justify-center px-7 py-3.5 sm:px-8 sm:py-4 rounded-full bg-[#3B54FF] text-white font-medium text-sm sm:text-[15px] hover:scale-105 transition-transform"
        >
          Lihat lokasi
        </Link>
      </section>
    </>
  );
};
