import React, { useEffect, useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { PhotoSlot } from '../../components/admin/PhotoSlot';
import { PageMeta } from '../../components/ui/PageMeta';
import { compressAndCropImage, formatBytes } from '../../utils/formatters';
import { InstagramTile } from '../../types/kopung';

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
}

const IgTileAdminCard: React.FC<{
  tile: InstagramTile;
  onUpdate: (updates: Partial<InstagramTile>) => Promise<boolean>;
  onNotify: (msg: string, type?: 'success' | 'error' | 'deleted') => void;
}> = ({ tile, onUpdate, onNotify }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [labelDraft, setLabelDraft] = useState(tile.label);
  const [urlDraft, setUrlDraft] = useState(tile.url || '');

  useEffect(() => {
    setLabelDraft(tile.label);
    setUrlDraft(tile.url || '');
  }, [tile.label, tile.url]);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify('Ukuran foto maksimal 2 MB.', 'error');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onNotify('Gunakan file JPG, PNG, atau WebP.', 'error');
      return;
    }
    try {
      const dataUrl = await compressAndCropImage(file, {
        aspectRatio: 1,
        maxWidth: 720,
        quality: 0.82,
      });
      const ok = await onUpdate({
        foto: dataUrl,
        fileName: file.name,
        fileSizeText: formatBytes(file.size),
      });
      if (ok) onNotify(`Foto "${tile.label}" berhasil diperbarui`, 'success');
    } catch {
      onNotify('Gagal memproses foto Instagram.', 'error');
    }
  };

  const commitTextFields = () => {
    const trimmedLabel = labelDraft.trim();
    const trimmedUrl = urlDraft.trim();
    if (trimmedLabel !== tile.label || trimmedUrl !== (tile.url || '')) {
      void onUpdate({ label: trimmedLabel || tile.label, url: trimmedUrl });
    }
  };

  const darkBg = isDarkHex(tile.bg);

  return (
    <div className="bg-white rounded-[18px] p-4 shadow-xs border border-[#E3E6F7]/70 flex flex-col gap-3">
      <div
        style={{ backgroundColor: tile.bg }}
        className="aspect-square rounded-xl overflow-hidden relative flex items-end"
      >
        {tile.foto ? (
          <>
            <img
              src={tile.foto}
              alt={tile.label}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="relative z-10 w-full bg-gradient-to-t from-[#0E1736]/80 to-transparent p-2.5">
              <span className="font-heading text-[10px] tracking-[0.1em] uppercase text-white block truncate">
                {tile.label}
              </span>
            </div>
          </>
        ) : (
          <span
            className={`font-heading text-[10px] tracking-[0.1em] uppercase p-2.5 ${
              darkBg ? 'text-white/80' : 'text-[#111218]/75'
            }`}
          >
            Kosong
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <input
        type="text"
        value={labelDraft}
        onChange={(e) => setLabelDraft(e.target.value)}
        onBlur={commitTextFields}
        placeholder="Label tile"
        aria-label="Label tile Instagram"
        className="w-full px-3 py-1.5 border border-[#D3D8F3] rounded-lg text-xs text-[#111218] focus:outline-none focus:border-[#3B54FF]"
      />

      <input
        type="url"
        value={urlDraft}
        onChange={(e) => setUrlDraft(e.target.value)}
        onBlur={commitTextFields}
        placeholder="Link postingan (opsional)"
        aria-label="URL postingan Instagram"
        className="w-full px-3 py-1.5 border border-[#D3D8F3] rounded-lg text-xs text-[#111218] focus:outline-none focus:border-[#3B54FF]"
      />

      <div className="flex items-center gap-2 mt-auto">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#3B54FF] text-white text-xs font-medium hover:bg-[#2B3FC0] transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Ganti
        </button>
        {tile.foto && (
          <button
            type="button"
            aria-label={`Hapus foto ${tile.label}`}
            onClick={() => {
              void (async () => {
                const ok = await onUpdate({
                  foto: '',
                  fileName: undefined,
                  fileSizeText: undefined,
                });
                if (ok) onNotify(`Foto "${tile.label}" dihapus`, 'deleted');
              })();
            }}
            className="w-8 h-8 rounded-full bg-[#FFE3E3] text-[#C73030] inline-flex items-center justify-center hover:bg-[#C73030] hover:text-white transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export const AdminFotoTentangPage: React.FC = () => {
  const { db, editAboutPhoto, editInstagramTile, showToast } = useKopung();

  const rules = [
    'Format JPG, PNG, atau WebP, maksimal 2 MB per foto.',
    'Foto Tentang disarankan 4:3, grid Instagram otomatis dipotong 1:1.',
    'Foto dikompres otomatis agar website tetap ringan.',
    'Isi teks alternatif agar mudah diakses pembaca layar.',
  ];

  const previewHeights: Record<string, string> = {
    suasana: 'h-[105px]',
    racikan: 'h-[135px]',
    interior: 'h-[135px]',
    tim: 'h-[105px]',
  };

  return (
    <>
      <PageMeta
        title={`Foto & Galeri — Admin ${db.settings.namaKedai}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
            Foto &amp; Galeri
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
            Kelola foto halaman Tentang Kami dan grid Instagram di halaman
            Kontak.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.8fr_1fr] gap-5 items-start">
        {/* 4 Upload Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {db.aboutPhotos.map((slot) => (
            <PhotoSlot
              key={slot.slot}
              slotData={slot}
              onUploadComplete={({ foto, fileName, fileSizeText }) => {
                void (async () => {
                  const res = await editAboutPhoto(slot.slot, {
                    foto,
                    fileName,
                    fileSizeText,
                  });
                  if (res.ok) {
                    showToast(`${slot.judul} berhasil diunggah`, 'success');
                  } else {
                    showToast(res.error || 'Gagal menyimpan foto.', 'error');
                  }
                })();
              }}
              onDelete={() => {
                void (async () => {
                  const res = await editAboutPhoto(slot.slot, {
                    foto: '',
                    fileName: undefined,
                    fileSizeText: undefined,
                  });
                  if (res.ok) {
                    showToast(`${slot.judul} dihapus`, 'deleted');
                  } else {
                    showToast(res.error || 'Gagal menghapus foto.', 'error');
                  }
                })();
              }}
              onAltChange={(alt) => {
                void (async () => {
                  const res = await editAboutPhoto(slot.slot, { alt });
                  if (!res.ok) {
                    showToast(res.error || 'Gagal menyimpan teks alternatif.', 'error');
                  }
                })();
              }}
              onError={(msg) => showToast(msg, 'error')}
            />
          ))}
        </div>

        {/* Right Panel: Preview & Rules */}
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-[18px] p-6 shadow-xs border border-[#E3E6F7]/70">
            <b className="font-heading text-[17px] text-[#111218]">
              Pratinjau di halaman Tentang
            </b>
            <div className="grid grid-cols-2 gap-2.5 mt-4 items-start">
              {db.aboutPhotos.map((slot) => (
                <div
                  key={slot.slot}
                  style={{
                    backgroundColor: slot.foto
                      ? slot.warnaPlaceholder
                      : slot.slot === 'interior'
                      ? '#EEF0FB'
                      : slot.warnaPlaceholder,
                  }}
                  className={`${
                    previewHeights[slot.slot]
                  } rounded-xl overflow-hidden relative flex items-end p-2.5 text-[10px] tracking-[0.08em] uppercase font-heading ${
                    !slot.foto && slot.slot === 'interior'
                      ? 'border border-dashed border-[#B8C0EE]'
                      : ''
                  }`}
                >
                  {slot.foto ? (
                    <img
                      src={slot.foto}
                      alt={slot.alt || slot.judul}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <span>
                      {slot.judul.replace('Foto ', '')}
                      {!slot.foto ? ' kosong' : ''}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-[#6b7094] mt-3.5 mb-0">
              Foto yang belum diunggah tampil sebagai kotak berwarna dengan
              label.
            </p>
          </div>

          <div className="bg-white rounded-[18px] p-6 shadow-xs border border-[#E3E6F7]/70">
            <b className="font-heading text-[17px] text-[#111218] block mb-2">
              Ketentuan foto
            </b>
            <div className="space-y-1.5">
              {rules.map((r) => (
                <div
                  key={r}
                  className="flex gap-2.5 text-[13px] leading-relaxed text-[#4a4d5c] py-1"
                >
                  <span className="text-[#3B54FF] font-bold">✓</span>
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Instagram Grid Section */}
      <div className="mt-10 pt-8 border-t border-[#D3D8F3]">
        <div className="mb-5">
          <h2 className="font-heading m-0 text-xl sm:text-2xl font-bold text-[#111218]">
            Grid Instagram (Halaman Kontak)
          </h2>
          <p className="mt-1 mb-0 text-sm text-[#6b7094]">
            Enam kotak foto persegi yang tertaut ke akun{' '}
            {db.settings.instagram} atau postingan tertentu.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          {db.instagramTiles.map((tile) => (
            <IgTileAdminCard
              key={tile.id}
              tile={tile}
              onUpdate={async (updates) => {
                const res = await editInstagramTile(tile.id, updates);
                if (!res.ok) {
                  showToast(res.error || 'Gagal memperbarui tile Instagram.', 'error');
                }
                return res.ok;
              }}
              onNotify={(msg, type) => showToast(msg, type || 'success')}
            />
          ))}
        </div>
      </div>
    </>
  );
};
