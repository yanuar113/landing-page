import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { LogoMark } from '../LogoMark';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const ADMIN_NAV = [
  { to: '/admin', label: 'Kelola Menu', end: true, matchPaths: ['/admin', '/admin/menu'] },
  { to: '/admin/kategori', label: 'Kategori', end: false },
  { to: '/admin/halaman', label: 'Halaman & Info Kedai', end: false },
  { to: '/admin/logo', label: 'Logo & Identitas', end: false },
  { to: '/admin/foto-tentang', label: 'Foto & Galeri', end: false },
  { to: '/admin/catatan', label: 'Moderasi Catatan', end: false, badge: true },
  { to: '/admin/pengaturan', label: 'Pengaturan', end: false },
];

export const AdminSidebar: React.FC = () => {
  const { newNotesCount, logoutAdmin } = useKopung();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleConfirmLogout = () => {
    setLogoutOpen(false);
    void (async () => {
      await logoutAdmin();
      navigate('/admin/login');
    })();
  };

  const navContent = (onItemClick?: () => void) => (
    <>
      <div className="flex items-center gap-2.5 px-2 pb-7">
        <LogoMark size="sm" />
        <span className="font-heading text-[10px] tracking-wider bg-[#1B2C57] text-[#D8C2A9] border border-white/10 px-2.5 py-1 rounded-full font-semibold">
          ADMIN
        </span>
      </div>

      <nav aria-label="Menu admin" className="flex flex-col gap-1.5 flex-1">
        {ADMIN_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onItemClick}
            className={({ isActive }) => {
              const active = item.matchPaths
                ? item.matchPaths.includes(pathname)
                : isActive;
              return `flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${
                active
                  ? 'bg-[#3B54FF] text-white font-medium'
                  : 'text-[#AAB0D6] hover:bg-white/8 hover:text-white'
              }`;
            }}
          >
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && newNotesCount > 0 && (
              <span className="bg-[#FF6B6B] text-white text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums">
                {newNotesCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-6 flex flex-col gap-1.5 border-t border-white/10">
        <Link
          to="/"
          onClick={onItemClick}
          className="flex items-center justify-between px-4 py-3 rounded-xl text-sm text-[#AAB0D6] hover:bg-white/8 hover:text-white transition-colors"
        >
          <span>Lihat website</span>
          <span aria-hidden="true">↗</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            onItemClick?.();
            setLogoutOpen(true);
          }}
          className="flex items-center px-4 py-3 rounded-xl text-sm text-[#AAB0D6] hover:bg-white/8 hover:text-white transition-colors text-left cursor-pointer"
        >
          Keluar
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[250px] shrink-0 bg-[#0E1736] text-white px-5 py-7 flex-col min-h-screen sticky top-0 h-screen">
        {navContent()}
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#0E1736] text-white px-4 py-3 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <LogoMark size="xs" />
          <span className="font-heading text-[10px] bg-[#1B2C57] text-[#D8C2A9] px-2 py-0.5 rounded-full font-semibold">
            ADMIN
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka menu admin"
          className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Slide-out Sidebar (opens from right to match menu button) */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-[70] flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[268px] max-w-[85vw] h-full bg-[#0E1736] text-white px-5 py-6 flex flex-col border-l border-white/10 shadow-[-20px_0_48px_rgba(0,0,0,0.45)]"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu admin"
                className="absolute right-4 top-5 w-9 h-9 rounded-xl bg-white/10 hover:bg-white/18 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {navContent(() => setMobileOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari admin?"
        description="Sesi di perangkat ini akan diakhiri."
        confirmLabel="Keluar"
        cancelLabel="Tetap di sini"
        variant="primary"
        icon="logout"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </>
  );
};
