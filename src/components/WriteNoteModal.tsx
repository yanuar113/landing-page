import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useKopung } from '../context/KopungContext';
import { NoteColor, VisitorNote } from '../types/kopung';
import { StickyNote } from './StickyNote';
import { TurnstileWidget } from './TurnstileWidget';
import { useModalFocusTrap } from '../hooks/useModalFocusTrap';

interface WriteNoteModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (note: VisitorNote) => void;
}

const NOTE_COLORS: { hex: NoteColor; label: string }[] = [
  { hex: '#FFF3B8', label: 'Kuning' },
  { hex: '#D9E6FF', label: 'Biru muda' },
  { hex: '#D6F2E4', label: 'Mint' },
  { hex: '#FFE0CC', label: 'Peach' },
  { hex: '#F7DDF0', label: 'Rose' },
  { hex: '#E6DDFC', label: 'Lavender' },
  { hex: '#F3E6D3', label: 'Latte' },
  { hex: '#D4F1F4', label: 'Biru es' },
];

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const WriteNoteModal: React.FC<WriteNoteModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const { db, submitVisitorNote, turnstileSiteKey, showToast } = useKopung();
  const [nama, setNama] = useState('');
  const [pesan, setPesan] = useState('');
  const [warna, setWarna] = useState<NoteColor>('#FFF3B8');
  const [website, setWebsite] = useState(''); // Honeypot field
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<string>(() => createRequestId());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const modalRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setWebsite('');
    setTurnstileToken(null);
    setRequestId(createRequestId());
  }, [open]);

  useModalFocusTrap(open, modalRef, onClose, nameInputRef);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!pesan.trim()) {
      setError('Pesan tidak boleh kosong.');
      return;
    }
    if (turnstileSiteKey && !turnstileToken) {
      setError('Selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    const res = await submitVisitorNote({
      nama,
      pesan,
      warna,
      website,
      clientRequestId: requestId,
      turnstileToken,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Gagal mengirim catatan.');
      return;
    }

    if (res.publishedImmediately) {
      showToast('Catatan berhasil ditempel!', 'success');
      if (res.note) onCreated?.(res.note);
    } else {
      showToast(
        'Catatan terkirim! Admin akan meninjaunya sebelum tampil di papan.',
        'success'
      );
    }

    setNama('');
    setPesan('');
    setWebsite('');
    setTurnstileToken(null);
    setRequestId(createRequestId());
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="write-note-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0E1736]/78 backdrop-blur-xs"
          />

          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            className="relative z-10 w-full max-w-[900px] bg-white text-[#111218] rounded-[28px] sm:rounded-[32px] overflow-hidden grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] shadow-2xl my-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup popup tulis catatan"
              className="absolute right-4 top-4 z-20 w-10 h-10 rounded-full bg-white text-[#111218] shadow-md flex items-center justify-center hover:bg-[#EEF0FB] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Form */}
            <form onSubmit={(e) => void handleSubmit(e)} className="p-7 sm:p-10">
              <h2
                id="write-note-title"
                className="font-heading text-2xl sm:text-[32px] font-bold tracking-[-0.02em] m-0"
              >
                Tulis catatan
              </h2>
              <p className="mt-2 mb-0 text-sm text-[#6b7094]">
                Tinggalkan kesan singkat untuk Kopung.
              </p>

              {/* Anti-bot honeypot field hidden from human users */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="note-website">Website</label>
                <input
                  id="note-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <label
                htmlFor="note-author"
                className="block text-xs text-[#6b7094] mt-5 mb-1.5"
              >
                Nama (opsional)
              </label>
              <input
                ref={nameInputRef}
                id="note-author"
                type="text"
                maxLength={40}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Anonim"
                className="w-full px-4 py-3 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
              />

              <label
                htmlFor="note-message"
                className="block text-xs text-[#6b7094] mt-4 mb-1.5"
              >
                Pesan
              </label>
              <textarea
                id="note-message"
                rows={4}
                maxLength={140}
                value={pesan}
                onChange={(e) => {
                  setPesan(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Tulis menu favoritmu atau kesan mampir hari ini..."
                className="w-full px-4 py-3 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] resize-none focus:outline-none focus:border-[#3B54FF]"
              />
              <div className="text-right text-xs text-[#6b7094] mt-1 tabular-nums">
                {pesan.length} / 140
              </div>

              <div className="block text-xs text-[#6b7094] mt-3 mb-2">
                Warna
              </div>
              <div
                className="flex flex-wrap gap-2.5"
                role="radiogroup"
                aria-label="Pilih warna catatan"
              >
                {NOTE_COLORS.map((c) => {
                  const selected = warna === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={c.label}
                      onClick={() => setWarna(c.hex)}
                      style={{ backgroundColor: c.hex }}
                      className={`w-9 h-9 rounded-[10px] border border-black/10 transition-transform cursor-pointer ${
                        selected
                          ? 'outline-3 outline-[#2B3FC0] outline-offset-2 scale-105'
                          : 'hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>

              {turnstileSiteKey && (
                <div className="mt-4">
                  <TurnstileWidget
                    siteKey={turnstileSiteKey}
                    onVerify={setTurnstileToken}
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-4 text-xs font-medium text-[#C73030] bg-[#FFE3E3] px-3.5 py-2.5 rounded-xl"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-2.5 mt-7">
                <button
                  type="submit"
                  disabled={submitting}
                  className="font-heading flex-1 px-6 py-3.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.02] transition-transform disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Mengirim…' : 'Tempel catatan'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="font-heading px-6 py-3.5 rounded-full border border-[#D3D8F3] text-[#111218] text-sm font-medium hover:bg-[#F6F7FE] transition-colors cursor-pointer"
                >
                  Batal
                </button>
              </div>

              <p className="text-xs text-[#6b7094] mt-3.5 mb-0 leading-relaxed">
                {db.settings.commentAutoApprove
                  ? 'Kamu bisa mengirim satu catatan setiap menit.'
                  : 'Catatan baru akan ditinjau admin terlebih dahulu sebelum tayang di papan.'}
              </p>
            </form>

            {/* Right Navy Live Preview */}
            <div className="bg-[#1B2C57] flex items-center justify-center p-8 sm:p-10">
              <div className="w-full max-w-[300px]">
                <div className="font-heading font-semibold text-[11px] tracking-[0.22em] uppercase text-[#7F93FF] mb-5">
                  Pratinjau
                </div>
                <StickyNote
                  note={{
                    nama: nama.trim() || 'Anonim',
                    pesan:
                      pesan.trim() ||
                      'Kopi susu gula arennya juara, manisnya pas.',
                    warna,
                    rotasi: -2,
                  }}
                />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
