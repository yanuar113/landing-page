import React from 'react';
import { motion } from 'motion/react';
import { MenuItem } from '../types/kopung';
import { formatRupiah } from '../utils/formatters';
import { staggerCardVariants } from '../utils/motion';
import { MenuIllustration } from './MenuIllustration';

interface MenuCardProps {
  menu: MenuItem;
  categoryName: string;
  onClick: (menu: MenuItem) => void;
}

const MenuCardInner: React.FC<MenuCardProps> = ({
  menu,
  categoryName,
  onClick,
}) => {
  const isBlueCard =
    menu.id === 'kopi-susu' || menu.warnaLatar === '#2B3FC0';
  const bgColor = menu.warnaLatar || '#E6EAFF';

  return (
    <motion.article
      variants={staggerCardVariants}
      className="h-full"
    >
      <button
        type="button"
        onClick={() => onClick(menu)}
        className="group relative w-full h-full bg-white rounded-[20px] sm:rounded-[28px] overflow-hidden flex flex-col text-left cursor-pointer ring-1 ring-transparent transition-[transform,box-shadow,ring-color,border-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 hover:shadow-[0_26px_54px_rgba(14,23,54,0.22)] hover:ring-[#3B54FF]/25 active:translate-y-0 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B54FF]"
      >
        {/* Visual Header */}
        <div
          style={{ backgroundColor: bgColor }}
          className="relative h-[132px] sm:h-[205px] lg:h-[230px] w-full overflow-hidden flex items-center justify-center"
        >
          {/* Subtle diagonal glass sheen sweep on hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[5] -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-18deg] transition-transform duration-700 ease-out group-hover:translate-x-[180%]"
          />

          {menu.badge && (
            <span className="font-heading absolute left-2 top-2 sm:left-4 sm:top-4 z-10 bg-white text-[#111218] text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-3 sm:py-1.5 rounded-full shadow-xs transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-translate-y-0.5">
              {menu.badge}
            </span>
          )}

          {!menu.tersedia && (
            <span className="font-heading absolute right-2 top-2 sm:right-4 sm:top-4 z-10 bg-[#111218]/80 text-white text-[10px] sm:text-xs font-medium px-2 py-0.5 sm:px-3 sm:py-1 rounded-full">
              Habis
            </span>
          )}

          {menu.foto ? (
            <img
              src={menu.foto}
              alt={menu.nama}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:-rotate-2"
            />
          ) : (
            <div className="scale-[0.68] sm:scale-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[0.76] sm:group-hover:scale-112 group-hover:-rotate-4">
              <MenuIllustration
                kind={menu.ilustrasi}
                categoryId={menu.kategoriId}
                onDarkBg={isBlueCard}
                size={170}
              />
            </div>
          )}

          {/* Interactive Price Pill */}
          <span className="group/price font-heading tabular-nums absolute right-2 bottom-2 sm:right-4 sm:bottom-4 z-10 bg-[#111218] text-white px-2.5 py-1 sm:px-4 sm:py-2 rounded-full font-bold text-[11px] sm:text-[15px] shadow-md ring-2 ring-transparent transition-[transform,background-color,color,box-shadow,ring-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:-translate-y-0.5 group-hover:bg-[#3B2314] group-hover:text-[#F5EBDD] group-hover:ring-[#D8C2A9]/75 group-hover:shadow-[0_10px_22px_rgba(59,35,20,0.42)] hover/price:scale-112 hover/price:-rotate-2">
            {formatRupiah(menu.harga)}
          </span>
        </div>

        {/* Body */}
        <div className="p-3 sm:p-6 sm:px-[26px] sm:pb-7 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading font-semibold text-[9.5px] sm:text-xs tracking-[0.14em] sm:tracking-[0.22em] uppercase text-[#2B3FC0] truncate transition-colors duration-300 group-hover:text-[#3B54FF]">
              {categoryName}
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex items-center gap-0.5 text-[11px] font-heading font-semibold text-[#6F4E37] opacity-0 -translate-x-1.5 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:translate-x-0"
            >
              Detail →
            </span>
          </div>
          <h3 className="font-heading mt-1 sm:mt-2.5 mb-1 sm:mb-2 text-[15px] leading-snug sm:text-2xl font-bold tracking-[-0.01em] text-[#111218] line-clamp-2 transition-colors duration-300 group-hover:text-[#2B3FC0]">
            {menu.nama}
          </h3>
          <p className="m-0 text-[11.5px] sm:text-sm leading-[1.45] sm:leading-relaxed text-[#4a4d5c] flex-1 line-clamp-2 sm:line-clamp-none transition-colors duration-300 group-hover:text-[#2d3042]">
            {menu.deskripsi}
          </p>

          {menu.varian.length > 0 && (
            <div className="flex gap-1 sm:gap-1.5 flex-wrap mt-2 sm:mt-3.5">
              {menu.varian.slice(0, 2).map((v) => (
                <span
                  key={v}
                  className="border border-[#C9D0F5] text-[#2B3FC0] text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full transition-colors duration-300 group-hover:border-[#3B54FF]/45 group-hover:bg-[#EEF0FB]"
                >
                  {v}
                </span>
              ))}
              {menu.varian.length > 2 && (
                <>
                  <span className="sm:hidden border border-[#C9D0F5] text-[#2B3FC0] text-[10px] px-1.5 py-0.5 rounded-full transition-colors duration-300 group-hover:border-[#3B54FF]/45 group-hover:bg-[#EEF0FB]">
                    +{menu.varian.length - 2}
                  </span>
                  {menu.varian.slice(2).map((v) => (
                    <span
                      key={v}
                      className="hidden sm:inline-block border border-[#C9D0F5] text-[#2B3FC0] text-xs px-2.5 py-1 rounded-full transition-colors duration-300 group-hover:border-[#3B54FF]/45 group-hover:bg-[#EEF0FB]"
                    >
                      {v}
                    </span>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </button>
    </motion.article>
  );
};

export const MenuCard = React.memo(MenuCardInner);
