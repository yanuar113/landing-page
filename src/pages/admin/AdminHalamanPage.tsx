import React, { useEffect, useState } from 'react';
import { useKopung } from '../../context/KopungContext';
import { PageMeta } from '../../components/ui/PageMeta';
import { ShopSettings } from '../../types/kopung';
import {
  isValidOperatingTime,
  sanitizeGoogleMapsSrc,
  sanitizeSafeHttpUrl,
} from '../../shared/validation';
import { DEFAULT_MAPS_EMBED_URL } from '../../data/seedData';

type HalamanTab = 'beranda' | 'tentang' | 'kontak' | 'sosial';

export const AdminHalamanPage: React.FC = () => {
  const { db, editSettings, showToast } = useKopung();
  const [activeTab, setActiveTab] = useState<HalamanTab>('beranda');
  const [draft, setDraft] = useState<ShopSettings>(db.settings);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(db.settings);
    setDirty(false);
  }, [db.settings]);

  const updateField = <K extends keyof ShopSettings>(
    key: K,
    value: ShopSettings[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const updateHour = (
    idx: number,
    patch: Partial<ShopSettings['jamOperasional'][number]>
  ) => {
    setDraft((prev) => ({
      ...prev,
      jamOperasional: prev.jamOperasional.map((h, i) =>
        i === idx ? { ...h, ...patch } : h
      ),
    }));
    setDirty(true);
  };

  const handleSave = () => {
    for (const h of draft.jamOperasional) {
      if (
        h.buka &&
        (!isValidOperatingTime(h.jamBuka) || !isValidOperatingTime(h.jamTutup))
      ) {
        showToast(
          `Format jam untuk hari ${h.label} harus HH.MM (contoh: 17.00 atau 23.30).`,
          'error'
        );
        return;
      }
    }

    const safeMapsUrl = sanitizeGoogleMapsSrc(
      draft.mapsEmbedUrl,
      DEFAULT_MAPS_EMBED_URL
    );
    const cleanedInstagram = draft.instagram.trim() || '@kedai.kopung';
    const handle = cleanedInstagram.replace(/^@/, '');
    const rawIgUrl = draft.instagramUrl.trim();
    const safeIgUrl =
      sanitizeSafeHttpUrl(rawIgUrl) || `https://instagram.com/${handle}`;
    const safeMapsDirect =
      sanitizeSafeHttpUrl(draft.mapsDirectUrl.trim()) ||
      'https://maps.google.com/?q=Kedai+Kopi+Kopung';

    void (async () => {
      const res = await editSettings({
        ...draft,
        mapsEmbedUrl: safeMapsUrl,
        mapsDirectUrl: safeMapsDirect,
        instagram: cleanedInstagram.startsWith('@')
          ? cleanedInstagram
          : `@${cleanedInstagram}`,
        instagramUrl: safeIgUrl,
      });
      if (res.ok) {
        setDirty(false);
        if (res.warnings && res.warnings.length > 0) {
          showToast(res.warnings[0], 'info');
        } else {
          showToast('Perubahan halaman & info kedai disimpan', 'success');
        }
      } else {
        showToast(res.error || 'Gagal menyimpan perubahan halaman.', 'error');
      }
    })();
  };

  const handleCancel = () => {
    setDraft(db.settings);
    setDirty(false);
    showToast('Perubahan dibatalkan', 'info');
  };

  const tabs: { id: HalamanTab; label: string }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'tentang', label: 'Tentang Kami' },
    { id: 'kontak', label: 'Kontak & Jam' },
    { id: 'sosial', label: 'Sosial Media' },
  ];

  return (
    <>
      <PageMeta
        title={`Halaman & Info Kedai — Admin ${db.settings.namaKedai}`}
      />

      <div className="mb-7">
        <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
          Halaman &amp; Info Kedai
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
          Teks di website, jam buka, dan kontak.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        className="font-heading flex gap-2 text-sm mb-6 flex-wrap"
      >
        {tabs.map((tab) => {
          const on = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full transition-colors cursor-pointer ${
                on
                  ? 'bg-[#111218] text-white font-medium'
                  : 'border border-[#111218] text-[#111218] hover:bg-[#111218]/5'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'beranda' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-5">
          <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-4">
            <b className="font-heading text-lg block">Beranda</b>

            <div>
              <label
                htmlFor="hero-label"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Label atas hero
              </label>
              <input
                id="hero-label"
                type="text"
                value={draft.heroLabel}
                onChange={(e) => updateField('heroLabel', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="hero-h1-a"
                  className="block text-xs text-[#6b7094] mb-1.5"
                >
                  Headline baris 1
                </label>
                <input
                  id="hero-h1-a"
                  type="text"
                  value={draft.heroHeadlinePrefix}
                  onChange={(e) =>
                    updateField('heroHeadlinePrefix', e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="hero-h1-b"
                  className="block text-xs text-[#6b7094] mb-1.5"
                >
                  Kata miring (italic)
                </label>
                <input
                  id="hero-h1-b"
                  type="text"
                  value={draft.heroHeadlineItalic}
                  onChange={(e) =>
                    updateField('heroHeadlineItalic', e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="hero-h1-c"
                  className="block text-xs text-[#6b7094] mb-1.5"
                >
                  Headline baris 3
                </label>
                <input
                  id="hero-h1-c"
                  type="text"
                  value={draft.heroHeadlineSuffix}
                  onChange={(e) =>
                    updateField('heroHeadlineSuffix', e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="hero-sub"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Subjudul
              </label>
              <textarea
                id="hero-sub"
                rows={3}
                value={draft.heroSubjudul}
                onChange={(e) => updateField('heroSubjudul', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="hero-btn"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Label tombol
              </label>
              <input
                id="hero-btn"
                type="text"
                value={draft.heroTombolUtama}
                onChange={(e) => updateField('heroTombolUtama', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="sekilas-desc"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Sekilas tentang
              </label>
              <textarea
                id="sekilas-desc"
                rows={3}
                value={draft.sekilasDeskripsi}
                onChange={(e) => updateField('sekilasDeskripsi', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white resize-none"
              />
            </div>
          </div>

          {/* Live Hero Preview */}
          <div className="bg-[#0E1736] text-white rounded-[18px] p-7 flex flex-col">
            <span className="font-heading text-xs tracking-[0.16em] text-[#7F93FF] uppercase">
              Pratinjau langsung
            </span>
            <div className="font-heading text-[11px] tracking-[0.2em] uppercase text-[#7F93FF] mt-7">
              {draft.heroLabel}
            </div>
            <h2 className="font-heading text-3xl sm:text-[34px] leading-[1.05] mt-3 mb-3 tracking-[-0.02em] font-bold">
              {draft.heroHeadlinePrefix}{' '}
              <span className="font-editorial font-normal text-[#7F93FF]">
                {draft.heroHeadlineItalic}
              </span>{' '}
              {draft.heroHeadlineSuffix}
            </h2>
            <p className="text-[#AAB0D6] text-sm leading-relaxed m-0">
              {draft.heroSubjudul}
            </p>
            <div className="mt-auto pt-8 flex gap-3">
              <span className="font-heading inline-block bg-[#3B54FF] px-6 py-3 rounded-full text-sm font-medium">
                {draft.heroTombolUtama}
              </span>
              <span className="font-heading inline-block border border-white/30 px-5 py-3 rounded-full text-sm">
                {draft.heroTombolSekunder}
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tentang' && (
        <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 max-w-[780px] space-y-4">
          <b className="font-heading text-lg block">Halaman Tentang Kami</b>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="t-h1"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Judul halaman
              </label>
              <input
                id="t-h1"
                type="text"
                value={draft.tentangHeadlinePrefix}
                onChange={(e) =>
                  updateField('tentangHeadlinePrefix', e.target.value)
                }
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="t-h1-i"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Kata miring (italic)
              </label>
              <input
                id="t-h1-i"
                type="text"
                value={draft.tentangHeadlineItalic}
                onChange={(e) =>
                  updateField('tentangHeadlineItalic', e.target.value)
                }
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="t-p1"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Cerita paragraf 1
            </label>
            <textarea
              id="t-p1"
              rows={3}
              value={draft.tentangParagraf1}
              onChange={(e) => updateField('tentangParagraf1', e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="t-p2"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Cerita paragraf 2
            </label>
            <textarea
              id="t-p2"
              rows={3}
              value={draft.tentangParagraf2}
              onChange={(e) => updateField('tentangParagraf2', e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>
        </div>
      )}

      {activeTab === 'kontak' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-5">
          {/* Operating Hours */}
          <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70">
            <b className="font-heading text-lg block mb-3">Jam operasional</b>
            <div className="space-y-2.5">
              {draft.jamOperasional.map((item, idx) => (
                <div
                  key={item.hari}
                  className="grid grid-cols-[88px_50px_1fr_1fr] gap-2.5 items-center text-sm"
                >
                  <span className="font-medium text-[#111218]">
                    {item.label}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.buka}
                    aria-label={`Status ${item.label}: ${item.buka ? 'Buka' : 'Libur'}`}
                    onClick={() => updateHour(idx, { buka: !item.buka })}
                    className={`w-10 h-6 rounded-full relative transition-colors cursor-pointer ${
                      item.buka ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                        item.buka ? 'right-1' : 'left-1'
                      }`}
                    />
                  </button>
                  {item.buka ? (
                    <>
                      <input
                        type="text"
                        aria-label={`Buka ${item.label}`}
                        value={item.jamBuka}
                        onChange={(e) =>
                          updateHour(idx, { jamBuka: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-[#D3D8F3] rounded-xl text-sm bg-white tabular-nums"
                      />
                      <input
                        type="text"
                        aria-label={`Tutup ${item.label}`}
                        value={item.jamTutup}
                        onChange={(e) =>
                          updateHour(idx, { jamTutup: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-[#D3D8F3] rounded-xl text-sm bg-white tabular-nums"
                      />
                    </>
                  ) : (
                    <span className="col-span-2 px-3 py-2 border border-[#E3E6F7] rounded-xl text-sm bg-[#F4F6FD] text-[#6b7094] font-medium text-center">
                      Libur
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contact & Maps Embed (NO WhatsApp) */}
          <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 space-y-4">
            <b className="font-heading text-lg block">Kontak &amp; Lokasi</b>

            <div>
              <label
                htmlFor="k-julukan"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Julukan lokasi
              </label>
              <input
                id="k-julukan"
                type="text"
                value={draft.julukanLokasi}
                onChange={(e) => updateField('julukanLokasi', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="k-alamat"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Alamat
              </label>
              <textarea
                id="k-alamat"
                rows={3}
                value={draft.alamat}
                onChange={(e) => updateField('alamat', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="k-maps-embed"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Kode embed Google Maps (src)
              </label>
              <input
                id="k-maps-embed"
                type="url"
                value={draft.mapsEmbedUrl}
                onChange={(e) => updateField('mapsEmbedUrl', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="k-maps-direct"
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Tautan tombol &ldquo;Buka di Maps&rdquo;
              </label>
              <input
                id="k-maps-direct"
                type="url"
                value={draft.mapsDirectUrl}
                onChange={(e) => updateField('mapsDirectUrl', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'sosial' && (
        <div className="bg-white rounded-[18px] p-6 sm:p-7 shadow-xs border border-[#E3E6F7]/70 max-w-[600px] space-y-4">
          <b className="font-heading text-lg block">Sosial Media</b>
          <div>
            <label
              htmlFor="s-ig"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Instagram
            </label>
            <input
              id="s-ig"
              type="text"
              value={draft.instagram}
              onChange={(e) => updateField('instagram', e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>
          <div>
            <label
              htmlFor="s-ig-url"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              URL Profil Instagram
            </label>
            <input
              id="s-ig-url"
              type="url"
              value={draft.instagramUrl}
              onChange={(e) => updateField('instagramUrl', e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white"
            />
          </div>
        </div>
      )}

      {/* Unsaved Changes Bottom Bar */}
      {dirty && (
        <div className="sticky bottom-5 mt-7 flex flex-wrap justify-between items-center gap-3 bg-[#0E1736] text-white rounded-full py-3 pl-6 pr-3.5 shadow-xl">
          <span className="text-sm">Ada perubahan yang belum disimpan</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="font-heading px-5 py-2 rounded-full border border-white/30 text-sm text-white hover:bg-white/10 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="font-heading px-5 py-2 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </div>
      )}
    </>
  );
};
