import React from 'react';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { PageMeta } from '../../components/ui/PageMeta';
import { getTodayDayKey } from '../../utils/formatters';

const IG_TILES = [
  { bg: '#2B3FC0', label: 'Titik Kumpul' },
  { bg: '#D9E6FF', label: 'Kopi Susu' },
  { bg: '#FFE0CC', label: 'Ngopi Sore' },
  { bg: '#050818', label: 'Malam Panjang' },
  { bg: '#D6F2E4', label: 'Matcha Latte' },
  { bg: '#FFF3B8', label: 'Teman Ngobrol' },
];

export const KontakPage: React.FC = () => {
  const { db } = useKopung();
  const s = db.settings;
  const todayKey = getTodayDayKey();
  const openHour = s.jamOperasional.find((h) => h.buka)?.jamBuka || '17.00';
  const closeHour = s.jamOperasional.find((h) => h.buka)?.jamTutup || '23.30';

  return (
    <>
      <PageMeta
        title={`Kontak & Lokasi — ${s.namaKedai}`}
        description={`Lokasi ${s.namaKedai} di ${s.alamat}. Buka setiap hari ${openHour} – ${closeHour}.`}
      />

      {/* Header */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pt-12 sm:pt-16 pb-10 sm:pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
            Kontak &amp; Lokasi
          </span>
          <h1 className="font-heading mt-4 mb-0 text-[44px] sm:text-[68px] lg:text-[80px] font-bold leading-none tracking-[-0.03em] text-white">
            Datang,{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              ngopi.
            </span>
          </h1>
        </motion.div>
      </section>

      {/* Main 2 Columns */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pb-16 sm:pb-20 grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left Info Cards */}
        <div className="flex flex-col gap-5">
          {/* Address Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="bg-[#2B3FC0] rounded-[28px] p-7 sm:p-8"
          >
            <span className="font-heading text-xs tracking-[0.22em] uppercase text-white/90">
              Alamat
            </span>
            <h2 className="font-heading text-3xl font-bold mt-3.5 mb-2 text-white">
              {s.julukanLokasi}
            </h2>
            <p className="m-0 text-[#DDE3FF] leading-relaxed text-[15px] whitespace-pre-line">
              {s.alamat}
            </p>
            <a
              href={s.mapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white text-[#111218] font-medium text-[15px] mt-5 hover:scale-105 transition-transform"
            >
              Buka di Maps
            </a>
          </motion.div>

          {/* Operating Hours Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="bg-[#11173F] rounded-[28px] p-7 sm:p-8 border border-white/10"
          >
            <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
              Jam operasional
            </span>
            <div className="mt-3.5">
              {s.jamOperasional.map((item) => {
                const isToday = item.hari === todayKey;
                return (
                  <div
                    key={item.hari}
                    className={`flex justify-between py-2.5 border-b border-white/10 last:border-b-0 text-sm tabular-nums ${
                      isToday
                        ? 'text-[#7F93FF] font-semibold'
                        : 'text-[#C9D0FF]'
                    }`}
                  >
                    <span>
                      {item.label}
                      {isToday ? ' (hari ini)' : ''}
                    </span>
                    <span>
                      {item.buka ? `${item.jamBuka} – ${item.jamTutup}` : 'Tutup'}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Social Media Card (Instagram only, no WhatsApp) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.14 }}
            className="bg-[#11173F] rounded-[28px] p-7 sm:p-8 border border-white/10"
          >
            <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
              Media sosial
            </span>
            <div className="mt-4">
              <div className="font-heading text-[11px] tracking-[0.2em] uppercase text-[#7F93FF]">
                Instagram
              </div>
              <a
                href={s.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-1.5 text-base text-white hover:text-[#7F93FF] transition-colors"
              >
                {s.instagram}
              </a>
            </div>
          </motion.div>
        </div>

        {/* Right Google Maps Embed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="relative rounded-[28px] overflow-hidden min-h-[420px] lg:min-h-[680px] bg-[#11173F] border border-white/10"
        >
          <iframe
            title={`Peta lokasi ${s.namaKedai}`}
            src={s.mapsEmbedUrl}
            className="w-full h-full min-h-[420px] lg:min-h-[680px] border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />

          <div className="absolute left-5 bottom-5 right-5 sm:right-auto bg-white text-[#111218] rounded-[18px] px-5 py-4 shadow-xl pointer-events-none">
            <b className="font-heading text-base block">{s.namaKedai}</b>
            <div className="text-[13px] text-[#4a4d5c] mt-1">
              Buka setiap hari {openHour} – {closeHour}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Instagram Strip */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pb-20 sm:pb-24">
        <div className="flex flex-wrap justify-between items-end gap-4 mb-7">
          <h2 className="font-heading m-0 text-2xl sm:text-4xl font-bold text-white">
            Ikuti{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.instagram}
            </span>
          </h2>
          <a
            href={s.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading text-sm text-white hover:text-[#7F93FF] transition-colors"
          >
            Buka Instagram →
          </a>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {IG_TILES.map((tile, idx) => (
            <a
              key={idx}
              href={s.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${tile.label} di Instagram ${s.instagram}`}
              style={{ backgroundColor: tile.bg }}
              className="aspect-square rounded-[18px] overflow-hidden relative group transition-transform duration-300 hover:-translate-y-1.5 shadow-md flex items-end p-3"
            >
              <span
                className={`font-heading text-[10px] tracking-[0.12em] uppercase opacity-75 group-hover:opacity-100 transition-opacity ${
                  tile.bg === '#2B3FC0' || tile.bg === '#050818'
                    ? 'text-white'
                    : 'text-[#111218]'
                }`}
              >
                {tile.label}
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
};
