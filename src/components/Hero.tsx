import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../context/KopungContext';
import { LogoMark } from './LogoMark';
import { formatRupiah } from '../utils/formatters';
import { MenuItem } from '../types/kopung';

interface HeroProps {
  onSelectMenu?: (menu: MenuItem) => void;
}

export const Hero: React.FC<HeroProps> = ({ onSelectMenu }) => {
  const { db, sortedMenus } = useKopung();
  const s = db.settings;

  const kopiSusu =
    sortedMenus.find((m) => m.id === 'kopi-susu') ||
    sortedMenus.find((m) => m.featured) ||
    sortedMenus[0];

  const matchaLatte =
    sortedMenus.find((m) => m.id === 'matcha-latte') ||
    sortedMenus.find((m) => m.id !== kopiSusu?.id && m.featured) ||
    sortedMenus[1];

  return (
    <section className="max-w-[1280px] mx-auto px-5 sm:px-10 pt-10 sm:pt-14 pb-16 sm:pb-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-8 items-center">
      {/* Left column */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF] block">
          {s.heroLabel}
        </span>

        <h1 className="font-heading mt-5 text-[46px] sm:text-[64px] lg:text-[78px] leading-[0.98] font-bold tracking-[-0.03em] text-white text-balance">
          {s.heroHeadlinePrefix}
          <br />
          <span className="font-editorial font-normal text-[#7F93FF]">
            {s.heroHeadlineItalic}
          </span>
          <br />
          {s.heroHeadlineSuffix}
        </h1>

        <p className="mt-7 mb-9 text-base sm:text-lg leading-relaxed text-[#AAB0D6] max-w-[460px]">
          {s.heroSubjudul}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/menu"
            className="font-heading inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#3B54FF] text-white font-medium text-[15px] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F93FF]"
          >
            {s.heroTombolUtama}
          </Link>
          <Link
            to="/kontak"
            className="font-heading inline-flex items-center justify-center px-7 py-3.5 rounded-full border border-white/30 text-white font-medium text-[15px] hover:bg-white/10 transition-all hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F93FF]"
          >
            {s.heroTombolSekunder}
          </Link>
        </div>
      </motion.div>

      {/* Right column: Logo Circle + Checkerboard + Rotating Text + Floating Cards */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.75, delay: 0.1, ease: [0.2, 0.7, 0.2, 1] }}
        className="relative h-[400px] sm:h-[490px] lg:h-[520px] flex items-center justify-center"
      >
        {/* Checkerboard Circle */}
        <div
          aria-hidden="true"
          className="absolute inset-6 sm:inset-10 rounded-full bg-checker-hero opacity-55"
        />

        {/* Circular Rotating Text */}
        <svg
          viewBox="0 0 400 400"
          className="absolute w-[330px] h-[330px] sm:w-[420px] sm:h-[420px] lg:w-[440px] lg:h-[440px] animate-kopung-spin pointer-events-none"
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
              OPEN DAILY • 17.00 — 23.30 • KEDAI KOPI KOPUNG • TITIK KUMPUL •
            </textPath>
          </text>
        </svg>

        {/* Blue Center Circle with Cream Logo */}
        <div className="relative z-10 w-[195px] h-[195px] sm:w-[240px] sm:h-[240px] rounded-full bg-[#2B3FC0] border border-white/20 flex items-center justify-center shadow-2xl">
          <LogoMark size="xl" className="scale-90 sm:scale-100" />
        </div>

        {/* Floating Card 1 */}
        {kopiSusu && (
          <button
            type="button"
            onClick={() => onSelectMenu?.(kopiSusu)}
            style={{ '--note-rotate': '-6deg' } as React.CSSProperties}
            className="animate-kopung-float absolute left-1 sm:left-2 top-8 sm:top-16 z-20 bg-white text-[#111218] px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl shadow-xl text-left cursor-pointer hover:scale-105 transition-transform"
          >
            <div className="font-heading text-[10px] tracking-[0.2em] uppercase text-[#2B3FC0] font-semibold">
              {kopiSusu.badge || 'Best seller'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <b className="font-heading text-sm sm:text-base">{kopiSusu.nama}</b>
              <span className="text-xs sm:text-[13px] text-[#4a4d5c] tabular-nums">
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
                '--note-rotate': '5deg',
                animationDelay: '-3s',
              } as React.CSSProperties
            }
            className="animate-kopung-float absolute right-1 sm:right-2 bottom-8 sm:bottom-14 z-20 bg-[#D6F2E4] text-[#111218] px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl shadow-xl text-left cursor-pointer hover:scale-105 transition-transform"
          >
            <div className="font-heading text-[10px] tracking-[0.2em] uppercase text-[#1d6b4a] font-semibold">
              {matchaLatte.badge || 'Favorit'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <b className="font-heading text-sm sm:text-base">{matchaLatte.nama}</b>
              <span className="text-xs sm:text-[13px] text-[#354b40] tabular-nums">
                {formatRupiah(matchaLatte.harga)}
              </span>
            </div>
          </button>
        )}
      </motion.div>
    </section>
  );
};
