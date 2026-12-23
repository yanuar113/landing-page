import React from 'react';
import { Link } from 'react-router-dom';
import { useKopung } from '../context/KopungContext';
import { LogoMark } from './LogoMark';
import { sanitizeSafeHttpUrl } from '../shared/validation';

export const Footer: React.FC = () => {
  const { db } = useKopung();
  const safeIgUrl =
    sanitizeSafeHttpUrl(db.settings.instagramUrl) ||
    'https://instagram.com/kedai.kopung';
  const year = new Date().getFullYear();

  return (
    <footer className="max-w-[1280px] mx-auto px-4 sm:px-10 pt-8 sm:pt-10 pb-7 sm:pb-8 border-t border-white/12 overflow-hidden">
      <div
        aria-hidden="true"
        className="font-heading font-bold tracking-[0.06em] leading-[0.88] text-center select-none kopung-outline-wordmark text-[19vw] sm:text-[130px] lg:text-[200px]"
      >
        KOPUNG
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mt-5 sm:mt-7 text-xs sm:text-[13px] text-[#AAB0D6]">
        <div className="flex items-center gap-4">
          <LogoMark size="xs" />
          <a
            href={safeIgUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            {db.settings.instagram}
          </a>
        </div>

        <div className="flex items-center gap-5">
          <span>© {year} {db.settings.namaKedai}</span>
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
