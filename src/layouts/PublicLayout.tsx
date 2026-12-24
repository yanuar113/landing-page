import React from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { FloatingMenuPaper } from '../components/FloatingMenuPaper';
import { REVEAL_EASE } from '../utils/motion';

export const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0E1736] text-white flex flex-col overflow-x-clip">
      <Navbar />
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: REVEAL_EASE }}
        className="flex-1"
      >
        <Outlet />
      </motion.main>
      <Footer />
      <FloatingMenuPaper />
    </div>
  );
};
