import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import { AboutPhoto } from '../../types/kopung';
import { compressAndCropImage, formatBytes } from '../../utils/formatters';

interface PhotoSlotProps {
  slotData: AboutPhoto;
  onUploadComplete: (data: {
    foto: string;
    fileName: string;
    fileSizeText: string;
  }) => void;
  onDelete: () => void;
  onAltChange: (alt: string) => void;
  onError: (msg: string) => void;
}

export const PhotoSlot: React.FC<PhotoSlotProps> = ({
  slotData,
  onUploadComplete,
  onDelete,
  onAltChange,
  onError,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingProgress, setUploadingProgress] = useState<number | null>(
    null
  );
  const [uploadingFileName, setUploadingFileName] = useState('');
  const [altDraft, setAltDraft] = useState(slotData.alt);
  const cancelledRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAltDraft(slotData.alt);
  }, [slotData.alt]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      clearTimers();
    };
  }, []);

  const processFile = async (file?: File) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      onError('Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onError(`Ukuran "${file.name}" melebihi batas maksimal 2 MB.`);
      return;
    }

    clearTimers();
    cancelledRef.current = false;
    setUploadingFileName(file.name);
    setUploadingProgress(24);

    timersRef.current.push(
      window.setTimeout(() => {
        if (!cancelledRef.current) setUploadingProgress(64);
      }, 180)
    );

    try {
      const croppedDataUrl = await compressAndCropImage(file, {
        aspectRatio: 4 / 3,
        maxWidth: 960,
        quality: 0.82,
      });

      timersRef.current.push(
        window.setTimeout(() => {
          if (cancelledRef.current) return;
          setUploadingProgress(100);
          timersRef.current.push(
            window.setTimeout(() => {
              if (cancelledRef.current) return;
              setUploadingProgress(null);
              onUploadComplete({
                foto: croppedDataUrl,
                fileName: file.name,
                fileSizeText: formatBytes(file.size),
              });
            }, 160)
          );
        }, 320)
      );
    } catch (err) {
      clearTimers();
      setUploadingProgress(null);
      onError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const handleCancelUpload = () => {
    cancelledRef.current = true;
    clearTimers();
    setUploadingProgress(null);
  };

  return (
    <div className="bg-white rounded-[18px] p-5 sm:p-6 shadow-xs border border-[#E3E6F7]/70">
      <div className="flex justify-between items-baseline mb-3.5">
        <b className="font-heading text-[17px] text-[#111218]">
          {slotData.judul}
        </b>
        <span className="text-xs text-[#6b7094]">{slotData.posisiLabel}</span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          processFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* State 2: Uploading */}
      {uploadingProgress !== null ? (
        <div className="h-[200px] rounded-[14px] bg-[#F6F7FE] flex flex-col items-center justify-center px-6">
          <div className="text-[13px] text-[#111218] mb-3 truncate max-w-full">
            Mengunggah {uploadingFileName}
          </div>
          <div className="w-full h-2 rounded-full bg-[#DDE3FA] overflow-hidden">
            <div
              style={{ width: `${uploadingProgress}%` }}
              className="h-full bg-[#3B54FF] rounded-full transition-all duration-200"
            />
          </div>
          <div className="flex justify-between w-full text-xs text-[#6b7094] mt-2.5">
            <span className="tabular-nums">{uploadingProgress}%</span>
            <button
              type="button"
              onClick={handleCancelUpload}
              className="text-[#C73030] font-medium hover:underline cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      ) : slotData.foto ? (
        /* State 1: Filled */
        <>
          <div
            style={{ backgroundColor: slotData.warnaPlaceholder }}
            className="h-[200px] rounded-[14px] relative overflow-hidden group"
          >
            <img
              src={slotData.foto}
              alt={slotData.alt || slotData.judul}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-[#0E1736]/35 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-end p-3">
              <div className="font-heading flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white text-[#111218] px-3.5 py-1.5 rounded-full shadow-md font-medium hover:scale-105 transition-transform cursor-pointer"
                >
                  Ganti foto
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="bg-[#C73030] text-white px-3.5 py-1.5 rounded-full font-medium hover:scale-105 transition-transform cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
          <div className="text-xs text-[#6b7094] mt-2.5 truncate">
            {slotData.fileName || `${slotData.slot}.jpg`}
            {slotData.fileSizeText ? ` · ${slotData.fileSizeText}` : ''}
          </div>
        </>
      ) : (
        /* State 3: Empty */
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
            processFile(e.dataTransfer.files?.[0]);
          }}
          className={`w-full h-[200px] rounded-[14px] border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center text-[13px] text-[#6b7094] transition-colors cursor-pointer ${
            isDragging
              ? 'bg-[#F0F3FF] border-[#3B54FF]'
              : 'border-[#B8C0EE] hover:bg-[#F0F3FF] hover:border-[#3B54FF]'
          }`}
        >
          <div
            style={{ backgroundColor: slotData.warnaPlaceholder }}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[#2B3FC0]"
          >
            {isDragging ? (
              <ImageIcon className="w-5 h-5" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
          </div>
          <b className="text-[#111218] text-sm">Tarik foto ke sini</b>
          <span>atau klik untuk memilih</span>
          <span className="text-xs">JPG, PNG, WebP · maks 2 MB</span>
        </button>
      )}

      <label
        htmlFor={`alt-${slotData.slot}`}
        className="block text-xs text-[#6b7094] mt-4 mb-1.5"
      >
        Teks alternatif
      </label>
      <input
        id={`alt-${slotData.slot}`}
        type="text"
        value={altDraft}
        onChange={(e) => setAltDraft(e.target.value)}
        onBlur={() => {
          if (altDraft !== slotData.alt) {
            onAltChange(altDraft);
          }
        }}
        placeholder={`Deskripsi ${slotData.judul.toLowerCase()}...`}
        className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
      />
    </div>
  );
};
