import React, { useRef, useState } from 'react';
import { useKopung } from '../../context/KopungContext';
import { LogoMark } from '../../components/LogoMark';
import { PageMeta } from '../../components/ui/PageMeta';
import { LogoColorMode } from '../../types/kopung';
import { sanitizeSvgContent } from '../../utils/formatters';

export const AdminLogoPage: React.FC = () => {
  const { db, editSettings, showToast } = useKopung();
  const s = db.settings;

  const [namaKedai, setNamaKedai] = useState(s.namaKedai);
  const [tagline, setTagline] = useState(s.tagline);
  const [instagram, setInstagram] = useState(s.instagram);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoFile = (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran file logo maksimal 2 MB.', 'error');
      return;
    }

    const isSvg =
      file.type === 'image/svg+xml' ||
      file.name.toLowerCase().endsWith('.svg');
    const isPng = file.type === 'image/png';

    if (!isSvg && !isPng) {
      showToast('Gunakan file SVG atau PNG transparan.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => showToast('Gagal membaca file logo.', 'error');
    reader.onload = () => {
      const content = String(reader.result || '');
      if (isSvg) {
        const cleaned = sanitizeSvgContent(content);
        if (!cleaned) {
          showToast('File SVG tidak valid.', 'error');
          return;
        }
        editSettings({ logoCustom: cleaned, logoType: 'svg' });
        showToast('Logo SVG berhasil diperbarui', 'success');
      } else {
        editSettings({ logoCustom: content, logoType: 'image' });
        showToast('Logo PNG berhasil diperbarui', 'success');
      }
    };

    if (isSvg) {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file);
    }
  };

  const handleRestoreDefault = () => {
    editSettings({
      logoCustom: '',
      logoType: 'default',
      logoColorMode: 'krem',
    });
    showToast('Logo dikembalikan ke bawaan Kopung', 'success');
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaKedai.trim()) {
      showToast('Nama kedai tidak boleh kosong.', 'error');
      return;
    }
    const cleanIg = instagram.trim() || '@kedai.kopung';
    const igHandle = cleanIg.replace(/^@/, '');
    editSettings({
      namaKedai: namaKedai.trim(),
      tagline: tagline.trim(),
      instagram: cleanIg.startsWith('@') ? cleanIg : `@${cleanIg}`,
      instagramUrl: `https://instagram.com/${igHandle}`,
    });
    showToast('Identitas kedai berhasil disimpan', 'success');
  };

  const colorOptions: { value: LogoColorMode; label: string }[] = [
    { value: 'asli', label: 'Asli (sesuai file)' },
    { value: 'krem', label: 'Otomatis krem' },
    { value: 'putih', label: 'Otomatis putih' },
  ];

  return (
    <>
      <PageMeta title={`Logo & Identitas — Admin ${s.namaKedai}`} />

      <div className="mb-7">
        <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
          Logo &amp; Identitas
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
          Ganti logo kapan saja. Langsung berubah di navbar, hero, footer, dan
          tab browser.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: Current Logo & Upload */}
        <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70">
          <div className="font-heading text-xs tracking-[0.16em] uppercase text-[#6b7094] mb-4">
            Logo saat ini
          </div>

          <div className="bg-[#2B3FC0] h-[220px] rounded-2xl flex items-center justify-center">
            <LogoMark size="xl" className="scale-90" />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".svg,image/svg+xml,image/png"
            className="hidden"
            onChange={(e) => {
              handleLogoFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleLogoFile(e.dataTransfer.files?.[0]);
            }}
            className={`w-full border-2 border-dashed rounded-[14px] p-5 text-center text-[13px] text-[#6b7094] mt-5 transition-colors cursor-pointer ${
              isDragging
                ? 'bg-[#F0F3FF] border-[#3B54FF]'
                : 'border-[#B8C0EE] hover:bg-[#F0F3FF] hover:border-[#3B54FF]'
            }`}
          >
            <b className="text-[#111218] text-sm block mb-0.5">
              Tarik file logo ke sini
            </b>
            atau klik untuk memilih file
            <span className="block text-xs mt-1">
              SVG atau PNG transparan, maks 2 MB
            </span>
          </button>

          <div className="flex flex-wrap gap-2.5 mt-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="font-heading px-5 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
            >
              Ganti Logo
            </button>
            <button
              type="button"
              onClick={handleRestoreDefault}
              className="font-heading px-5 py-2.5 rounded-full border border-[#D3D8F3] text-sm font-medium text-[#111218] hover:bg-[#F6F7FE] cursor-pointer"
            >
              Kembalikan bawaan
            </button>
          </div>

          <div className="mt-6">
            <span className="block text-xs text-[#6b7094] mb-2">
              Warna logo
            </span>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((opt) => {
                const active = s.logoColorMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      editSettings({ logoColorMode: opt.value });
                      showToast(`Warna logo: ${opt.label}`, 'success');
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#3B54FF] text-white'
                        : 'bg-[#E6EAFF] text-[#111218] hover:bg-[#D3D8F3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between mt-6 text-sm text-[#111218] cursor-pointer">
            <span>Pakai juga sebagai ikon tab browser</span>
            <button
              type="button"
              role="switch"
              aria-checked={s.useLogoAsFavicon}
              onClick={() => {
                const next = !s.useLogoAsFavicon;
                editSettings({ useLogoAsFavicon: next });
                showToast(
                  next
                    ? 'Ikon tab browser mengikuti logo'
                    : 'Ikon tab browser kembali default',
                  'success'
                );
              }}
              className={`w-10 h-6 rounded-full relative transition-colors cursor-pointer ${
                s.useLogoAsFavicon ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                  s.useLogoAsFavicon ? 'right-1' : 'left-1'
                }`}
              />
            </button>
          </label>
        </div>

        {/* Right: Live Preview & Identity Form */}
        <div className="flex flex-col gap-5">
          {/* Live Preview Card */}
          <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70">
            <div className="font-heading text-xs tracking-[0.16em] uppercase text-[#6b7094] mb-4">
              Pratinjau langsung
            </div>

            <div className="bg-[#0A0F2E] rounded-[14px] px-5 py-3 flex items-center justify-between">
              <LogoMark size="sm" />
              <div className="flex gap-4 text-[11px] text-[#AAB0D6]">
                <span>Beranda</span>
                <span>Menu</span>
                <span>Tentang</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="bg-[#2B3FC0] h-[126px] rounded-2xl flex items-center justify-center">
                <LogoMark size="lg" />
              </div>
              <div className="bg-white border border-[#D3D8F3] h-[126px] rounded-2xl flex items-center justify-center">
                <LogoMark size="lg" forceColor="blue" />
              </div>
              <div className="bg-[#EEF0FB] h-[126px] rounded-2xl flex flex-col items-center justify-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-[#2B3FC0] flex items-center justify-center">
                  <LogoMark size="xs" />
                </div>
                <span className="text-[11px] text-[#6b7094]">Tab browser</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-2.5 text-[11px] text-[#6b7094] text-center">
              <span>Hero</span>
              <span>Versi terang</span>
              <span>Favicon</span>
            </div>
          </div>

          {/* Shop Identity Form */}
          <form
            onSubmit={handleSaveIdentity}
            className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-4"
          >
            <div className="font-heading text-xs tracking-[0.16em] uppercase text-[#6b7094]">
              Identitas kedai
            </div>

            <div>
              <label
                htmlFor="id-name"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Nama kedai
              </label>
              <input
                id="id-name"
                type="text"
                value={namaKedai}
                onChange={(e) => setNamaKedai(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="id-tagline"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Tagline
              </label>
              <input
                id="id-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="id-ig"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Instagram
              </label>
              <input
                id="id-ig"
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <button
              type="submit"
              className="font-heading px-6 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
            >
              Simpan perubahan
            </button>
          </form>
        </div>
      </div>
    </>
  );
};
