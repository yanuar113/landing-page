import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { LogoMark } from '../../components/LogoMark';
import { PageMeta } from '../../components/ui/PageMeta';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { validateAdminPasswordStrength } from '../../shared/validation';

export const AdminLoginPage: React.FC = () => {
  const {
    isAuthenticated,
    authStatus,
    refreshAuthStatus,
    loginAdmin,
    setupAdmin,
    db,
    showToast,
  } = useKopung();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const isSetupMode = Boolean(authStatus?.setupRequired);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownSec > 0) return;
    if (!password) {
      setError('Masukkan password admin.');
      return;
    }

    setSubmitting(true);
    setError('');
    const res = await loginAdmin(password);
    setSubmitting(false);

    if (res.ok) {
      setPassword('');
      showToast('Berhasil masuk ke panel admin.', 'success');
      navigate('/admin', { replace: true });
    } else {
      setError(res.error || 'Password salah. Coba periksa kembali.');
      if (res.retryAfterSec && res.retryAfterSec > 0) {
        setCooldownSec(res.retryAfterSec);
      }
      // Refresh status in case setup state changed on server
      void refreshAuthStatus();
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const strength = validateAdminPasswordStrength(password);
    if (!strength.ok) {
      setError(strength.error || 'Password belum memenuhi syarat keamanan.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sama.');
      return;
    }

    setSubmitting(true);
    setError('');
    const res = await setupAdmin(password);
    setSubmitting(false);

    if (res.ok) {
      setPassword('');
      setConfirmPassword('');
      showToast('Password admin berhasil dibuat.', 'success');
      navigate('/admin', { replace: true });
    } else {
      setError(res.error || 'Gagal menyiapkan password admin.');
      void refreshAuthStatus();
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111218] grid grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      <PageMeta
        title={`${isSetupMode ? 'Siapkan Admin' : 'Masuk Admin'} — ${db.settings.namaKedai}`}
        description="Halaman masuk panel admin Kedai Kopi Kopung."
        robots="noindex, nofollow, noarchive"
      />

      {/* Left Navy Panel with Checkerboard */}
      <div className="bg-[#1B2C57] relative overflow-hidden flex items-center justify-center min-h-[260px] lg:min-h-screen py-14 px-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[42%] bg-checker-login opacity-75"
        />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 text-center flex flex-col items-center"
        >
          <div className="w-[180px] h-[180px] rounded-full bg-[#1B2C57] border border-[#D8C2A9]/35 overflow-hidden shadow-2xl flex items-center justify-center">
            <LogoMark variant="fill" />
          </div>
          <div className="font-heading text-[#D8C2A9] tracking-[0.22em] text-xs mt-7">
            PANEL ADMIN
          </div>
        </motion.div>
      </div>

      {/* Right Login / First-Run Setup Form */}
      <div className="flex items-center justify-center p-7 sm:p-12 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="w-full max-w-[360px]"
        >
          {authStatus === null ? (
            <div className="py-12 text-center text-sm text-[#6b7094]">
              Memeriksa status keamanan server…
            </div>
          ) : isSetupMode ? (
            <>
              <h1 className="font-heading m-0 text-3xl font-bold tracking-[-0.02em] text-[#111218]">
                Siapkan Admin
              </h1>
              <p className="text-[#6b7094] text-sm mt-2 mb-0 leading-relaxed">
                Buat password admin pertama untuk mengunci akses panel Kopung.
                Password disimpan aman dalam bentuk hash di server.
              </p>

              <form onSubmit={handleSetup} className="mt-7 space-y-4">
                <div>
                  <label
                    htmlFor="setup-password"
                    className="block text-xs text-[#6b7094] mb-1.5"
                  >
                    Password admin baru
                  </label>
                  <PasswordInput
                    id="setup-password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Minimal 10 karakter (huruf & angka)"
                    className="w-full px-3.5 py-3 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm"
                    className="block text-xs text-[#6b7094] mb-1.5"
                  >
                    Ulangi password admin
                  </label>
                  <PasswordInput
                    id="setup-confirm"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Ulangi password baru"
                    className="w-full px-3.5 py-3 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[#C73030] bg-[#FFE3E3] px-3.5 py-2.5 rounded-xl"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="font-heading w-full py-3.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.02] transition-transform disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Menyimpan…' : 'Aktifkan Panel Admin'}
                </button>
              </form>

              <p className="text-xs text-[#6b7094] leading-relaxed mt-5">
                Formulir ini hanya muncul sekali sebelum password pertama dibuat
                (atau sebelum variabel <code>ADMIN_PASSWORD</code> /{' '}
                <code>ADMIN_PASSWORD_HASH</code> diatur di server).
              </p>
            </>
          ) : (
            <>
              <h1 className="font-heading m-0 text-4xl font-bold tracking-[-0.02em] text-[#111218]">
                Masuk
              </h1>
              <p className="text-[#6b7094] text-sm mt-2 mb-0">
                Kelola menu, halaman, dan catatan Kopung.
              </p>

              <form onSubmit={handleLogin} className="mt-8">
                <label
                  htmlFor="admin-password"
                  className="block text-xs text-[#6b7094] mb-1.5"
                >
                  Password
                </label>
                <PasswordInput
                  id="admin-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Masukkan password admin"
                  className="w-full px-3.5 py-3 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
                />

                {error && (
                  <p
                    role="alert"
                    className="mt-3 text-xs font-medium text-[#C73030] bg-[#FFE3E3] px-3.5 py-2.5 rounded-xl"
                  >
                    {error}
                    {cooldownSec > 0 ? ` (Tunggu ${cooldownSec} detik)` : ''}
                  </p>
                )}

                <p className="text-xs text-[#6b7094] mt-4 mb-5 leading-relaxed">
                  Sesi login hanya disimpan di memori tab ini dan berakhir
                  otomatis saat halaman dimuat ulang atau tidak aktif.
                </p>

                <button
                  type="submit"
                  disabled={submitting || cooldownSec > 0}
                  className="font-heading w-full py-3.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.02] transition-transform disabled:opacity-60 cursor-pointer"
                >
                  {cooldownSec > 0
                    ? `Tunggu ${cooldownSec} detik`
                    : submitting
                    ? 'Memverifikasi…'
                    : 'Masuk'}
                </button>
              </form>
            </>
          )}

          <Link
            to="/"
            className="inline-block mt-6 text-sm text-[#3B54FF] hover:underline"
          >
            ← Kembali ke website
          </Link>
        </motion.div>
      </div>
    </div>
  );
};
