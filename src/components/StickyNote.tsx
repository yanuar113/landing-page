import React from 'react';
import { Flag } from 'lucide-react';
import { NoteColor, VisitorNote } from '../types/kopung';

interface StickyNoteProps {
  note: Pick<VisitorNote, 'nama' | 'pesan' | 'warna' | 'rotasi'>;
  displayColor?: NoteColor;
  delayIndex?: number;
  compact?: boolean;
  className?: string;
  onReport?: () => void;
  reportDisabled?: boolean;
}

const NOTE_THEMES: Record<
  NoteColor,
  {
    gradient: string;
    tape: string;
    border: string;
  }
> = {
  '#FFF3B8': {
    gradient: 'linear-gradient(155deg, #FFF9D6 0%, #FFF1A8 100%)',
    tape: 'rgba(227, 194, 92, 0.52)',
    border: 'rgba(181, 145, 39, 0.18)',
  },
  '#D9E6FF': {
    gradient: 'linear-gradient(155deg, #EAF1FF 0%, #CEE0FF 100%)',
    tape: 'rgba(108, 141, 232, 0.44)',
    border: 'rgba(59, 84, 255, 0.16)',
  },
  '#D6F2E4': {
    gradient: 'linear-gradient(155deg, #E8FAF1 0%, #C6EBD8 100%)',
    tape: 'rgba(84, 179, 134, 0.46)',
    border: 'rgba(29, 107, 74, 0.16)',
  },
  '#FFE0CC': {
    gradient: 'linear-gradient(155deg, #FFEDE2 0%, #FFD4B8 100%)',
    tape: 'rgba(232, 147, 98, 0.48)',
    border: 'rgba(186, 98, 45, 0.16)',
  },
  '#F7DDF0': {
    gradient: 'linear-gradient(155deg, #FCEBF7 0%, #F2CEE8 100%)',
    tape: 'rgba(212, 121, 186, 0.45)',
    border: 'rgba(156, 63, 128, 0.16)',
  },
  '#E6DDFC': {
    gradient: 'linear-gradient(155deg, #F1ECFE 0%, #D9CCF9 100%)',
    tape: 'rgba(147, 120, 224, 0.44)',
    border: 'rgba(92, 65, 173, 0.16)',
  },
  '#F3E6D3': {
    gradient: 'linear-gradient(155deg, #FAF1E4 0%, #E9D5B9 100%)',
    tape: 'rgba(176, 125, 79, 0.48)',
    border: 'rgba(111, 78, 55, 0.18)',
  },
  '#D4F1F4': {
    gradient: 'linear-gradient(155deg, #E7F9FA 0%, #C2EAEE 100%)',
    tape: 'rgba(78, 179, 191, 0.44)',
    border: 'rgba(32, 114, 125, 0.16)',
  },
};

const FLOAT_VARIANTS = [
  { cls: 'animate-kopung-note-a', duration: '5.8s' },
  { cls: 'animate-kopung-note-b', duration: '6.7s' },
  { cls: 'animate-kopung-note-c', duration: '6.2s' },
];

const StickyNoteInner: React.FC<StickyNoteProps> = ({
  note,
  displayColor,
  delayIndex = 0,
  compact = false,
  className = '',
  onReport,
  reportDisabled = false,
}) => {
  const colorKey = displayColor || note.warna;
  const theme = NOTE_THEMES[colorKey] || NOTE_THEMES['#FFF3B8'];
  const floatVariant = FLOAT_VARIANTS[delayIndex % FLOAT_VARIANTS.length];
  const tapeAngle = delayIndex % 2 === 0 ? -3 : 3;

  return (
    <div
      style={
        {
          background: theme.gradient,
          borderColor: theme.border,
          '--note-rotate': `${note.rotasi}deg`,
          '--note-duration': floatVariant.duration,
          animationDelay: `${-(delayIndex % 6) * 1.15}s`,
        } as React.CSSProperties
      }
      className={`${floatVariant.cls} relative h-full rounded-[6px] border text-[#111218] shadow-[0_12px_26px_rgba(0,0,0,0.34)] sm:shadow-[0_16px_32px_rgba(0,0,0,0.38)] transition-[transform,box-shadow,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-20 hover:scale-[1.04] hover:-translate-y-2 hover:shadow-[0_24px_46px_rgba(0,0,0,0.48)] hover:brightness-[1.03] group flex flex-col justify-between will-change-transform ${
        compact
          ? 'p-3.5 sm:p-5 text-[18px] sm:text-[20px]'
          : 'p-4 sm:p-6 pt-5 sm:pt-7 text-[17px] sm:text-[24px]'
      } font-handwriting leading-[1.22] break-words ${className}`}
    >
      {/* Decorative translucent washi tape strip */}
      {!compact && (
        <span
          aria-hidden="true"
          style={{
            backgroundColor: theme.tape,
            transform: `translateX(-50%) rotate(${tapeAngle}deg)`,
          }}
          className="absolute -top-2.5 left-1/2 w-10 sm:w-12 h-3.5 sm:h-4 rounded-[2px] backdrop-blur-[1px] shadow-[0_2px_6px_rgba(0,0,0,0.12)] pointer-events-none transition-transform duration-300 group-hover:scale-x-105"
        />
      )}

      <p className="m-0">{note.pesan}</p>
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 mt-2.5 sm:mt-3.5 pt-1.5 border-t border-black/6">
        <small className="block font-sans text-[11px] sm:text-xs text-[#3f4252] font-medium truncate">
          {note.nama || 'Anonim'}
        </small>
        {onReport && (
          <button
            type="button"
            disabled={reportDisabled}
            onClick={onReport}
            title="Laporkan catatan ini"
            aria-label={`Laporkan catatan dari ${note.nama || 'Anonim'}`}
            className="font-sans text-[10px] sm:text-[11px] inline-flex items-center gap-1 text-[#4a4d5c]/75 hover:text-[#C73030] transition-opacity opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Flag className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
            <span className="hidden sm:inline">{reportDisabled ? 'Dilaporkan' : 'Laporkan'}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const StickyNote = React.memo(StickyNoteInner);
