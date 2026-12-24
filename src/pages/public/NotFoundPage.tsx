import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Coffee } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { PageMeta } from '../../components/ui/PageMeta';
import { heroTextVariants } from '../../utils/motion';

export const NotFoundPage: React.FC = () => {
  const { db } = useKopung();

  return (
    <>
      <PageMeta
        title={`Halaman Tidak Ditemukan — ${db.settings.namaKedai}`}
        description="Halaman yang kamu cari tidak tersedia. Kembali ke beranda atau lihat daftar menu Kedai Kopi Kopung."
        robots="noindex, follow"
      />

      <section className="max-w-[1280px] mx-auto px-4 sm:px-10 py-16 sm:py-28 min-h-[65vh] flex items-center justify-center">
        <motion.div
          variants={heroTextVariants}
          initial="hidden"
          animate="visible"
          className="text-center max-w-[560px]"
        >
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1B2C57] border border-white/12 text-[#D8C2A9] mb-6 shadow-lg">
            <Coffee className="w-7 h-7" aria-hidden="true" />
          </div>

          <span className="font-heading font-semibold text-xs tracking-[0.22em] uppercase text-[#7F93FF] block">
            Error 404
          </span>

          <h1 className="font-heading mt-3 mb-4 text-[36px] sm:text-[60px] font-bold leading-[1.05] tracking-[-0.03em] text-white">
            Meja ini{' '}
            <span className="font-editorial font-normal text-[#7F93FF]">
              kosong.
            </span>
          </h1>

          <p className="text-[#AAB0D6] text-sm sm:text-base leading-relaxed mb-8 m-0">
            Halaman yang kamu buka tidak ditemukan atau sudah dipindahkan. Yuk kembali ke beranda atau langsung cek menu Kopung.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="font-heading inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-105 transition-transform"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Kembali ke Beranda
            </Link>
            <Link
              to="/menu"
              className="font-heading inline-flex items-center justify-center px-6 py-3 rounded-full border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors"
            >
              Lihat Menu
            </Link>
          </div>
        </motion.div>
      </section>
    </>
  );
};
