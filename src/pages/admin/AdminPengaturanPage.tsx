import React, { useRef, useState } from 'react';
import {
  Download,
  History,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageMeta } from '../../components/ui/PageMeta';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { validateAdminPasswordStrength } from '../../shared/validation';

export const AdminPengaturanPage: React.FC = () => {
  const {
    db,
    securityStatus,
    changePassword,
    editSettings,
    exportBackup,
    importBackup,
    resetAllData,
    legacyBackupSummary,
    importLegacyLocalData,
    showToast,
  } = useKopung();

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [legacyImportOpen, setLegacyImportOpen] = useState(false);
  const [busyBackup, setBusyBackup] = useState(false);

  const importRef = useRef<HTMLInputElement>(null);

  const envOverride = Boolean(securityStatus?.envPasswordOverride);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwSaving || envOverride) return;

    if (!currentPw) {
      showToast('Masukkan password saat ini.', 'error');
      return;
    }
    const strength = validateAdminPasswordStrength(newPw);
    if (!strength.ok) {
      showToast(strength.error || 'Password baru belum memenuhi syarat keamanan.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast('Konfirmasi password baru tidak sama.', 'error');
      return;
    }

    setPwSaving(true);
    const res = await changePassword(currentPw, newPw);
    setPwSaving(false);

    if (res.ok) {
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      showToast('Password admin berhasil diperbarui', 'success');
    } else {
      showToast(res.error || 'Gagal memperbarui password admin.', 'error');
    }
  };

  const handleToggleAutoApprove = async () => {
    const next = !db.settings.commentAutoApprove;
    const res = await editSettings({ commentAutoApprove: next });
    if (res.ok) {
      showToast(
        next
          ? 'Catatan baru sekarang langsung tayang otomatis.'
          : 'Catatan baru wajib disetujui admin sebelum tayang.',
        'success'
      );
    } else {
      showToast(res.error || 'Gagal menyimpan pengaturan moderasi.', 'error');
    }
  };

  const handleToggleBoardOpen = async () => {
    const next = !(db.settings.notesBoardOpen !== false);
    const res = await editSettings({ notesBoardOpen: next });
    if (res.ok) {
      showToast(
        next
          ? 'Papan catatan pengunjung sekarang dibuka kembali.'
          : 'Papan catatan pengunjung ditutup sementara.',
        'success'
      );
    } else {
      showToast(res.error || 'Gagal menyimpan status papan catatan.', 'error');
    }
  };

  const handleExportJson = async () => {
    if (busyBackup) return;
    setBusyBackup(true);
    const res = await exportBackup();
    setBusyBackup(false);
    if (!res.ok || !res.data) {
      showToast(res.error || 'Gagal mengunduh cadangan dari server.', 'error');
      return;
    }
    const blob = new Blob([JSON.stringify(res.data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kopung-backup-v2-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File cadangan aman (v2, tanpa kredensial) berhasil diunduh', 'success');
  };

  const handleImportJson = (file?: File) => {
    if (!file || busyBackup) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Ukuran file cadangan terlalu besar (maksimal 4 MB).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      void (async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          setBusyBackup(true);
          const res = await importBackup(parsed);
          setBusyBackup(false);
          if (res.ok) {
            showToast(
              `Data berhasil dipulihkan (format v${res.data?.sourceVersion ?? 2}).`,
              'success'
            );
          } else {
            showToast(res.error || 'Format file cadangan tidak valid.', 'error');
          }
        } catch {
          setBusyBackup(false);
          showToast('Gagal membaca file JSON.', 'error');
        }
      })();
    };
    reader.readAsText(file);
  };

  const handleImportLegacyLocal = async () => {
    setLegacyImportOpen(false);
    if (busyBackup) return;
    setBusyBackup(true);
    const res = await importLegacyLocalData();
    setBusyBackup(false);
    if (res.ok) {
      showToast(
        'Data lokal lama berhasil diimpor ke server. Salinan lama di browser tetap tidak dihapus.',
        'success'
      );
    } else {
      showToast(res.error || 'Gagal mengimpor data lama dari browser.', 'error');
    }
  };

  return (
    <>
      <PageMeta title={`Pengaturan — Admin ${db.settings.namaKedai}`} />

      <div className="mb-7">
        <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
          Pengaturan
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
          Keamanan akses admin, moderasi catatan, dan cadangan data server.
        </p>
      </div>

      {/* Security & Moderation Overview */}
      <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EEF0FB] text-[#1B2C57] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <b className="font-heading text-base block text-[#111218]">
              Ringkasan Keamanan Server
            </b>
            <div className="text-xs text-[#6b7094] mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 leading-relaxed">
              <span>
                Verifikasi anti-bot Turnstile:{' '}
                <strong className="text-[#111218]">
                  {securityStatus?.turnstileEnabled ? 'Aktif' : 'Belum diaktifkan'}
                </strong>
              </span>
              <span>
                Penyimpanan:{' '}
                <strong className="text-[#111218]">Server (file atomik)</strong>
              </span>
              <span className="tabular-nums">
                Sesi admin aktif:{' '}
                <strong className="text-[#111218]">
                  {securityStatus?.activeSessions ?? 1}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 shrink-0 lg:items-end">
          <label className="flex items-center justify-between lg:justify-end gap-3 text-sm text-[#111218] cursor-pointer">
            <span className="text-xs sm:text-sm font-medium">
              Buka papan catatan pengunjung
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={db.settings.notesBoardOpen !== false}
              onClick={() => void handleToggleBoardOpen()}
              className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer shrink-0 ${
                db.settings.notesBoardOpen !== false ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                  db.settings.notesBoardOpen !== false ? 'right-1' : 'left-1'
                }`}
              />
            </button>
          </label>

          <label className="flex items-center justify-between lg:justify-end gap-3 text-sm text-[#111218] cursor-pointer">
            <span className="text-xs sm:text-sm font-medium">
              Tayangkan catatan baru otomatis
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={db.settings.commentAutoApprove}
              onClick={() => void handleToggleAutoApprove()}
              className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer shrink-0 ${
                db.settings.commentAutoApprove ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                  db.settings.commentAutoApprove ? 'right-1' : 'left-1'
                }`}
              />
            </button>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Change Admin Password */}
        <form
          onSubmit={(e) => void handlePasswordSubmit(e)}
          className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-4"
        >
          <b className="font-heading text-lg block">Ganti password admin</b>
          <p className="text-xs text-[#6b7094] m-0 leading-relaxed">
            {envOverride
              ? 'Password saat ini dikunci oleh konfigurasi lingkungan server (ADMIN_PASSWORD / ADMIN_PASSWORD_HASH). Perbarui nilainya dari pengaturan secret server.'
              : 'Password di-hash menggunakan scrypt di server. Mengganti password akan mencabut seluruh sesi admin lain.'}
          </p>

          <div>
            <label
              htmlFor="pw-old"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Password saat ini
            </label>
            <PasswordInput
              id="pw-old"
              autoComplete="current-password"
              disabled={envOverride}
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white disabled:bg-[#F5F6FC] disabled:text-[#8E94B2]"
            />
          </div>

          <div>
            <label
              htmlFor="pw-new"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Password baru (min. 10 karakter, huruf &amp; angka)
            </label>
            <PasswordInput
              id="pw-new"
              autoComplete="new-password"
              disabled={envOverride}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white disabled:bg-[#F5F6FC] disabled:text-[#8E94B2]"
            />
          </div>

          <div>
            <label
              htmlFor="pw-conf"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Ulangi password baru
            </label>
            <PasswordInput
              id="pw-conf"
              autoComplete="new-password"
              disabled={envOverride}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white disabled:bg-[#F5F6FC] disabled:text-[#8E94B2]"
            />
          </div>

          <button
            type="submit"
            disabled={envOverride || pwSaving}
            className="font-heading px-6 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform disabled:opacity-50 disabled:hover:scale-100 cursor-pointer"
          >
            {pwSaving ? 'Memperbarui…' : 'Perbarui password'}
          </button>
        </form>

        {/* Backup & Reset */}
        <div className="space-y-5">
          <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-5">
            <div>
              <b className="font-heading text-lg block">
                Cadangan &amp; Pemulihan (v2)
              </b>
              <p className="text-xs text-[#6b7094] mt-1 mb-4 leading-relaxed">
                File ekspor v2 hanya berisi menu, kategori, foto, pengaturan
                publik, dan catatan — tanpa password, hash, atau token sesi.
                Impor mendukung file v2 maupun cadangan lama v1 yang valid.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busyBackup}
                  onClick={() => void handleExportJson()}
                  className="font-heading inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111218] text-white text-sm font-medium hover:bg-[#2B3FC0] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Ekspor JSON
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    handleImportJson(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={busyBackup}
                  onClick={() => importRef.current?.click()}
                  className="font-heading inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D3D8F3] text-sm font-medium text-[#111218] hover:bg-[#F6F7FE] disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Impor JSON
                </button>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E3E6F7]">
              <b className="font-heading text-base block text-[#C73030]">
                Kembalikan konten awal
              </b>
              <p className="text-xs text-[#6b7094] mt-1 mb-3.5 leading-relaxed">
                Mengembalikan daftar menu, catatan, foto, dan teks bawaan
                Kopung di server. Password admin tetap dipertahankan.
              </p>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="font-heading inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFE3E3] text-[#C73030] text-sm font-medium hover:bg-[#C73030] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset ke data bawaan
              </button>
            </div>
          </div>

          {legacyBackupSummary && (
            <div className="bg-[#FFF9DB] rounded-[18px] p-5 border border-[#F0DC82] flex items-start gap-3">
              <History
                className="w-5 h-5 text-[#7A5D00] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex-1">
                <b className="font-heading text-sm block text-[#111218]">
                  Data lama di browser terdeteksi
                </b>
                <p className="text-xs text-[#4a4d5c] mt-1 mb-3 leading-relaxed tabular-nums">
                  Ditemukan {legacyBackupSummary.menuCount} menu,{' '}
                  {legacyBackupSummary.categoryCount} kategori, dan{' '}
                  {legacyBackupSummary.noteCount} catatan di penyimpanan lokal
                  lama. Anda dapat mengimpornya ke server (password lama akan
                  diabaikan, dan salinan di browser tidak dihapus).
                </p>
                <button
                  type="button"
                  disabled={busyBackup}
                  onClick={() => setLegacyImportOpen(true)}
                  className="font-heading px-4 py-2 rounded-full bg-[#111218] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  Impor data lama ke server
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset semua konten ke bawaan?"
        description="Menu tambahan, foto yang diunggah, dan catatan pengunjung akan dikembalikan ke data awal Kopung. Password admin Anda tidak berubah."
        confirmLabel="Reset data"
        cancelLabel="Batal"
        variant="danger"
        icon="trash"
        onConfirm={() => {
          setResetOpen(false);
          void (async () => {
            const res = await resetAllData();
            if (res.ok) {
              showToast('Konten dikembalikan ke bawaan awal', 'success');
            } else {
              showToast(res.error || 'Gagal mereset data.', 'error');
            }
          })();
        }}
        onCancel={() => setResetOpen(false)}
      />

      <ConfirmDialog
        open={legacyImportOpen}
        title="Impor data lama dari browser?"
        description="Data server saat ini akan diganti dengan konten dari penyimpanan lokal lama (tanpa menyalin password lama). Salinan di browser tetap aman tidak dihapus."
        confirmLabel="Impor sekarang"
        cancelLabel="Batal"
        variant="primary"
        icon="logout"
        onConfirm={() => void handleImportLegacyLocal()}
        onCancel={() => setLegacyImportOpen(false)}
      />
    </>
  );
};
