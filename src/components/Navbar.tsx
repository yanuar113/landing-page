import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useKopung } from '../context/KopungContext';
import { LogoMark } from './LogoMark';
import { getTodayDayKey } from '../utils/formatters';

const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/menu', label: 'Menu' },
  { to: '/tentang', label: 'Tentang' },
  { to: '/kontak', label: 'Kontak' },
];

export const Navbar: React.FC = () => {
  const { db } = useKopung();
  const [mobileOpen, setMobileOpen] = useState(false);

  const todayKey = getTodayDayKey();
  const todayHours = db.settings.jamOperasional.find((h) => h.hari === todayKey);
  const statusText = todayHours?.buka
    ? `Buka ${todayHours.jamBuka} – ${todayHours.jamTutup}`
    : 'Hari ini tutup';
  const isOpenToday = todayHours?.buka ?? true;

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-[#0A0F2E]/80 border-b border-white/5">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-10 py-3.5 flex items-center justify-between gap-4">
        <Link
          to="/"
          aria-label={`Beranda ${db.settings.namaKedai}`}
          className="flex items-center gap-3 shrink-0 focus-visible:outline-2 focus-visible:outline-[#7F93FF] rounded-lg"
        >
          <LogoMark size="md" />
        </Link>

        {/* Desktop Pill Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 font-heading text-sm bg-white/10 backdrop-blur-md px-7 py-3 rounded-full border border-white/12"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                  isActive
                    ? 'text-[#7F93FF] border-b-2 border-[#7F93FF]'
                    : 'text-white/90 hover:text-[#7F93FF]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Status Buka + Mobile Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5 text-xs sm:text-[13px] text-white/90 whitespace-nowrap">
            <span
              aria-hidden="true"
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isOpenToday ? 'bg-[#4ADE80] animate-pulse-dot' : 'bg-[#AAB0D6]'
              }`}
            />
            <span>{statusText}</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            aria-label="Navigasi mobile"
            className="md:hidden overflow-hidden bg-[#11173F] border-t border-white/10"
          >
            <div className="px-5 py-4 flex flex-col gap-1.5">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `font-heading px-4 py-3 rounded-xl text-base transition-colors ${
                      isActive
                        ? 'bg-[#3B54FF] text-white font-semibold'
                        : 'text-[#AAB0D6] hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
