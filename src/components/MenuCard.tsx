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

export const MenuCard: React.FC<MenuCardProps> = ({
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
        className="group w-full h-full bg-white rounded-[20px] sm:rounded-[28px] overflow-hidden flex flex-col text-left cursor-pointer transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_24px_48px_rgba(10,15,46,0.2)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B54FF]"
      >
        {/* Visual Header */}
        <div
          style={{ backgroundColor: bgColor }}
          className="relative h-[132px] sm:h-[205px] lg:h-[230px] w-full overflow-hidden flex items-center justify-center"
        >
          {menu.badge && (
            <span className="font-heading absolute left-2 top-2 sm:left-4 sm:top-4 z-10 bg-white text-[#111218] text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-3 sm:py-1.5 rounded-full shadow-xs">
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
              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-110 group-hover:-rotate-2"
            />
          ) : (
            <div className="scale-[0.68] sm:scale-100 transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[0.75] sm:group-hover:scale-110 group-hover:-rotate-4">
              <MenuIllustration
                kind={menu.ilustrasi}
                categoryId={menu.kategoriId}
                onDarkBg={isBlueCard}
                size={170}
              />
            </div>
          )}

          <span className="font-heading tabular-nums absolute right-2 bottom-2 sm:right-4 sm:bottom-4 z-10 bg-[#111218] text-white px-2.5 py-1 sm:px-4 sm:py-2 rounded-full font-bold text-[11px] sm:text-[15px] shadow-md">
            {formatRupiah(menu.harga)}
          </span>
        </div>

        {/* Body */}
        <div className="p-3 sm:p-6 sm:px-[26px] sm:pb-7 flex-1 flex flex-col">
          <span className="font-heading font-semibold text-[9.5px] sm:text-xs tracking-[0.14em] sm:tracking-[0.22em] uppercase text-[#2B3FC0] truncate">
            {categoryName}
          </span>
          <h3 className="font-heading mt-1 sm:mt-2.5 mb-1 sm:mb-2 text-[15px] leading-snug sm:text-2xl font-bold tracking-[-0.01em] text-[#111218] line-clamp-2">
            {menu.nama}
          </h3>
          <p className="m-0 text-[11.5px] sm:text-sm leading-[1.45] sm:leading-relaxed text-[#4a4d5c] flex-1 line-clamp-2 sm:line-clamp-none">
            {menu.deskripsi}
          </p>

          {menu.varian.length > 0 && (
            <div className="flex gap-1 sm:gap-1.5 flex-wrap mt-2 sm:mt-3.5">
              {menu.varian.slice(0, 2).map((v) => (
                <span
                  key={v}
                  className="border border-[#C9D0F5] text-[#2B3FC0] text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full"
                >
                  {v}
                </span>
              ))}
              {menu.varian.length > 2 && (
                <>
                  <span className="sm:hidden border border-[#C9D0F5] text-[#2B3FC0] text-[10px] px-1.5 py-0.5 rounded-full">
                    +{menu.varian.length - 2}
                  </span>
                  {menu.varian.slice(2).map((v) => (
                    <span
                      key={v}
                      className="hidden sm:inline-block border border-[#C9D0F5] text-[#2B3FC0] text-xs px-2.5 py-1 rounded-full"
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
