import React from 'react';
import { VisitorNote } from '../types/kopung';

interface StickyNoteProps {
  note: Pick<VisitorNote, 'nama' | 'pesan' | 'warna' | 'rotasi'>;
  delayIndex?: number;
  compact?: boolean;
  className?: string;
}

export const StickyNote: React.FC<StickyNoteProps> = ({
  note,
  delayIndex = 0,
  compact = false,
  className = '',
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
      className={`animate-kopung-float rounded-[4px] text-[#111218] shadow-[0_14px_28px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:-translate-y-1.5 ${
        compact ? 'p-4 sm:p-5 text-[20px]' : 'p-5 sm:p-6 text-[23px] sm:text-[24px]'
      } font-handwriting leading-[1.2] break-words ${className}`}
    >
      <p className="m-0">{note.pesan}</p>
      <small className="block mt-3.5 font-sans text-xs text-[#4a4d5c] font-normal">
        {note.nama || 'Anonim'}
      </small>
    </div>
  );
};
