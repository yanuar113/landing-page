import React from 'react';
import { useKopung } from '../context/KopungContext';

export const Marquee: React.FC = () => {
  const { sortedMenus } = useKopung();
  const names = sortedMenus
    .filter((m) => m.tersedia)
    .map((m) => m.nama.toUpperCase());

  const trackText =
    names.length > 0
      ? names.join(' ✦ ') + ' ✦ '
      : 'AMERICANO ✦ CAFE LATTE ✦ KOPI SUSU ✦ MATCHA LATTE ✦ ';

  return (
    <div className="w-full overflow-hidden py-2 sm:py-3">
      <div
        aria-label="Daftar menu Kopung"
        className="bg-[#3B54FF] py-2.5 sm:py-5 overflow-hidden whitespace-nowrap -rotate-1.5 -mx-6 shadow-lg"
      >
        <div className="animate-kopung-marquee font-heading text-base sm:text-[28px] font-bold tracking-[0.08em] text-white">
          <span className="pr-2">{trackText}</span>
          <span className="pr-2" aria-hidden="true">
            {trackText}
          </span>
          <span className="pr-2" aria-hidden="true">
            {trackText}
          </span>
          <span className="pr-2" aria-hidden="true">
            {trackText}
          </span>
        </div>
      </div>
    </div>
  );
};
