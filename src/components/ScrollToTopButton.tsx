import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';

const SHOW_AFTER_PX = 280;
const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const ScrollToTopButton: React.FC = () => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setVisible(scrollTop > SHOW_AFTER_PX);
      setProgress(Math.max(0, Math.min(1, scrollTop / maxScroll)));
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
  }, [pathname]);

  const handleClick = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: (prefersReduced ? 'instant' : 'smooth') as ScrollBehavior,
    });
  };

  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleClick}
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          initial={{ opacity: 0, scale: 0.72, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.72, y: 14 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={`group fixed bottom-5 right-4 sm:bottom-7 sm:right-6 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer backdrop-blur-md transition-[transform,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8C2A9] ${
            isAdmin
              ? 'bg-[#3B2314]/95 text-[#F5EBDD] shadow-[0_10px_28px_rgba(59,35,20,0.28)] hover:bg-[#2A170D] hover:shadow-[0_14px_32px_rgba(59,35,20,0.38)]'
              : 'bg-[#26170F]/92 text-[#F5EBDD] shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:bg-[#3B2314] hover:shadow-[0_14px_32px_rgba(216,194,169,0.24)]'
          }`}
        >
          {/* Circular coffee progress ring */}
          <svg
            viewBox="0 0 44 44"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          >
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="2.2"
              className={
                isAdmin ? 'stroke-[#F5EBDD]/18' : 'stroke-[#D8C2A9]/22'
              }
            />
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="2.2"
              strokeLinecap="round"
              stroke={isAdmin ? '#D8C2A9' : '#D8C2A9'}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-150 ease-out"
            />
          </svg>

          <ArrowUp
            aria-hidden="true"
            className="relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#F5EBDD] transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
