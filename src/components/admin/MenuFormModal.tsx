import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Upload, X } from 'lucide-react';
import { Category, MenuItem } from '../../types/kopung';
import { compressAndCropImage } from '../../utils/formatters';
import { MenuIllustration } from '../MenuIllustration';
import { useModalFocusTrap } from '../../hooks/useModalFocusTrap';

interface MenuFormFieldsProps {
  mode: 'create' | 'edit';
  initialMenu?: MenuItem | null;
  categories: Category[];
  onSave: (payload: Omit<MenuItem, 'id' | 'urutan'>) => void;
  onCancel: () => void;
  onError: (msg: string) => void;
}

const BADGE_OPTIONS = ['', 'Best Seller', 'Favorit', 'Baru'];
const PASTEL_BACKGROUNDS = [
  { hex: '#E6EAFF', label: 'Biru es' },
  { hex: '#FFE9C2', label: 'Krem' },
  { hex: '#FFE0CC', label: 'Peach' },
  { hex: '#D6F2E4', label: 'Mint' },
  { hex: '#FFF3B8', label: 'Kuning' },
  { hex: '#F3D9D0', label: 'Cokelat muda' },
  { hex: '#2B3FC0', label: 'Biru Kopung' },
];

export const MenuFormFields: React.FC<MenuFormFieldsProps> = ({
  mode,
  initialMenu,
  categories,
  onSave,
  onCancel,
  onError,
}) => {
  const [nama, setNama] = useState(initialMenu?.nama || '');
  const [kategoriId, setKategoriId] = useState(
    initialMenu?.kategoriId || categories[0]?.id || 'kopi'
  );
  const [hargaStr, setHargaStr] = useState(
    initialMenu ? String(initialMenu.harga) : ''
  );
  const [deskripsi, setDeskripsi] = useState(initialMenu?.deskripsi || '');
  const [varian, setVarian] = useState<string[]>(initialMenu?.varian || []);
  const [newVariant, setNewVariant] = useState('');
  const [addingVariant, setAddingVariant] = useState(false);
  const [badge, setBadge] = useState(initialMenu?.badge || '');
  const [foto, setFoto] = useState(initialMenu?.foto || '');
  const [tersedia, setTersedia] = useState(initialMenu?.tersedia ?? true);
  const [featured, setFeatured] = useState(initialMenu?.featured ?? false);
  const [warnaLatar, setWarnaLatar] = useState(
    initialMenu?.warnaLatar || '#D9E6FF'
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialMenu) {
      setNama(initialMenu.nama);
      setKategoriId(initialMenu.kategoriId);
      setHargaStr(String(initialMenu.harga));
      setDeskripsi(initialMenu.deskripsi);
      setVarian(initialMenu.varian);
      setBadge(initialMenu.badge);
      setFoto(initialMenu.foto);
      setTersedia(initialMenu.tersedia);
      setFeatured(initialMenu.featured);
      setWarnaLatar(initialMenu.warnaLatar || '#D9E6FF');
    }
  }, [initialMenu]);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      onError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onError('Ukuran foto maksimal 2 MB.');
      return;
    }
    try {
      const compressed = await compressAndCropImage(file, {
        aspectRatio: 4 / 3,
        maxWidth: 800,
      });
      setFoto(compressed);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const handleAddVariant = () => {
    const clean = newVariant.trim();
    if (!clean) return;
    if (!varian.includes(clean)) {
      setVarian((prev) => [...prev, clean]);
    }
    setNewVariant('');
    setAddingVariant(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onError('Nama menu wajib diisi.');
      return;
    }
    const cleanDigits = hargaStr.replace(/[^0-9]/g, '');
    if (!cleanDigits || Number.isNaN(Number(cleanDigits))) {
      onError('Harga harus berupa angka');
      return;
    }
    const harga = Number(cleanDigits);
    if (harga <= 0) {
      onError('Harga harus lebih dari 0');
      return;
    }

    onSave({
      nama: nama.trim(),
      deskripsi: deskripsi.trim(),
      harga,
      kategoriId,
      varian,
      badge,
      foto,
      tersedia,
      featured,
      warnaLatar,
      ilustrasi: initialMenu?.ilustrasi,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div
        className={
          mode === 'create'
            ? 'grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 items-start'
            : 'space-y-4'
        }
      >
        {/* Photo Upload & Preview */}
        <div>
          <label className="block text-xs text-[#6b7094] mb-1.5">Foto</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              handleFileChange(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileChange(e.dataTransfer.files?.[0]);
            }}
            style={{ backgroundColor: warnaLatar }}
            aria-label={foto ? 'Ganti foto menu' : 'Unggah foto menu'}
            className={`w-full ${
              mode === 'create' ? 'h-[210px]' : 'h-[140px]'
            } rounded-2xl overflow-hidden flex items-center justify-center relative cursor-pointer border-2 border-dashed border-[#B8C0EE]/80 hover:border-[#3B54FF] focus-visible:outline-2 focus-visible:outline-[#3B54FF] transition-colors group`}
          >
            {foto ? (
              <img
                src={foto}
                alt={nama || 'Pratinjau foto menu'}
                className="w-full h-full object-cover"
              />
            ) : mode === 'create' ? (
              <MenuIllustration
                categoryId={kategoriId}
                onDarkBg={warnaLatar === '#2B3FC0'}
                size={150}
              />
            ) : (
              <div className="text-center px-4 text-xs text-[#4a4d5c] flex flex-col items-center gap-1.5 bg-white/75 rounded-xl py-3">
                <Upload className="w-4 h-4 text-[#3B54FF]" />
                <span>Tarik foto ke sini atau klik untuk upload</span>
              </div>
            )}
          </button>
          <div className="flex items-center gap-2 mt-2 text-xs">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[#3B54FF] font-medium hover:underline cursor-pointer"
            >
              {foto ? 'Ganti foto' : 'Unggah foto'}
            </button>
            {foto && (
              <>
                <span className="text-[#6b7094]">·</span>
                <button
                  type="button"
                  onClick={() => setFoto('')}
                  className="text-[#C73030] font-medium hover:underline cursor-pointer"
                >
                  Hapus
                </button>
              </>
            )}
            <span className="ml-auto text-[#6b7094]">JPG/PNG, maks 2 MB</span>
          </div>
        </div>

        {/* Name, Category, Price, Description */}
        <div className="space-y-3.5">
          <div>
            <label
              htmlFor={`menu-name-${mode}`}
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Nama menu
            </label>
            <input
              id={`menu-name-${mode}`}
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Es Kopi Aren"
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`menu-cat-${mode}`}
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Kategori
              </label>
              <select
                id={`menu-cat-${mode}`}
                value={kategoriId}
                onChange={(e) => setKategoriId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nama}
                  </option>
                ))}
                <option value="tanpa-kategori">Tanpa kategori</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={`menu-price-${mode}`}
                className="block text-xs text-[#6b7094] mb-1.5"
              >
                Harga (Rp)
              </label>
              <input
                id={`menu-price-${mode}`}
                type="text"
                inputMode="numeric"
                value={hargaStr}
                onChange={(e) => setHargaStr(e.target.value)}
                placeholder="14000"
                className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] tabular-nums focus:outline-none focus:border-[#3B54FF]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`menu-desc-${mode}`}
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Deskripsi
            </label>
            <textarea
              id={`menu-desc-${mode}`}
              rows={3}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Cerita singkat rasa dan bahan..."
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] resize-none focus:outline-none focus:border-[#3B54FF]"
            />
          </div>
        </div>
      </div>

      {/* Variants */}
      <div>
        <span className="block text-xs text-[#6b7094] mb-1.5">Varian</span>
        <div className="flex gap-1.5 flex-wrap items-center">
          {varian.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1.5 bg-[#E6EAFF] text-[#111218] px-3 py-1 rounded-full text-xs font-medium"
            >
              <span>{v}</span>
              <button
                type="button"
                aria-label={`Hapus varian ${v}`}
                onClick={() => setVarian((prev) => prev.filter((x) => x !== v))}
                className="text-[#4a4d5c] hover:text-[#C73030] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {addingVariant ? (
            <div className="inline-flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={newVariant}
                onChange={(e) => setNewVariant(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddVariant();
                  } else if (e.key === 'Escape') {
                    setAddingVariant(false);
                  }
                }}
                placeholder="Nama varian"
                className="px-2.5 py-1 border border-[#3B54FF] rounded-full text-xs w-32 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-2.5 py-1 rounded-full bg-[#3B54FF] text-white text-xs cursor-pointer"
              >
                Tambah
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingVariant(true)}
              className="inline-flex items-center gap-1 border border-dashed border-[#3B54FF] text-[#3B54FF] px-3 py-1 rounded-full text-xs font-medium hover:bg-[#F0F3FF] cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Varian
            </button>
          )}
        </div>
      </div>

      {/* Background Pastel Accent + Badge + Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-1">
        <div>
          <label
            htmlFor={`menu-badge-${mode}`}
            className="block text-xs text-[#6b7094] mb-1.5"
          >
            Badge
          </label>
          <select
            id={`menu-badge-${mode}`}
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
          >
            {BADGE_OPTIONS.map((b) => (
              <option key={b || 'none'} value={b}>
                {b || 'Tanpa badge'}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center justify-between py-2.5 text-sm cursor-pointer">
          <span>Tersedia</span>
          <button
            type="button"
            role="switch"
            aria-checked={tersedia}
            onClick={() => setTersedia((v) => !v)}
            className={`w-10 h-6 rounded-full relative transition-colors cursor-pointer ${
              tersedia ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                tersedia ? 'right-1' : 'left-1'
              }`}
            />
          </button>
        </label>

        <label className="flex items-center justify-between py-2.5 text-sm cursor-pointer">
          <span>Featured</span>
          <button
            type="button"
            role="switch"
            aria-checked={featured}
            onClick={() => setFeatured((v) => !v)}
            className={`w-10 h-6 rounded-full relative transition-colors cursor-pointer ${
              featured ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                featured ? 'right-1' : 'left-1'
              }`}
            />
          </button>
        </label>
      </div>

      {/* Card Accent Color */}
      <div>
        <span className="block text-xs text-[#6b7094] mb-1.5">
          Warna latar ilustrasi
        </span>
        <div className="flex flex-wrap gap-2">
          {PASTEL_BACKGROUNDS.map((c) => (
            <button
              key={c.hex}
              type="button"
              title={c.label}
              aria-label={c.label}
              onClick={() => setWarnaLatar(c.hex)}
              style={{ backgroundColor: c.hex }}
              className={`w-7 h-7 rounded-full border border-black/15 cursor-pointer ${
                warnaLatar === c.hex
                  ? 'outline-2 outline-[#3B54FF] outline-offset-2 scale-110'
                  : ''
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E3E6F7]">
        <button
          type="button"
          onClick={onCancel}
          className="font-heading px-5 py-2.5 rounded-full border border-[#D3D8F3] bg-white text-sm font-medium text-[#111218] hover:bg-[#F6F7FE] cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          className="font-heading px-6 py-2.5 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
        >
          {mode === 'create' ? 'Simpan menu' : 'Simpan'}
        </button>
      </div>
    </form>
  );
};

interface AddMenuModalProps {
  open: boolean;
  categories: Category[];
  onSave: (payload: Omit<MenuItem, 'id' | 'urutan'>) => void;
  onClose: () => void;
  onError: (msg: string) => void;
}

export const AddMenuModal: React.FC<AddMenuModalProps> = ({
  open,
  categories,
  onSave,
  onClose,
  onError,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  useModalFocusTrap(open, modalRef, onClose);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-menu-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0E1736]/72 backdrop-blur-xs"
          />
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 w-full max-w-[780px] bg-white text-[#111218] rounded-[28px] p-6 sm:p-9 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between mb-5">
              <h2
                id="add-menu-modal-title"
                className="font-heading text-2xl font-bold m-0"
              >
                Tambah Menu
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal tambah menu"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#6b7094] hover:bg-[#F6F7FE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <MenuFormFields
              mode="create"
              categories={categories}
              onSave={onSave}
              onCancel={onClose}
              onError={onError}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
