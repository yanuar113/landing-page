import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Coffee } from 'lucide-react';
import { prefetchRoute } from '../utils/routePreload';

export const FloatingMenuPaper: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isMenuPage = pathname === '/menu';
  const isHomePage = pathname === '/';

  const [visible, setVisible] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [showPulse, setShowPulse] = useState(false);
  const hasNudgedRef = useRef(false);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setPulling(false);
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }

    if (isMenuPage) {
      setVisible(false);
      return;
    }

    let rafId: number | null = null;

    const getThreshold = () => {
      if (isHomePage) {
        const heroEl = document.querySelector('main section');
        if (heroEl) {
          const heroHeight = heroEl.getBoundingClientRect().height;
          if (heroHeight > 180) {
            return Math.max(240, heroHeight * 0.72);
          }
        }
        return Math.min(520, Math.max(280, window.innerHeight * 0.72));
      }
      return 220;
    };

    const update = () => {
      rafId = null;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      setVisible(scrollTop > getThreshold());
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [pathname, isHomePage, isMenuPage]);

  useEffect(() => {
    if (!visible || hasNudgedRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      hasNudgedRef.current = true;
      return;
    }

    const startTimer = window.setTimeout(() => {
      hasNudgedRef.current = true;
      setShowPulse(true);
    }, 550);
    const stopTimer = window.setTimeout(() => {
      setShowPulse(false);
    }, 2400);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(stopTimer);
    };
  }, [visible]);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    if (pulling) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    void prefetchRoute('/menu');

    if (prefersReduced) {
      navigate('/menu');
      return;
    }

    setPulling(true);
    navTimerRef.current = window.setTimeout(() => {
      navTimerRef.current = null;
      navigate('/menu');
    }, 220);
  };

  if (isMenuPage) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleClick}
          onMouseEnter={() => prefetchRoute('/menu')}
          onFocus={() => prefetchRoute('/menu')}
          onTouchStart={() => prefetchRoute('/menu')}
          aria-label="Lihat halaman menu"
          title="Lihat Menu Kopung"
          initial={{ x: 88, opacity: 0, rotate: 6 }}
          animate={
            pulling
              ? { x: -24, opacity: 0, rotate: -6, scale: 1.08 }
              : { x: 0, opacity: 1, rotate: -2, scale: 1 }
          }
          exit={{ x: 88, opacity: 0, rotate: 6 }}
          whileHover={pulling ? undefined : { x: -8, rotate: 0, scale: 1.02 }}
          whileTap={{ x: -12, rotate: -3, scale: 0.97 }}
          transition={
            pulling
              ? { duration: 0.22, ease: [0.4, 0, 0.2, 1] }
              : { type: 'spring', stiffness: 300, damping: 24, mass: 0.85 }
          }
          style={{
            background:
              'linear-gradient(155deg, #FFFBF2 0%, #F5EBDD 62%, #E8D6BC 100%)',
          }}
          className="group fixed right-0 bottom-24 sm:bottom-28 z-30 origin-right flex items-center gap-2 pl-2.5 pr-3 sm:pl-3 sm:pr-4 py-2.5 sm:py-3 rounded-l-2xl border border-r-0 border-[#C9B393]/80 text-[#26170F] shadow-[-8px_12px_28px_rgba(0,0,0,0.34)] hover:shadow-[-12px_16px_34px_rgba(0,0,0,0.42)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8C2A9] select-none"
        >
          {/* One-time soft pulse halo so visitors notice the peeking menu paper */}
          {showPulse && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.55, scale: 0.96 }}
              animate={{ opacity: 0, scale: 1.24 }}
              transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 rounded-l-2xl ring-2 ring-[#D8C2A9]"
            />
          )}

          {/* Subtle hover / focus tooltip label */}
          <span
            aria-hidden="true"
            className="pointer-events-none hidden sm:inline-flex items-center absolute right-full mr-2.5 top-1/2 -translate-y-1/2 translate-x-1.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-200 whitespace-nowrap rounded-full bg-[#1B2C57]/95 border border-[#D8C2A9]/35 px-3 py-1.5 font-heading text-[11px] font-medium tracking-[0.04em] text-[#FFFBF2] shadow-lg"
          >
            Lihat menu
          </span>

          {/* Decorative dashed menu-sheet inner accent */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1.5 left-1.5 right-0 rounded-l-xl border border-r-0 border-dashed border-[#8B633F]/30"
          />

          {/* Subtle corner bookmark ribbon dot */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1.5 left-3.5 w-3.5 h-3 rounded-[2px] bg-[#3B54FF]/90 shadow-xs rotate-[-6deg] transition-transform duration-300 group-hover:rotate-[0deg] group-hover:-translate-y-0.5"
          />

          <div className="relative z-10 flex flex-col items-center gap-1 sm:gap-1.5">
            <Coffee
              aria-hidden="true"
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#6F4E37] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
            />
            <span className="font-heading text-[10px] sm:text-[11px] font-bold tracking-[0.2em] uppercase text-[#26170F] [writing-mode:vertical-rl] rotate-180 leading-none">
              Menu
            </span>
          </div>

          {/* Subtle printed menu card lines peeking on the right side */}
          <div
            aria-hidden="true"
            className="relative z-10 hidden sm:flex flex-col gap-1.5 w-4 py-1 opacity-55 transition-opacity duration-300 group-hover:opacity-85"
          >
            <span className="h-[2px] w-full rounded-full bg-[#6F4E37]/60" />
            <span className="h-[2px] w-3/4 rounded-full bg-[#6F4E37]/45" />
            <span className="h-[2px] w-full rounded-full bg-[#6F4E37]/60" />
            <span className="h-[2px] w-2/3 rounded-full bg-[#6F4E37]/40" />
            <span className="h-[2px] w-5/6 rounded-full bg-[#3B54FF]/50" />
          </div>
        </motion.button>
      )}
    </AnimatePresence>
  );
};
