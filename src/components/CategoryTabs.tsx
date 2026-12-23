import React from 'react';
import { Category } from '../types/kopung';

interface CategoryTabsProps {
  categories: Category[];
  activeId: string;
  onChange: (id: string) => void;
  tone?: 'light' | 'dark';
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  categories,
  activeId,
  onChange,
  tone = 'light',
}) => {
  const tabs = [{ id: 'semua', nama: 'Semua' }, ...categories];

  return (
    <div
      role="tablist"
      aria-label="Filter kategori menu"
      className="font-heading flex items-center gap-2 flex-wrap text-sm"
    >
      {tabs.map((tab) => {
        const isActive = activeId === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`px-5 py-2.5 rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3B54FF] ${
              isActive
                ? 'bg-[#111218] text-white font-medium shadow-sm'
                : tone === 'light'
                ? 'border border-[#111218] text-[#111218] hover:bg-[#111218]/5'
                : 'border border-white/25 text-white hover:bg-white/10'
            }`}
          >
            {tab.nama}
          </button>
        );
      })}
    </div>
  );
};
