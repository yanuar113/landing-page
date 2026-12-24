import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useKopung } from '../context/KopungContext';
import { LogoMark } from './LogoMark';
import { getRealtimeOpenStatus } from '../utils/formatters';
import { prefetchRoute } from '../utils/routePreload';

const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/menu', label: 'Menu' },
  { to: '/tentang', label: 'Tentang' },
  { to: '/kontak', label: 'Kontak' },
];

export const Navbar: React.FC = () => {
  const { db } = useKopung();
  const { pathname, search } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Automatically close mobile drawer when navigating (including browser Back/Forward)
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = window.setInterval(tick, 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const status = getRealtimeOpenStatus(db.settings.jamOperasional, now);

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-[#0E1736]/90 border-b border-[#8EA0D8]/15">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-2.5 sm:py-3.5 flex items-center justify-between gap-2.5 sm:gap-4">
        <Link
          to="/"
          aria-label={`Beranda ${db.settings.namaKedai}`}
          className="flex items-center gap-2.5 shrink-0 focus-visible:outline-2 focus-visible:outline-[#7F93FF] rounded-lg"
        >
          <LogoMark size="md" />
        </Link>

        {/* Desktop Pill Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 font-heading text-sm bg-[#1B2C57]/60 backdrop-blur-md px-7 py-3 rounded-full border border-white/12"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onMouseEnter={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              onTouchStart={() => prefetchRoute(item.to)}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                  isActive
                    ? 'text-[#D8C2A9] border-b-2 border-[#D8C2A9]'
                    : 'text-white/90 hover:text-[#D8C2A9]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Real-time Status Badge (WIB) + Mobile Hamburger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            role="status"
            aria-live="polite"
            title={`${status.label} · Sekarang ${status.wibTime}`}
            className={`flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-[13px] whitespace-nowrap px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full border transition-colors ${
              status.isOpen
                ? 'bg-[#133829]/75 border-[#4ADE80]/30 text-[#E7FCEB]'
                : 'bg-[#1B2C57]/70 border-white/15 text-[#C2CBE8]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${
                status.isOpen
                  ? 'bg-[#4ADE80] animate-pulse-dot'
                  : 'bg-[#94A3B8]'
              }`}
            />
            <span className="hidden sm:inline font-medium">
              {status.label}{' '}
              <span className="opacity-70 font-normal">WIB</span>
            </span>
            <span className="sm:hidden font-medium">{status.shortLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden w-9 h-9 rounded-full bg-[#1B2C57]/85 border border-white/15 flex items-center justify-center text-white hover:bg-[#1B2C57] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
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
            className="md:hidden overflow-hidden bg-[#131F44]/96 backdrop-blur-lg border-t border-white/10"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onMouseEnter={() => prefetchRoute(item.to)}
                  onFocus={() => prefetchRoute(item.to)}
                  onTouchStart={() => prefetchRoute(item.to)}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `font-heading px-4 py-3 rounded-xl text-base transition-colors ${
                      isActive
                        ? 'bg-[#3B54FF] text-white font-semibold'
                        : 'text-[#C2CBE8] hover:bg-white/5 hover:text-white'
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
