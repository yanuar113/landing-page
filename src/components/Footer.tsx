import React from 'react';
import { Link } from 'react-router-dom';
import { useKopung } from '../context/KopungContext';
import { LogoMark } from './LogoMark';

export const Footer: React.FC = () => {
  const { db } = useKopung();

  return (
    <footer className="max-w-[1280px] mx-auto px-5 sm:px-10 pt-10 pb-8 border-t border-white/12 overflow-hidden">
      <div
        aria-hidden="true"
        className="font-heading font-bold tracking-[0.06em] leading-[0.88] text-center select-none kopung-outline-wordmark text-[20vw] sm:text-[130px] lg:text-[200px]"
      >
        KOPUNG
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 mt-7 text-[13px] text-[#AAB0D6]">
        <div className="flex items-center gap-4">
          <LogoMark size="xs" />
          <a
            href={db.settings.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            {db.settings.instagram}
          </a>
        </div>

        <div className="flex items-center gap-5">
          <span>© 2026 {db.settings.namaKedai}</span>
          <Link
            to="/admin"
            className="text-[#7F93FF] hover:text-white transition-colors"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
};
