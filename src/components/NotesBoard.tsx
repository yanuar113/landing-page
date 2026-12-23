import React, { Suspense, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useKopung } from '../context/KopungContext';
import { StickyNote } from './StickyNote';
import {
  REVEAL_VIEWPORT,
  fadeUpVariants,
  notesSwapVariants,
} from '../utils/motion';

const WriteNoteModal = React.lazy(() =>
  import('./WriteNoteModal').then((m) => ({ default: m.WriteNoteModal }))
);
const AllNotesModal = React.lazy(() =>
  import('./AllNotesModal').then((m) => ({ default: m.AllNotesModal }))
);

export const NotesBoard: React.FC = () => {
  const { visiblePublicNotes, reportVisitorNote, showToast } = useKopung();
  const [offset, setOffset] = useState(0);
  const [writeOpen, setWriteOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [reportedIds, setReportedIds] = useState<string[]>([]);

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

  const handleReport = async (id: string) => {
    if (reportedIds.includes(id)) return;
    const res = await reportVisitorNote(id);
    if (res.ok) {
      setReportedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      showToast(
        res.alreadyReported
          ? 'Catatan ini sudah pernah kamu laporkan.'
          : 'Terima kasih, laporan catatan akan ditinjau admin.',
        'info'
      );
    } else {
      showToast(res.error || 'Gagal mengirim laporan catatan.', 'error');
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-10 py-12 sm:py-28 bg-[#0E1736]">
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={REVEAL_VIEWPORT}
        className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 mb-7 sm:mb-12"
      >
        <div>
          <span className="font-heading font-semibold text-[11px] sm:text-xs tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#7F93FF]">
            Papan Catatan
          </span>
          <h2 className="font-heading mt-2 sm:mt-3 mb-0 text-[26px] sm:text-5xl font-bold tracking-[-0.02em] text-white">
            Kesan dari{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              pengunjung.
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setWriteOpen(true)}
          className="font-heading px-4 py-2.5 sm:px-7 sm:py-3.5 rounded-full bg-[#3B54FF] text-white font-medium text-xs sm:text-[15px] hover:scale-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7F93FF]"
        >
          + Tulis catatan
        </button>
      </motion.div>

      {displayedNotes.length === 0 ? (
        <div className="bg-[#1B2C57] rounded-3xl p-10 text-center text-[#C2CBE8] border border-white/10">
          Belum ada catatan yang tampil. Tulis pesan singkatmu untuk Kopung.
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={offset + '-' + displayedNotes[0]?.id}
            variants={notesSwapVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7"
          >
            {displayedNotes.map((note, idx) => (
              <div
                key={note.id}
                className={idx >= 4 ? 'hidden sm:block h-full' : 'block h-full'}
              >
                <StickyNote
                  note={note}
                  delayIndex={idx}
                  onReport={() => void handleReport(note.id)}
                  reportDisabled={reportedIds.includes(note.id)}
                />
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      <div className="font-heading flex flex-wrap items-center gap-5 sm:gap-7 mt-7 sm:mt-10 text-xs sm:text-sm text-white">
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

      {writeOpen && (
        <Suspense fallback={null}>
          <WriteNoteModal
            open={writeOpen}
            onClose={() => setWriteOpen(false)}
            onCreated={() => setOffset(0)}
          />
        </Suspense>
      )}

      {allOpen && (
        <Suspense fallback={null}>
          <AllNotesModal
            open={allOpen}
            notes={visiblePublicNotes}
            reportedIds={reportedIds}
            onReport={(id) => void handleReport(id)}
            onClose={() => setAllOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
};
