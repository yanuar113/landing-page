import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { PageMeta } from '../../components/ui/PageMeta';
import { getRealtimeOpenStatus } from '../../utils/formatters';
import { sanitizeGoogleMapsSrc, sanitizeSafeHttpUrl } from '../../shared/validation';
import { DEFAULT_MAPS_EMBED_URL } from '../../data/seedData';
import { buildBreadcrumbSchema, buildCoffeeShopSchema } from '../../utils/seo';
import {
  REVEAL_VIEWPORT,
  fadeInVariants,
  heroTextVariants,
  sectionStaggerVariants,
  staggerItemVariants,
} from '../../utils/motion';

export const KontakPage: React.FC = () => {
  const { db } = useKopung();
  const s = db.settings;
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const safeMapsDirect =
    sanitizeSafeHttpUrl(s.mapsDirectUrl) ||
    'https://maps.google.com/?q=Kedai+Kopi+Kopung';
  const safeIgUrl =
    sanitizeSafeHttpUrl(s.instagramUrl) || 'https://instagram.com/kedai.kopung';
  const safeMapsEmbed = sanitizeGoogleMapsSrc(
    s.mapsEmbedUrl,
    DEFAULT_MAPS_EMBED_URL
  );

  const liveStatus = getRealtimeOpenStatus(s.jamOperasional, now);
  const todayKey = liveStatus.todayKey;
  const openHour = s.jamOperasional.find((h) => h.buka)?.jamBuka || '17.00';
  const closeHour = s.jamOperasional.find((h) => h.buka)?.jamTutup || '23.30';

  const kontakStructuredData = useMemo(
    () => [
      buildCoffeeShopSchema(s),
      buildBreadcrumbSchema([
        { name: 'Beranda', path: '/' },
        { name: 'Kontak', path: '/kontak' },
      ]),
    ],
    [s]
  );

  return (
    <>
      <PageMeta
        title={`Kontak & Lokasi — ${s.namaKedai}`}
        description={`Lokasi ${s.namaKedai} di ${s.alamat}. Buka setiap hari ${openHour} – ${closeHour} WIB.`}
        canonicalPath="/kontak"
        structuredData={kontakStructuredData}
      />

      {/* Header */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-7 sm:pt-16 pb-5 sm:pb-12">
        <motion.div
          variants={heroTextVariants}
          initial="hidden"
          animate="visible"
        >
          <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#7F93FF]">
            Kontak &amp; Lokasi
          </span>
          <h1 className="font-heading mt-2.5 sm:mt-4 mb-0 text-[36px] sm:text-[68px] lg:text-[80px] font-bold leading-[1.03] sm:leading-none tracking-[-0.03em] text-white">
            Datang,{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              ngopi.
            </span>
          </h1>
        </motion.div>
      </section>

      {/* Main 2 Columns */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pb-12 sm:pb-20 grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
        {/* Left Info Cards */}
        <motion.div
          variants={sectionStaggerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={REVEAL_VIEWPORT}
          className="flex flex-col gap-3.5 sm:gap-5"
        >
          {/* Address Card */}
          <motion.div
            variants={staggerItemVariants}
            className="bg-[#1B2C57] rounded-[22px] sm:rounded-[28px] p-5 sm:p-8 border border-white/10 shadow-xl"
          >
            <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#D8C2A9]">
              Alamat
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold mt-2.5 sm:mt-3.5 mb-1.5 sm:mb-2 text-white">
              {s.julukanLokasi}
            </h2>
            <p className="m-0 text-[#D4DCF5] leading-relaxed text-[15px] whitespace-pre-line">
              {s.alamat}
            </p>
            <a
              href={safeMapsDirect}
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white text-[#111218] font-medium text-[15px] mt-5 hover:scale-105 transition-transform"
            >
              Buka di Maps
            </a>
          </motion.div>

          {/* Operating Hours Card */}
          <motion.div
            variants={staggerItemVariants}
            className="bg-[#152246] rounded-[22px] sm:rounded-[28px] p-5 sm:p-8 border border-white/10"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-heading font-semibold text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
                Jam operasional
              </span>
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-2 text-xs text-white/90 bg-white/6 border border-white/10 px-3 py-1 rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    liveStatus.isOpen
                      ? 'bg-[#4ADE80] animate-pulse-dot'
                      : 'bg-[#94A3B8]'
                  }`}
                />
                {liveStatus.label}
              </span>
            </div>
            <div className="mt-4">
              {s.jamOperasional.map((item) => {
                const isToday = item.hari === todayKey;
                return (
                  <div
                    key={item.hari}
                    className={`flex justify-between py-2.5 border-b border-white/10 last:border-b-0 text-sm tabular-nums ${
                      isToday
                        ? 'text-[#D8C2A9] font-semibold'
                        : 'text-[#C9D0FF]'
                    }`}
                  >
                    <span>
                      {item.label}
                      {isToday ? ' (hari ini)' : ''}
                    </span>
                    <span>
                      {item.buka ? `${item.jamBuka} – ${item.jamTutup}` : 'Libur'}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Social Media Card (Instagram only, no WhatsApp) */}
          <motion.div
            variants={staggerItemVariants}
            className="bg-[#152246] rounded-[22px] sm:rounded-[28px] p-5 sm:p-8 border border-white/10"
          >
            <span className="font-heading font-semibold text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
              Media sosial
            </span>
            <div className="mt-4">
              <div className="font-heading font-semibold text-[11px] tracking-[0.2em] uppercase text-[#D8C2A9]">
                Instagram
              </div>
              <a
                href={safeIgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-1.5 text-base text-white hover:text-[#D8C2A9] transition-colors"
              >
                {s.instagram}
              </a>
            </div>
          </motion.div>
        </motion.div>

        {/* Right Google Maps Embed */}
        <motion.div
          variants={fadeInVariants}
          initial="hidden"
          whileInView="visible"
          viewport={REVEAL_VIEWPORT}
          className="relative rounded-[22px] sm:rounded-[28px] overflow-hidden min-h-[300px] sm:min-h-[420px] lg:min-h-[680px] bg-[#152246] border border-white/10"
        >
          <iframe
            title={`Peta lokasi ${s.namaKedai}`}
            src={safeMapsEmbed}
            className="w-full h-full min-h-[300px] sm:min-h-[420px] lg:min-h-[680px] border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />

          <div className="absolute left-3 bottom-3 right-3 sm:left-5 sm:bottom-5 sm:right-auto bg-white text-[#111218] rounded-[14px] sm:rounded-[18px] px-4 py-3 sm:px-5 sm:py-4 shadow-xl pointer-events-none">
            <b className="font-heading text-sm sm:text-base block">{s.namaKedai}</b>
            <div className="text-xs sm:text-[13px] text-[#4a4d5c] mt-0.5 sm:mt-1">
              Buka setiap hari {openHour} – {closeHour} WIB
            </div>
          </div>
        </motion.div>
      </section>

      {/* Instagram Strip */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pb-14 sm:pb-24">
        <div className="flex flex-wrap justify-between items-end gap-3 mb-5 sm:mb-7">
          <h2 className="font-heading m-0 text-xl sm:text-4xl font-bold text-white">
            Ikuti{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              {s.instagram}
            </span>
          </h2>
          <a
            href={safeIgUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading text-xs sm:text-sm text-white hover:text-[#D8C2A9] transition-colors"
          >
            Buka Instagram →
          </a>
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
          {db.instagramTiles.map((tile) => (
            <a
              key={tile.id}
              href={sanitizeSafeHttpUrl(tile.url || '') || safeIgUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${tile.label} di Instagram ${s.instagram}`}
              style={{ backgroundColor: tile.bg }}
              className="aspect-square rounded-[20px] overflow-hidden relative group border border-white/10 shadow-md transition-transform duration-300 hover:-translate-y-1.5 flex items-end"
            >
              {tile.foto ? (
                <>
                  <img
                    src={tile.foto}
                    alt={`${tile.label} — ${s.namaKedai}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                  />
                  <div className="relative z-10 w-full bg-gradient-to-t from-[#0E1736]/88 via-[#0E1736]/35 to-transparent p-3 pt-8">
                    <span className="font-heading text-[10px] tracking-[0.12em] uppercase text-[#F7F1E8] block truncate">
                      {tile.label}
                    </span>
                  </div>
                </>
              ) : (
                <span
                  className={`font-heading text-[10px] tracking-[0.12em] uppercase p-3 opacity-80 group-hover:opacity-100 transition-opacity ${
                    tile.bg === '#2B3FC0' ||
                    tile.bg === '#1B2C57' ||
                    tile.bg === '#0E1736' ||
                    tile.bg === '#050818'
                      ? 'text-white'
                      : 'text-[#111218]'
                  }`}
                >
                  {tile.label}
                </span>
              )}
            </a>
          ))}
        </div>
      </section>
    </>
  );
};
