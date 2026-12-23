import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { PageMeta } from '../../components/ui/PageMeta';
import { formatRupiah } from '../../utils/formatters';

const VALUES = [
  {
    num: '01',
    title: 'Jujur',
    desc: 'Racikan sederhana dengan bahan yang jelas.',
    bg: 'bg-white',
  },
  {
    num: '02',
    title: 'Hangat',
    desc: 'Kursi yang selalu siap untuk obrolan panjang.',
    bg: 'bg-[#D9E6FF]',
  },
  {
    num: '03',
    title: 'Terjangkau',
    desc: 'Kopi enak tanpa menguras dompet',
    bg: 'bg-[#FFE9C2]',
  },
];

export const TentangPage: React.FC = () => {
  const { db, sortedMenus } = useKopung();
  const s = db.settings;

  const minPrice = sortedMenus.length
    ? Math.min(...sortedMenus.map((m) => m.harga))
    : 7000;

  const openHour = s.jamOperasional.find((h) => h.buka)?.jamBuka || '17.00';
  const closeHour = s.jamOperasional.find((h) => h.buka)?.jamTutup || '23.30';

  const photoHeights: Record<string, string> = {
    suasana: 'h-[210px] sm:h-[240px]',
    racikan: 'h-[250px] sm:h-[300px]',
    interior: 'h-[250px] sm:h-[300px]',
    tim: 'h-[210px] sm:h-[240px]',
  };

  return (
    <>
      <PageMeta
        title={`Tentang Kami — ${s.namaKedai}`}
        description={s.tentangParagraf1}
      />

      {/* Header */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pt-12 sm:pt-16 pb-8 sm:pb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
            Tentang Kami
          </span>
          <h1 className="font-heading mt-4 mb-0 text-[44px] sm:text-[68px] lg:text-[80px] font-bold leading-none tracking-[-0.03em] text-white">
            {s.tentangHeadlinePrefix}{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.tentangHeadlineItalic}
            </span>
          </h1>
        </motion.div>
      </section>

      {/* Story + 2x2 Photo Grid */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pt-6 pb-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-14 items-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
        >
          <h2 className="font-heading mt-0 mb-6 text-3xl sm:text-[38px] font-bold leading-[1.15] tracking-[-0.02em] text-white text-balance">
            {s.tentangJudulCeritaPrefix}{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.tentangJudulCeritaItalic}
            </span>{' '}
            {s.tentangJudulCeritaSuffix}
          </h2>
          <p className="leading-[1.8] text-[#AAB0D6] text-base sm:text-[17px] mb-5">
            {s.tentangParagraf1}
          </p>
          <p className="leading-[1.8] text-[#AAB0D6] text-base sm:text-[17px] m-0">
            {s.tentangParagraf2}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="grid grid-cols-2 gap-4 items-start"
        >
          {db.aboutPhotos.map((slot) => (
            <div
              key={slot.slot}
              style={{ backgroundColor: slot.warnaPlaceholder }}
              className={`rounded-3xl overflow-hidden relative transition-transform duration-300 hover:-translate-y-1.5 ${
                photoHeights[slot.slot] || 'h-[240px]'
              }`}
            >
              {slot.foto ? (
                <>
                  <img
                    src={slot.foto}
                    alt={slot.alt || slot.judul}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-4">
                    <span className="font-heading text-xs tracking-[0.12em] uppercase text-white">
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
      </section>

      {/* Tiga Hal Sederhana + Open/Close Banner */}
      <section className="w-full bg-[#EEF0FB] text-[#111218] rounded-t-[32px] sm:rounded-t-[40px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-10 py-16 sm:py-24">
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#2B3FC0]">
            Yang kami pegang
          </span>
          <h2 className="font-heading mt-3 mb-10 text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-[#111218]">
            Tiga hal{' '}
            <span className="font-editorial font-normal text-[#2B3FC0]">
              sederhana.
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {VALUES.map((val, idx) => (
              <motion.div
                key={val.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className={`${val.bg} rounded-[28px] p-8 sm:p-9 min-h-[210px] transition-transform duration-300 hover:-translate-y-1.5`}
              >
                <div className="font-heading text-[44px] font-bold text-[#2B3FC0] tabular-nums leading-none">
                  {val.num}
                </div>
                <h3 className="font-heading text-[26px] font-bold mt-4 mb-2 text-[#111218]">
                  {val.title}
                </h3>
                <p className="m-0 leading-relaxed text-[#4a4d5c] text-[15px]">
                  {val.num === '03'
                    ? `${val.desc}, mulai ${formatRupiah(minPrice)}.`
                    : val.desc}
                </p>
              </motion.div>
            ))}
          </div>

          {/* BUKA 17:00 / TUTUP 23:30 Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mt-16 grid grid-cols-2 h-[200px] sm:h-[240px] rounded-[28px] sm:rounded-[32px] overflow-hidden shadow-lg"
          >
            <div
              style={{ background: 'linear-gradient(#F3B27A, #8A6B9E)' }}
              className="p-6 sm:p-8 flex flex-col justify-between text-[#111218]"
            >
              <span className="font-heading font-bold tracking-[0.2em] text-sm">
                BUKA
              </span>
              <span className="font-heading text-3xl sm:text-[44px] font-bold tabular-nums">
                {openHour.replace('.', ':')}
              </span>
            </div>
            <div className="bg-[#050818] text-white p-6 sm:p-8 flex flex-col justify-between text-right">
              <span className="font-heading font-bold tracking-[0.2em] text-sm">
                TUTUP
              </span>
              <span className="font-heading text-3xl sm:text-[44px] font-bold tabular-nums">
                {closeHour.replace('.', ':')}
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 py-20 sm:py-28 text-center">
        <h2 className="font-heading m-0 mb-7 text-4xl sm:text-[60px] font-bold tracking-[-0.02em] text-white">
          <span className="font-editorial font-normal text-[#7F93FF]">
            Mampir
          </span>{' '}
          malam ini?
        </h2>
        <Link
          to="/kontak"
          className="font-heading inline-flex items-center justify-center px-8 py-4 rounded-full bg-[#3B54FF] text-white font-medium text-[15px] hover:scale-105 transition-transform"
        >
          Lihat lokasi
        </Link>
      </section>
    </>
  );
};
