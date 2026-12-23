import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useKopung } from '../../context/KopungContext';
import { LogoMark } from '../../components/LogoMark';
import { PageMeta } from '../../components/ui/PageMeta';

export const AdminLoginPage: React.FC = () => {
  const { isAuthenticated, loginAdmin, db, showToast } = useKopung();
  const navigate = useNavigate();
  const [password, setPassword] = useState('admin123');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (loginAdmin(password, remember)) {
      showToast('Berhasil masuk ke panel admin.', 'success');
      navigate('/admin', { replace: true });
    } else {
      setError('Password salah. Coba periksa kembali.');
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111218] grid grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      <PageMeta title={`Masuk Admin — ${db.settings.namaKedai}`} />

      {/* Left Blue Panel with Checkerboard */}
      <div className="bg-[#2B3FC0] relative overflow-hidden flex items-center justify-center min-h-[260px] lg:min-h-screen py-14 px-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[42%] bg-checker-login"
        />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 text-center flex flex-col items-center"
        >
          <LogoMark size="xl" forceColor="cream" />
          <div className="font-heading text-[#DDE3FF] tracking-[0.2em] text-xs mt-7">
            PANEL ADMIN
          </div>
        </motion.div>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-7 sm:p-12 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="w-full max-w-[360px]"
        >
          <h1 className="font-heading m-0 text-4xl font-bold tracking-[-0.02em] text-[#111218]">
            Masuk
          </h1>
          <p className="text-[#6b7094] text-sm mt-2 mb-0">
            Kelola menu, halaman, dan catatan Kopung.
          </p>

          <form onSubmit={handleSubmit} className="mt-8">
            <label
              htmlFor="admin-password"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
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
              </p>
            )}

            <label className="flex items-center justify-between my-5 text-sm text-[#111218] cursor-pointer">
              <span>Ingat di perangkat ini</span>
              <button
                type="button"
                role="switch"
                aria-checked={remember}
                onClick={() => setRemember((v) => !v)}
                className={`w-10 h-6 rounded-full relative transition-colors cursor-pointer ${
                  remember ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                    remember ? 'right-1' : 'left-1'
                  }`}
                />
              </button>
            </label>

            <button
              type="submit"
              className="font-heading w-full py-3.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.02] transition-transform cursor-pointer"
            >
              Masuk
            </button>
          </form>

          <div className="bg-[#FFF3B8] text-[#111218] rounded-xl px-4 py-3.5 text-[13px] leading-relaxed mt-6">
            Mode demo: password bawaan <b>admin123</b>. Ganti sebelum website
            dipublikasikan.
          </div>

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
