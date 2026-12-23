import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { MenuItem } from '../types/kopung';
import { formatRupiah } from '../utils/formatters';
import { MenuIllustration } from './MenuIllustration';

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

  useEffect(() => {
    if (!menu) return;
    const prev = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => closeBtnRef.current?.focus(), 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
      prev?.focus?.();
    };
  }, [menu, onClose]);

  const idx = menu ? allMenus.findIndex((m) => m.id === menu.id) : -1;
  const prevMenu =
    idx >= 0 && allMenus.length > 1
      ? allMenus[(idx - 1 + allMenus.length) % allMenus.length]
      : null;
  const nextMenu =
    idx >= 0 && allMenus.length > 1
      ? allMenus[(idx + 1) % allMenus.length]
      : null;

  return (
    <AnimatePresence>
      {menu && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-menu-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0A0F2E]/78 backdrop-blur-xs"
          />

          <motion.div
            ref={modalRef}
            key={menu.id}
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            className="relative z-10 w-full max-w-[940px] bg-white text-[#111218] rounded-[28px] sm:rounded-[32px] overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-2xl my-auto"
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup detail menu"
              className="absolute right-4 top-4 sm:right-5 sm:top-5 z-20 w-11 h-11 rounded-full bg-white text-[#111218] shadow-md flex items-center justify-center hover:bg-[#EEF0FB] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Visual Panel */}
            <div className="bg-[#2B3FC0] min-h-[280px] sm:min-h-[380px] md:min-h-[520px] flex items-center justify-center relative overflow-hidden p-8">
              {menu.badge && (
                <span className="font-heading absolute left-5 top-5 sm:left-6 sm:top-6 z-10 bg-white text-[#111218] text-xs font-bold px-3.5 py-1.5 rounded-full">
                  {menu.badge}
                </span>
              )}

              {menu.foto ? (
                <img
                  src={menu.foto}
                  alt={menu.nama}
                  className="w-full h-full max-h-[360px] object-contain rounded-2xl drop-shadow-2xl"
                />
              ) : (
                <div className="animate-kopung-float">
                  <MenuIllustration
                    kind={menu.ilustrasi}
                    categoryId={menu.kategoriId}
                    onDarkBg={true}
                    size={280}
                    className="w-[220px] h-[220px] sm:w-[290px] sm:h-[290px]"
                  />
                </div>
              )}
            </div>

            {/* Right Info Panel */}
            <div className="p-7 sm:p-10 md:p-11 flex flex-col">
              <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#2B3FC0]">
                {getCategoryName(menu.kategoriId)}
              </span>

              <h2
                id="detail-menu-title"
                className="font-heading mt-2.5 mb-1.5 text-3xl sm:text-[44px] font-bold tracking-[-0.02em] leading-tight text-[#111218]"
              >
                {menu.nama}
              </h2>

              <div className="font-heading text-2xl font-bold text-[#2B3FC0] tabular-nums">
                {formatRupiah(menu.harga)}
              </div>

              <p className="text-[15px] leading-relaxed text-[#4a4d5c] my-5">
                {menu.deskripsi}
              </p>

              {menu.varian.length > 0 && (
                <div className="mb-5">
                  <div className="font-heading text-[11px] tracking-[0.2em] uppercase text-[#6b7094] mb-2.5">
                    Pilihan varian
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {menu.varian.map((v) => (
                      <span
                        key={v}
                        className="border border-[#C9D0F5] text-[#2B3FC0] text-[13px] px-3.5 py-1.5 rounded-full"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-1 text-sm space-y-1.5">
                <div className="flex items-center gap-2 font-medium text-[#111218]">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      menu.tersedia ? 'bg-[#2FA866]' : 'bg-[#C73030]'
                    }`}
                  />
                  <span>{menu.tersedia ? 'Tersedia' : 'Sedang habis'}</span>
                </div>
                {getCategoryNote(menu.kategoriId) && (
                  <div className="text-[#4a4d5c]">
                    {getCategoryNote(menu.kategoriId)}
                  </div>
                )}
              </div>

              <div className="mt-auto pt-6 border-t border-[#E3E6F7] flex flex-wrap items-center justify-between gap-3 text-sm font-heading">
                {prevMenu ? (
                  <button
                    type="button"
                    onClick={() => onSelectMenu(prevMenu)}
                    className="text-[#111218] hover:text-[#2B3FC0] transition-colors cursor-pointer"
                  >
                    ← {prevMenu.nama}
                  </button>
                ) : (
                  <span />
                )}

                <span className="text-[#6b7094] text-xs sm:text-sm font-normal font-sans">
                  Pesan langsung di kasir
                </span>

                {nextMenu ? (
                  <button
                    type="button"
                    onClick={() => onSelectMenu(nextMenu)}
                    className="text-[#111218] hover:text-[#2B3FC0] transition-colors cursor-pointer"
                  >
                    {nextMenu.nama} →
                  </button>
                ) : (
                  <span />
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
