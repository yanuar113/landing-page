import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { VisitorNote } from '../types/kopung';
import { StickyNote } from './StickyNote';

interface AllNotesModalProps {
  open: boolean;
  notes: VisitorNote[];
  onClose: () => void;
}

const PAGE_SIZE = 8;

export const AllNotesModal: React.FC<AllNotesModalProps> = ({
  open,
  notes,
  onClose,
}) => {
  const [page, setPage] = useState(1);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const totalPages = Math.max(1, Math.ceil(notes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const slice = notes.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    if (!open) return;
    setPage(1);
    const prev = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);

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
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="all-notes-title"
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
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            className="relative z-10 w-full max-w-[1060px] max-h-[85vh] bg-[#EEF0FB] text-[#111218] rounded-[28px] sm:rounded-[32px] overflow-hidden flex flex-col shadow-2xl"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup semua catatan"
              className="absolute right-5 top-5 z-20 w-11 h-11 rounded-full bg-white text-[#111218] shadow-sm flex items-center justify-center hover:bg-white/90 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="px-6 sm:px-11 pt-8 pb-5 shrink-0">
              <h2
                id="all-notes-title"
                className="font-heading text-2xl sm:text-[32px] font-bold tracking-[-0.02em] m-0"
              >
                Semua catatan{' '}
                <span className="text-[#6b7094] text-lg sm:text-xl font-medium tabular-nums">
                  {notes.length}
                </span>
              </h2>
            </div>

            <div className="px-6 sm:px-11 pb-4 flex-1 overflow-y-auto">
              {slice.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center text-[#6b7094] text-sm">
                  Belum ada catatan pengunjung.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2 pb-4">
                  {slice.map((note, idx) => (
                    <StickyNote
                      key={note.id}
                      note={note}
                      delayIndex={idx}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="font-heading flex items-center justify-center gap-2 py-5 px-6 border-t border-[#D3D8F3]/60 text-sm shrink-0">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Halaman sebelumnya"
                  className="px-3.5 py-2 rounded-full disabled:opacity-35 hover:bg-white transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-full tabular-nums transition-colors cursor-pointer ${
                      p === safePage
                        ? 'bg-[#111218] text-white font-semibold'
                        : 'hover:bg-white text-[#111218]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Halaman berikutnya"
                  className="px-3.5 py-2 rounded-full disabled:opacity-35 hover:bg-white transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  ›
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
