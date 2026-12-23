import React from 'react';
import { useKopung } from '../../context/KopungContext';
import { PhotoSlot } from '../../components/admin/PhotoSlot';
import { PageMeta } from '../../components/ui/PageMeta';

export const AdminFotoTentangPage: React.FC = () => {
  const { db, editAboutPhoto, showToast } = useKopung();

  const rules = [
    'Format JPG, PNG, atau WebP, maksimal 2 MB per foto.',
    'Disarankan rasio 4:3, otomatis dipotong rapi di tengah.',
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
        title={`Foto Tentang Kami — Admin ${db.settings.namaKedai}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
            Foto Tentang Kami
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
            Empat foto yang tampil di halaman Tentang Kami. Ganti kapan saja.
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
                editAboutPhoto(slot.slot, { foto, fileName, fileSizeText });
                showToast(`${slot.judul} berhasil diunggah`, 'success');
              }}
              onDelete={() => {
                editAboutPhoto(slot.slot, {
                  foto: '',
                  fileName: undefined,
                  fileSizeText: undefined,
                });
                showToast(`${slot.judul} dihapus`, 'deleted');
              }}
              onAltChange={(alt) => editAboutPhoto(slot.slot, { alt })}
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
    </>
  );
};
