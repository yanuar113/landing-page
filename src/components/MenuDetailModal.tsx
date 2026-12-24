import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MenuItem } from '../types/kopung';
import { formatRupiah } from '../utils/formatters';
import { REVEAL_EASE } from '../utils/motion';
import { MenuIllustration } from './MenuIllustration';
import { useModalFocusTrap } from '../hooks/useModalFocusTrap';

interface MenuDetailModalProps {
  menu: MenuItem | null;
  allMenus: MenuItem[];
  getCategoryName: (kategoriId: string) => string;
  getCategoryNote: (kategoriId: string) => string;
  onSelectMenu: (menu: MenuItem) => void;
  onClose: () => void;
}

export const MenuDetailModal: React.FC<MenuDetailModalProps> = ({
  menu,
  allMenus,
  getCategoryName,
  getCategoryNote,
  onSelectMenu,
  onClose,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    axis: 'none' | 'x' | 'y';
  } | null>(null);

  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  useModalFocusTrap(Boolean(menu), modalRef, onClose, closeBtnRef);

  const idx = menu ? allMenus.findIndex((m) => m.id === menu.id) : -1;
  const prevMenu =
    idx >= 0 && allMenus.length > 1
      ? allMenus[(idx - 1 + allMenus.length) % allMenus.length]
      : null;
  const nextMenu =
    idx >= 0 && allMenus.length > 1
      ? allMenus[(idx + 1) % allMenus.length]
      : null;

  const goPrev = useCallback(() => {
    if (!prevMenu) return;
    setSwipeDir(-1);
    onSelectMenu(prevMenu);
  }, [prevMenu, onSelectMenu]);

  const goNext = useCallback(() => {
    if (!nextMenu) return;
    setSwipeDir(1);
    onSelectMenu(nextMenu);
  }, [nextMenu, onSelectMenu]);

  // Reset transient drag state when menu changes
  useEffect(() => {
    setDragOffsetX(0);
    touchStateRef.current = null;
  }, [menu?.id]);

  // Prevent background scroll while modal is open
  useEffect(() => {
    if (!menu) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [menu]);

  // Allow keyboard left/right navigation between menus
  useEffect(() => {
    if (!menu || (!prevMenu && !nextMenu)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && prevMenu) {
        goPrev();
      } else if (e.key === 'ArrowRight' && nextMenu) {
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menu, prevMenu, nextMenu, goPrev, goNext]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((!prevMenu && !nextMenu) || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStateRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      lastX: t.clientX,
      axis: 'none',
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const state = touchStateRef.current;
    if (!state || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - state.startX;
    const dy = t.clientY - state.startY;
    state.lastX = t.clientX;

    if (state.axis === 'none') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      state.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
    }

    if (state.axis === 'x') {
      // Gentle visual resistance while dragging horizontally
      setDragOffsetX(Math.max(-44, Math.min(44, dx * 0.28)));
    }
  };

  const handleTouchEnd = () => {
    const state = touchStateRef.current;
    touchStateRef.current = null;
    setDragOffsetX(0);
    if (!state || state.axis !== 'x') return;

    const dx = state.lastX - state.startX;
    const SWIPE_THRESHOLD = 52;
    if (dx <= -SWIPE_THRESHOLD && nextMenu) {
      goNext();
    } else if (dx >= SWIPE_THRESHOLD && prevMenu) {
      goPrev();
    }
  };

  const handleTouchCancel = () => {
    touchStateRef.current = null;
    setDragOffsetX(0);
  };

  const categoryNote = menu ? getCategoryNote(menu.kategoriId) : '';
  const hasPhoto = Boolean(menu?.foto);
  const fallbackBg = menu?.warnaLatar || '#1B2C57';
  const isDarkFallback =
    fallbackBg === '#2B3FC0' ||
    fallbackBg === '#1B2C57' ||
    fallbackBg === '#0E1736';

  return (
    <AnimatePresence>
      {menu && (
        <div
          className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-menu-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: REVEAL_EASE }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0E1736]/80 backdrop-blur-xs"
          />

          <motion.div
            ref={modalRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, x: dragOffsetX, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 0, y: 18, scale: 0.98 }}
            transition={
              dragOffsetX !== 0
                ? { duration: 0 }
                : { duration: 0.26, ease: REVEAL_EASE }
            }
            className="relative z-10 w-full max-w-[900px] max-h-[90dvh] sm:max-h-[86vh] bg-white text-[#111218] rounded-t-[26px] sm:rounded-[30px] overflow-hidden flex flex-col md:grid md:grid-cols-[1.02fr_1fr] shadow-2xl touch-pan-y"
          >
            {/* Mobile drag handle indicator */}
            <div
              aria-hidden="true"
              className="md:hidden absolute top-2 left-1/2 -translate-x-1/2 z-20 w-10 h-1 rounded-full bg-white/70 shadow-xs pointer-events-none"
            />

            {/* Close button */}
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup detail menu"
              className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 backdrop-blur-xs text-[#111218] shadow-md flex items-center justify-center hover:bg-[#EEF0FB] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3B54FF]"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Left Visual Panel */}
            <div
              style={!hasPhoto ? { backgroundColor: fallbackBg } : undefined}
              className="relative shrink-0 h-[230px] sm:h-[300px] md:h-auto md:min-h-[480px] w-full bg-[#152246] overflow-hidden flex items-center justify-center"
            >
              {menu.badge && (
                <span className="font-heading absolute left-4 top-4 z-20 bg-white/95 backdrop-blur-xs text-[#111218] text-[11px] sm:text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                  {menu.badge}
                </span>
              )}

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={menu.id}
                  initial={{ opacity: 0, x: swipeDir * 24, scale: 1.02 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: swipeDir * -20 }}
                  transition={{ duration: 0.22, ease: REVEAL_EASE }}
                  className="w-full h-full flex items-center justify-center"
                >
                  {menu.foto ? (
                    <img
                      src={menu.foto}
                      alt={menu.nama}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="scale-[0.85] sm:scale-100">
                      <MenuIllustration
                        kind={menu.ilustrasi}
                        categoryId={menu.kategoriId}
                        onDarkBg={isDarkFallback}
                        size={260}
                        className="w-[190px] h-[190px] sm:w-[250px] sm:h-[250px]"
                      />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {(prevMenu || nextMenu) && (
                <div
                  aria-hidden="true"
                  className="md:hidden pointer-events-none absolute bottom-2.5 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-[#0E1736]/60 backdrop-blur-xs px-2.5 py-1 text-[10px] font-heading tracking-[0.06em] text-white/90"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>Geser</span>
                  <ChevronRight className="w-3 h-3" />
                </div>
              )}
            </div>

            {/* Right Info Panel */}
            <div className="flex-1 min-h-0 flex flex-col bg-white">
              {/* Scrollable details */}
              <div className="flex-1 overflow-y-auto scrollbar-none px-5 pt-5 pb-4 sm:px-8 sm:pt-8 sm:pb-6 md:px-9 md:pt-10">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={menu.id}
                    initial={{ opacity: 0, x: swipeDir * 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: swipeDir * -10 }}
                    transition={{ duration: 0.2, ease: REVEAL_EASE }}
                  >
                    <div className="flex items-center justify-between gap-2 pr-0 md:pr-9">
                      <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#2B3FC0]">
                        {getCategoryName(menu.kategoriId)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111218] shrink-0">
                        <span
                          aria-hidden="true"
                          className={`w-2 h-2 rounded-full ${
                            menu.tersedia ? 'bg-[#2FA866]' : 'bg-[#C73030]'
                          }`}
                        />
                        {menu.tersedia ? 'Tersedia' : 'Habis'}
                      </span>
                    </div>

                    <h2
                      id="detail-menu-title"
                      className="font-heading mt-2 mb-1 text-[26px] sm:text-[34px] lg:text-[38px] font-bold tracking-[-0.02em] leading-[1.12] text-[#111218]"
                    >
                      {menu.nama}
                    </h2>

                    <div className="font-heading text-xl sm:text-2xl font-bold text-[#2B3FC0] tabular-nums">
                      {formatRupiah(menu.harga)}
                    </div>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#4a4d5c] mt-4 mb-0">
                      {menu.deskripsi}
                    </p>

                    {menu.varian.length > 0 && (
                      <div className="mt-5">
                        <div className="font-heading font-semibold text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[#6b7094] mb-2">
                          Pilihan varian
                        </div>
                        <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                          {menu.varian.map((v) => (
                            <span
                              key={v}
                              className="border border-[#D3D8F3] bg-[#F7F8FD] text-[#2B3FC0] text-xs sm:text-[13px] px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full"
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-5 rounded-2xl bg-[#F4F6FD] border border-[#E3E6F7] px-4 py-3 text-xs sm:text-[13px] text-[#4a4d5c] space-y-1">
                      <div className="font-medium text-[#111218]">
                        Pesan langsung di kasir
                      </div>
                      {categoryNote && <p className="m-0 leading-relaxed">{categoryNote}</p>}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Pinned Symmetric Prev / Next Navigation */}
              {(prevMenu || nextMenu) && (
                <div className="shrink-0 px-4 py-3 sm:px-8 sm:py-4 md:px-9 border-t border-[#E6E9F8] bg-white grid grid-cols-2 gap-2.5 sm:gap-3">
                  {prevMenu ? (
                    <button
                      type="button"
                      onClick={goPrev}
                      className="group flex items-center gap-2 rounded-xl border border-[#E3E6F7] px-3 py-2.5 text-left hover:border-[#3B54FF]/40 hover:bg-[#F7F8FD] transition-colors cursor-pointer min-w-0"
                    >
                      <ChevronLeft
                        aria-hidden="true"
                        className="w-4 h-4 text-[#6b7094] group-hover:text-[#2B3FC0] shrink-0 transition-colors"
                      />
                      <span className="min-w-0">
                        <span className="block text-[10px] uppercase tracking-[0.12em] text-[#6b7094] font-heading">
                          Sebelumnya
                        </span>
                        <span className="block text-xs sm:text-[13px] font-semibold text-[#111218] group-hover:text-[#2B3FC0] truncate font-heading">
                          {prevMenu.nama}
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextMenu ? (
                    <button
                      type="button"
                      onClick={goNext}
                      className="group flex items-center justify-end gap-2 rounded-xl border border-[#E3E6F7] px-3 py-2.5 text-right hover:border-[#3B54FF]/40 hover:bg-[#F7F8FD] transition-colors cursor-pointer min-w-0"
                    >
                      <span className="min-w-0">
                        <span className="block text-[10px] uppercase tracking-[0.12em] text-[#6b7094] font-heading">
                          Berikutnya
                        </span>
                        <span className="block text-xs sm:text-[13px] font-semibold text-[#111218] group-hover:text-[#2B3FC0] truncate font-heading">
                          {nextMenu.nama}
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="w-4 h-4 text-[#6b7094] group-hover:text-[#2B3FC0] shrink-0 transition-colors"
                      />
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
