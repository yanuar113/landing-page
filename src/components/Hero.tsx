import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../context/KopungContext';
import { LogoMark } from './LogoMark';
import { formatRupiah } from '../utils/formatters';
import { fadeInVariants, heroTextVariants } from '../utils/motion';
import { MenuItem } from '../types/kopung';

interface HeroProps {
  onSelectMenu?: (menu: MenuItem) => void;
}

export const Hero: React.FC<HeroProps> = ({ onSelectMenu }) => {
  const { db, sortedMenus } = useKopung();
  const s = db.settings;

  const firstOpenDay = s.jamOperasional.find((h) => h.buka);
  const openHour = firstOpenDay?.jamBuka || '17.00';
  const closeHour = firstOpenDay?.jamTutup || '23.30';
  const ringText = `OPEN DAILY • ${openHour} — ${closeHour} • ${s.namaKedai.toUpperCase()} • ${s.tagline.toUpperCase()} •`;

  const kopiSusu =
    sortedMenus.find((m) => m.id === 'kopi-susu') ||
    sortedMenus.find((m) => m.featured) ||
    sortedMenus[0];

  const matchaLatte =
    sortedMenus.find((m) => m.id === 'matcha-latte') ||
    sortedMenus.find((m) => m.id !== kopiSusu?.id && m.featured) ||
    sortedMenus[1];

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-6 sm:pt-14 pb-10 sm:pb-20 grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10 lg:gap-8 items-center">
      {/* Left column */}
      <motion.div
        variants={heroTextVariants}
        initial="hidden"
        animate="visible"
      >
        <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#7F93FF] block">
          {s.heroLabel}
        </span>

        <h1 className="font-heading mt-3 sm:mt-5 text-[38px] sm:text-[64px] lg:text-[78px] leading-[1] sm:leading-[0.98] font-bold tracking-[-0.03em] text-white text-balance">
          {s.heroHeadlinePrefix}
          <br />
          <span className="font-editorial font-normal text-[#7F93FF]">
            {s.heroHeadlineItalic}
          </span>
          <br />
          {s.heroHeadlineSuffix}
        </h1>

        <p className="mt-4 mb-6 sm:mt-7 sm:mb-9 text-[15px] sm:text-lg leading-relaxed text-[#AAB0D6] max-w-[460px]">
          {s.heroSubjudul}
        </p>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            to="/menu"
            className="font-heading inline-flex items-center justify-center px-4 py-3 sm:px-7 sm:py-3.5 rounded-full bg-[#3B54FF] text-white font-medium text-sm sm:text-[15px] whitespace-nowrap transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F93FF]"
          >
            {s.heroTombolUtama}
          </Link>
          <Link
            to="/kontak"
            className="font-heading inline-flex items-center justify-center px-4 py-3 sm:px-7 sm:py-3.5 rounded-full border border-white/30 text-white font-medium text-sm sm:text-[15px] whitespace-nowrap hover:bg-white/10 transition-all hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F93FF]"
          >
            {s.heroTombolSekunder}
          </Link>
        </div>
      </motion.div>

      {/* Right column: Logo Circle + Checkerboard + Rotating Text + Floating Cards */}
      <motion.div
        variants={fadeInVariants}
        initial="hidden"
        animate="visible"
        className="relative h-[300px] sm:h-[490px] lg:h-[520px] flex items-center justify-center"
      >
        {/* Checkerboard Circle */}
        <div
          aria-hidden="true"
          className="absolute inset-4 sm:inset-10 rounded-full bg-checker-hero opacity-55"
        />

        {/* Circular Rotating Text */}
        <svg
          viewBox="0 0 400 400"
          className="absolute w-[256px] h-[256px] sm:w-[420px] sm:h-[420px] lg:w-[440px] lg:h-[440px] animate-kopung-spin pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <path
              id="kopung-hero-circle"
              d="M200,200 m-170,0 a170,170 0 1,1 340,0 a170,170 0 1,1 -340,0"
            />
          </defs>
          <text
            className="font-heading"
            fontSize="16.5"
            letterSpacing="6.5"
            fill="#FFFFFF"
          >
            <textPath href="#kopung-hero-circle">
              {ringText}
            </textPath>
          </text>
        </svg>

        {/* Center Circle with Uploaded Logo */}
        <div className="relative z-10 w-[150px] h-[150px] sm:w-[240px] sm:h-[240px] rounded-full bg-[#1B2C57] border border-white/20 overflow-hidden flex items-center justify-center shadow-2xl">
          <LogoMark variant="fill" />
        </div>

        {/* Floating Card 1 */}
        {kopiSusu && (
          <button
            type="button"
            onClick={() => onSelectMenu?.(kopiSusu)}
            style={{ '--note-rotate': '-5deg' } as React.CSSProperties}
            className="group animate-kopung-float absolute left-0 sm:left-2 top-3 sm:top-16 z-20 bg-white text-[#111218] px-3 py-2 sm:px-5 sm:py-3.5 rounded-xl sm:rounded-2xl shadow-xl ring-1 ring-transparent text-left cursor-pointer transition-[transform,box-shadow,ring-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:shadow-[0_20px_40px_rgba(14,23,54,0.45)] hover:ring-[#D8C2A9]/70"
          >
            <div className="font-heading text-[9px] sm:text-[10px] tracking-[0.18em] sm:tracking-[0.2em] uppercase text-[#2B3FC0] font-semibold transition-colors duration-300 group-hover:text-[#6F4E37]">
              {kopiSusu.badge || 'Best seller'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 sm:gap-2">
              <b className="font-heading text-xs sm:text-base transition-colors duration-300 group-hover:text-[#2B3FC0]">
                {kopiSusu.nama}
              </b>
              <span className="inline-block text-[11px] sm:text-[13px] font-medium text-[#4a4d5c] tabular-nums transition-all duration-300 ease-out group-hover:text-[#3B2314] group-hover:scale-105 group-hover:font-semibold">
                {formatRupiah(kopiSusu.harga)}
              </span>
            </div>
          </button>
        )}

        {/* Floating Card 2 */}
        {matchaLatte && (
          <button
            type="button"
            onClick={() => onSelectMenu?.(matchaLatte)}
            style={
              {
                '--note-rotate': '4deg',
                animationDelay: '-3s',
              } as React.CSSProperties
            }
            className="group animate-kopung-float absolute right-0 sm:right-2 bottom-3 sm:bottom-14 z-20 bg-[#D6F2E4] text-[#111218] px-3 py-2 sm:px-5 sm:py-3.5 rounded-xl sm:rounded-2xl shadow-xl ring-1 ring-transparent text-left cursor-pointer transition-[transform,box-shadow,ring-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:shadow-[0_20px_40px_rgba(14,23,54,0.45)] hover:ring-[#1d6b4a]/35"
          >
            <div className="font-heading text-[9px] sm:text-[10px] tracking-[0.18em] sm:tracking-[0.2em] uppercase text-[#1d6b4a] font-semibold transition-colors duration-300 group-hover:text-[#114f36]">
              {matchaLatte.badge || 'Favorit'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 sm:gap-2">
              <b className="font-heading text-xs sm:text-base transition-colors duration-300 group-hover:text-[#114f36]">
                {matchaLatte.nama}
              </b>
              <span className="inline-block text-[11px] sm:text-[13px] font-medium text-[#354b40] tabular-nums transition-all duration-300 ease-out group-hover:text-[#0f3d29] group-hover:scale-105 group-hover:font-semibold">
                {formatRupiah(matchaLatte.harga)}
              </span>
            </div>
          </button>
        )}
      </motion.div>
    </section>
  );
};
