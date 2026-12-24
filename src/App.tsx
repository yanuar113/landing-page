import React, { Suspense, useEffect } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { KopungProvider } from './context/KopungContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ui/Toast';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import {
  loadKontakPage,
  loadMenuPage,
  loadTentangPage,
} from './utils/routePreload';

// Lazy-load secondary public routes to keep initial "/" bundle lean
const MenuPage = React.lazy(() =>
  loadMenuPage().then((m) => ({ default: m.MenuPage }))
);
const TentangPage = React.lazy(() =>
  loadTentangPage().then((m) => ({ default: m.TentangPage }))
);
const KontakPage = React.lazy(() =>
  loadKontakPage().then((m) => ({ default: m.KontakPage }))
);
const NotFoundPage = React.lazy(() =>
  import('./pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

// Lazy-load admin routes so public visitors do not download CMS code
const AdminLayout = React.lazy(() =>
  import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = React.lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminMenuPage = React.lazy(() =>
  import('./pages/admin/AdminMenuPage').then((m) => ({ default: m.AdminMenuPage }))
);
const AdminKategoriPage = React.lazy(() =>
  import('./pages/admin/AdminKategoriPage').then((m) => ({ default: m.AdminKategoriPage }))
);
const AdminHalamanPage = React.lazy(() =>
  import('./pages/admin/AdminHalamanPage').then((m) => ({ default: m.AdminHalamanPage }))
);
const AdminLogoPage = React.lazy(() =>
  import('./pages/admin/AdminLogoPage').then((m) => ({ default: m.AdminLogoPage }))
);
const AdminFotoTentangPage = React.lazy(() =>
  import('./pages/admin/AdminFotoTentangPage').then((m) => ({
    default: m.AdminFotoTentangPage,
  }))
);
const AdminCatatanPage = React.lazy(() =>
  import('./pages/admin/AdminCatatanPage').then((m) => ({ default: m.AdminCatatanPage }))
);
const AdminPengaturanPage = React.lazy(() =>
  import('./pages/admin/AdminPengaturanPage').then((m) => ({
    default: m.AdminPengaturanPage,
  }))
);

const PublicRouteFallback: React.FC = () => (
  <div className="min-h-[60vh] bg-[#0E1736] flex items-center justify-center p-6">
    <p className="text-[13px] font-medium text-[#AAB0D6]">Memuat halaman…</p>
  </div>
);

const AdminRouteFallback: React.FC = () => (
  <div className="min-h-screen bg-[#EEF0FB] flex items-center justify-center p-6">
    <p className="text-[13px] font-medium text-[#1b2c57]/70">Memuat panel admin…</p>
  </div>
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant' as ScrollBehavior,
    });
  }, [pathname]);
  return null;
};

/**
 * Compatibility redirect for legacy HashRouter links (e.g. "/#/menu" -> "/menu").
 */
const LegacyHashRedirect: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const rawHash = window.location.hash;
    if (rawHash && rawHash.startsWith('#/')) {
      const target = rawHash.slice(1);
      if (target.startsWith('/') && !target.startsWith('//')) {
        navigate(target, { replace: true });
      }
    }
  }, [navigate]);

  return null;
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <KopungProvider>
          <BrowserRouter>
            <LegacyHashRedirect />
            <ScrollToTop />
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/menu"
                  element={
                    <Suspense fallback={<PublicRouteFallback />}>
                      <MenuPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/tentang"
                  element={
                    <Suspense fallback={<PublicRouteFallback />}>
                      <TentangPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/kontak"
                  element={
                    <Suspense fallback={<PublicRouteFallback />}>
                      <KontakPage />
                    </Suspense>
                  }
                />
                <Route
                  path="*"
                  element={
                    <Suspense fallback={<PublicRouteFallback />}>
                      <NotFoundPage />
                    </Suspense>
                  }
                />
              </Route>

              {/* Admin Login */}
              <Route
                path="/admin/login"
                element={
                  <Suspense fallback={<AdminRouteFallback />}>
                    <AdminLoginPage />
                  </Suspense>
                }
              />

              {/* Protected Admin Dashboard Routes */}
              <Route
                path="/admin"
                element={
                  <Suspense fallback={<AdminRouteFallback />}>
                    <AdminLayout />
                  </Suspense>
                }
              >
                <Route index element={<AdminMenuPage />} />
                <Route path="menu" element={<AdminMenuPage />} />
                <Route path="kategori" element={<AdminKategoriPage />} />
                <Route path="halaman" element={<AdminHalamanPage />} />
                <Route path="logo" element={<AdminLogoPage />} />
                <Route path="foto-tentang" element={<AdminFotoTentangPage />} />
                <Route path="catatan" element={<AdminCatatanPage />} />
                <Route path="pengaturan" element={<AdminPengaturanPage />} />
              </Route>
            </Routes>
            <ScrollToTopButton />
            <ToastContainer />
          </BrowserRouter>
        </KopungProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
