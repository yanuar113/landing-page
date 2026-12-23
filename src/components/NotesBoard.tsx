import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useKopung } from '../context/KopungContext';
import { StickyNote } from './StickyNote';
import { WriteNoteModal } from './WriteNoteModal';
import { AllNotesModal } from './AllNotesModal';

export const NotesBoard: React.FC = () => {
  const { visiblePublicNotes } = useKopung();
  const [offset, setOffset] = useState(0);
  const [writeOpen, setWriteOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);

  const displayedNotes = useMemo(() => {
    if (visiblePublicNotes.length === 0) return [];
    const total = visiblePublicNotes.length;
    const count = Math.min(6, total);
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push(visiblePublicNotes[(offset + i) % total]);
    }
    return result;
  }, [visiblePublicNotes, offset]);

  const handleShuffle = () => {
    if (visiblePublicNotes.length <= 1) return;
    setOffset((prev) => (prev + 3) % visiblePublicNotes.length);
  };

  return (
    <section className="max-w-[1280px] mx-auto px-5 sm:px-10 py-20 sm:py-28 bg-[#0A0F2E]">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6 }}
        className="flex flex-wrap items-end justify-between gap-4 mb-12"
      >
        <div>
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#7F93FF]">
            Catatan dari Pengunjung
          </span>
          <h2 className="font-heading mt-3 mb-0 text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-white">
            Tinggalkan{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              jejakmu.
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setWriteOpen(true)}
          className="font-heading px-7 py-3.5 rounded-full bg-[#3B54FF] text-white font-medium text-[15px] hover:scale-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F93FF]"
        >
          + Tulis catatan
        </button>
      </motion.div>

      {displayedNotes.length === 0 ? (
        <div className="bg-[#11173F] rounded-3xl p-10 text-center text-[#AAB0D6]">
          Belum ada catatan. Jadilah yang pertama menulis catatan untuk Kopung!
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={offset + '-' + displayedNotes[0]?.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7"
          >
            {displayedNotes.map((note, idx) => (
              <div
                key={note.id}
                className={idx >= 4 ? 'hidden sm:block' : 'block'}
              >
                <StickyNote note={note} delayIndex={idx} />
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      <div className="font-heading flex flex-wrap items-center gap-7 mt-10 text-sm text-white">
        {visiblePublicNotes.length > 4 && (
          <button
            type="button"
            onClick={handleShuffle}
            className="hover:text-[#7F93FF] transition-colors cursor-pointer"
          >
            ↻ Tampilkan catatan lain
          </button>
        )}
        <button
          type="button"
          onClick={() => setAllOpen(true)}
          className="hover:text-[#7F93FF] transition-colors cursor-pointer"
        >
          Lihat semua ({visiblePublicNotes.length}) →
        </button>
      </div>

      <WriteNoteModal
        open={writeOpen}
        onClose={() => setWriteOpen(false)}
        onCreated={() => setOffset(0)}
      />

      <AllNotesModal
        open={allOpen}
        notes={visiblePublicNotes}
        onClose={() => setAllOpen(false)}
      />
    </section>
  );
};
