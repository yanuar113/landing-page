import React, { useEffect } from 'react';
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { KopungProvider } from './context/KopungContext';
import { ToastContainer } from './components/ui/Toast';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { HomePage } from './pages/public/HomePage';
import { MenuPage } from './pages/public/MenuPage';
import { TentangPage } from './pages/public/TentangPage';
import { KontakPage } from './pages/public/KontakPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminMenuPage } from './pages/admin/AdminMenuPage';
import { AdminKategoriPage } from './pages/admin/AdminKategoriPage';
import { AdminHalamanPage } from './pages/admin/AdminHalamanPage';
import { AdminLogoPage } from './pages/admin/AdminLogoPage';
import { AdminFotoTentangPage } from './pages/admin/AdminFotoTentangPage';
import { AdminCatatanPage } from './pages/admin/AdminCatatanPage';
import { AdminPengaturanPage } from './pages/admin/AdminPengaturanPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <KopungProvider>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/tentang" element={<TentangPage />} />
              <Route path="/kontak" element={<KontakPage />} />
            </Route>

            {/* Admin Login */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminMenuPage />} />
              <Route path="kategori" element={<AdminKategoriPage />} />
              <Route path="halaman" element={<AdminHalamanPage />} />
              <Route path="logo" element={<AdminLogoPage />} />
              <Route path="foto-tentang" element={<AdminFotoTentangPage />} />
              <Route path="catatan" element={<AdminCatatanPage />} />
              <Route path="pengaturan" element={<AdminPengaturanPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer />
        </HashRouter>
      </KopungProvider>
    </MotionConfig>
  );
}
