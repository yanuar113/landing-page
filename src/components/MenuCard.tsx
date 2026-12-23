import React from 'react';
import { motion } from 'motion/react';
import { MenuItem } from '../types/kopung';
import { formatRupiah } from '../utils/formatters';
import { MenuIllustration } from './MenuIllustration';

interface MenuCardProps {
  menu: MenuItem;
  categoryName: string;
  onClick: (menu: MenuItem) => void;
  index?: number;
}

export const MenuCard: React.FC<MenuCardProps> = ({
  menu,
  categoryName,
  onClick,
  index = 0,
}) => {
  const isBlueCard =
    menu.id === 'kopi-susu' || menu.warnaLatar === '#2B3FC0';
  const bgColor = menu.warnaLatar || '#E6EAFF';

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.42,
        delay: Math.min((index % 3) * 0.06, 0.18),
        ease: [0.2, 0.7, 0.2, 1],
      }}
      className="h-full"
    >
      <button
        type="button"
        onClick={() => onClick(menu)}
        className="group w-full h-full bg-white rounded-[28px] overflow-hidden flex flex-col text-left cursor-pointer transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_24px_48px_rgba(10,15,46,0.2)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B54FF]"
      >
        {/* Visual Header */}
        <div
          style={{ backgroundColor: bgColor }}
          className="relative h-[230px] w-full overflow-hidden flex items-center justify-center"
        >
          {menu.badge && (
            <span className="font-heading absolute left-4 top-4 z-10 bg-white text-[#111218] text-xs font-bold px-3 py-1.5 rounded-full shadow-xs">
              {menu.badge}
            </span>
          )}

          {!menu.tersedia && (
            <span className="font-heading absolute right-4 top-4 z-10 bg-[#111218]/80 text-white text-xs font-medium px-3 py-1 rounded-full">
              Habis
            </span>
          )}

          {menu.foto ? (
            <img
              src={menu.foto}
              alt={menu.nama}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-110 group-hover:-rotate-2"
            />
          ) : (
            <div className="transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-110 group-hover:-rotate-4">
              <MenuIllustration
                kind={menu.ilustrasi}
                categoryId={menu.kategoriId}
                onDarkBg={isBlueCard}
                size={170}
              />
            </div>
          )}

          <span className="font-heading tabular-nums absolute right-4 bottom-4 z-10 bg-[#111218] text-white px-4 py-2 rounded-full font-bold text-[15px] shadow-md">
            {formatRupiah(menu.harga)}
          </span>
        </div>

        {/* Body */}
        <div className="p-6 sm:px-[26px] sm:pb-7 flex-1 flex flex-col">
          <span className="font-heading text-xs tracking-[0.22em] uppercase text-[#2B3FC0]">
            {categoryName}
          </span>
          <h3 className="font-heading mt-2.5 mb-2 text-2xl font-bold tracking-[-0.01em] text-[#111218]">
            {menu.nama}
          </h3>
          <p className="m-0 text-sm leading-relaxed text-[#4a4d5c] flex-1">
            {menu.deskripsi}
          </p>

          {menu.varian.length > 0 && (
            <div className="flex gap-1.5 flex-wrap mt-3.5">
              {menu.varian.map((v) => (
                <span
                  key={v}
                  className="border border-[#C9D0F5] text-[#2B3FC0] text-xs px-2.5 py-1 rounded-full"
                >
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>
      </button>
    </motion.article>
  );
};
