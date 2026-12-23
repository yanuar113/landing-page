import React from 'react';
import { Flag } from 'lucide-react';
import { VisitorNote } from '../types/kopung';

interface StickyNoteProps {
  note: Pick<VisitorNote, 'nama' | 'pesan' | 'warna' | 'rotasi'>;
  delayIndex?: number;
  compact?: boolean;
  className?: string;
  onReport?: () => void;
  reportDisabled?: boolean;
}

export const StickyNote: React.FC<StickyNoteProps> = ({
  note,
  delayIndex = 0,
  compact = false,
  className = '',
  onReport,
  reportDisabled = false,
}) => {
  return (
    <div
      style={
        {
          backgroundColor: note.warna,
          '--note-rotate': `${note.rotasi}deg`,
          animationDelay: `${-(delayIndex % 6) * 1.1}s`,
        } as React.CSSProperties
      }
      className={`animate-kopung-float h-full rounded-[4px] text-[#111218] shadow-[0_10px_22px_rgba(0,0,0,0.32)] sm:shadow-[0_14px_28px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:-translate-y-1.5 group flex flex-col justify-between ${
        compact
          ? 'p-3.5 sm:p-5 text-[18px] sm:text-[20px]'
          : 'p-3.5 sm:p-6 text-[17px] sm:text-[24px]'
      } font-handwriting leading-[1.2] break-words ${className}`}
    >
      <p className="m-0">{note.pesan}</p>
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 mt-2.5 sm:mt-3.5">
        <small className="block font-sans text-[11px] sm:text-xs text-[#4a4d5c] font-normal truncate">
          {note.nama || 'Anonim'}
        </small>
        {onReport && (
          <button
            type="button"
            disabled={reportDisabled}
            onClick={onReport}
            title="Laporkan catatan ini"
            aria-label={`Laporkan catatan dari ${note.nama || 'Anonim'}`}
            className="font-sans text-[10px] sm:text-[11px] inline-flex items-center gap-1 text-[#4a4d5c]/70 hover:text-[#C73030] transition-opacity opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Flag className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
            <span className="hidden sm:inline">{reportDisabled ? 'Dilaporkan' : 'Laporkan'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
