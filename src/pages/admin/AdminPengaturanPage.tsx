import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageMeta } from '../../components/ui/PageMeta';
import { KopungDatabase } from '../../types/kopung';

export const AdminPengaturanPage: React.FC = () => {
  const { db, editSettings, importDatabaseJson, resetAllData, showToast } =
    useKopung();

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const importRef = useRef<HTMLInputElement>(null);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPw !== db.settings.adminPassword) {
      showToast('Password saat ini tidak cocok.', 'error');
      return;
    }
    if (newPw.trim().length < 4) {
      showToast('Password baru minimal 4 karakter.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast('Konfirmasi password baru tidak sama.', 'error');
      return;
    }
    editSettings({ adminPassword: newPw });
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    showToast('Password admin berhasil diperbarui', 'success');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kopung-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File cadangan JSON berhasil diunduh', 'success');
  };

  const handleImportJson = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as KopungDatabase;
        if (!parsed.settings || !Array.isArray(parsed.menus)) {
          showToast('Format file cadangan tidak valid.', 'error');
          return;
        }
        importDatabaseJson(parsed);
        showToast('Data berhasil dipulihkan dari cadangan', 'success');
      } catch {
        showToast('Gagal membaca file JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <>
      <PageMeta title={`Pengaturan — Admin ${db.settings.namaKedai}`} />

      <div className="mb-7">
        <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
          Pengaturan
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
          Keamanan akses admin serta cadangan data website.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Change Admin Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-4"
        >
          <b className="font-heading text-lg block">Ganti password admin</b>
          <p className="text-xs text-[#6b7094] m-0">
            Disimpan di penyimpanan lokal browser. Default bawaan adalah{' '}
            <b>admin123</b>.
          </p>

          <div>
            <label
              htmlFor="pw-old"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Password saat ini
            </label>
            <input
              id="pw-old"
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="pw-new"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Password baru
            </label>
            <input
              id="pw-new"
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="pw-conf"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Ulangi password baru
            </label>
            <input
              id="pw-conf"
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>

          <button
            type="submit"
            className="font-heading px-6 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
          >
            Perbarui password
          </button>
        </form>

        {/* Backup & Reset */}
        <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-5">
          <div>
            <b className="font-heading text-lg block">Cadangan &amp; Migrasi</b>
            <p className="text-xs text-[#6b7094] mt-1 mb-4 leading-relaxed">
              Seluruh menu, kategori, catatan, dan pengaturan tersimpan rapi di
              satu struktur data terpusat agar mudah diekspor atau dipindahkan
              ke database nanti.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="font-heading inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111218] text-white text-sm font-medium hover:bg-[#2B3FC0] transition-colors cursor-pointer"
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
                onClick={() => importRef.current?.click()}
                className="font-heading inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D3D8F3] text-sm font-medium text-[#111218] hover:bg-[#F6F7FE] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Impor JSON
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E3E6F7]">
            <b className="font-heading text-base block text-[#C73030]">
              Kembalikan data awal
            </b>
            <p className="text-xs text-[#6b7094] mt-1 mb-3.5 leading-relaxed">
              Menghapus semua perubahan lokal dan mengembalikan daftar menu,
              catatan, foto, serta pengaturan bawaan Kopung.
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
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset semua data ke bawaan?"
        description="Menu tambahan, foto yang diunggah, dan catatan pengunjung baru akan dihapus dan dikembalikan ke data awal Kopung."
        confirmLabel="Reset data"
        cancelLabel="Batal"
        variant="danger"
        icon="trash"
        onConfirm={() => {
          resetAllData();
          setResetOpen(false);
          showToast('Data dikembalikan ke bawaan awal', 'success');
        }}
        onCancel={() => setResetOpen(false)}
      />
    </>
  );
};
