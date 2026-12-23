import React, { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageMeta } from '../../components/ui/PageMeta';
import { Category } from '../../types/kopung';

export const AdminKategoriPage: React.FC = () => {
  const {
    db,
    sortedCategories,
    addCategory,
    editCategory,
    reorderCategoryList,
    removeCategory,
    showToast,
  } = useKopung();

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catNote, setCatNote] = useState('');

  const [deletingCat, setDeletingCat] = useState<Category | null>(null);

  const countMenusInCat = (catId: string) =>
    db.menus.filter((m) => m.kategoriId === catId).length;

  const openAdd = () => {
    setModalMode('add');
    setEditingCat(null);
    setCatName('');
    setCatNote('');
  };

  const openEdit = (cat: Category) => {
    setModalMode('edit');
    setEditingCat(cat);
    setCatName(cat.nama);
    setCatNote(cat.catatan);
  };

  const handleSaveModal = () => {
    if (!catName.trim()) {
      showToast('Nama kategori tidak boleh kosong.', 'error');
      return;
    }
    if (modalMode === 'add') {
      addCategory(catName, catNote);
      showToast(`Kategori "${catName.trim()}" ditambahkan`, 'success');
    } else if (modalMode === 'edit' && editingCat) {
      editCategory(editingCat.id, { nama: catName, catatan: catNote });
      showToast(`Kategori "${catName.trim()}" diperbarui`, 'success');
    }
    setModalMode(null);
  };

  const moveCategoryByStep = (index: number, delta: number) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= sortedCategories.length) return;
    const ids = sortedCategories.map((c) => c.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIndex, 0, moved);
    reorderCategoryList(ids);
    showToast('Urutan kategori diperbarui', 'success');
  };

  const handleDropAt = (targetIdx: number) => {
    if (!draggedId) return;
    const ids = sortedCategories.map((c) => c.id);
    const fromIdx = ids.indexOf(draggedId);
    if (fromIdx === -1 || fromIdx === targetIdx) {
      setDraggedId(null);
      setDragOverIdx(null);
      return;
    }
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(targetIdx, 0, moved);
    reorderCategoryList(ids);
    setDraggedId(null);
    setDragOverIdx(null);
    showToast('Urutan kategori diperbarui', 'success');
  };

  return (
    <>
      <PageMeta title={`Kategori — Admin ${db.settings.namaKedai}`} />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
            Kategori
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
            Seret untuk mengatur urutan. Urutan ini dipakai di halaman Menu.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="font-heading px-5 py-3 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
        >
          + Tambah Kategori
        </button>
      </div>

      <div className="flex flex-col gap-3 max-w-[820px]">
        {sortedCategories.map((cat, idx) => {
          const isDragged = draggedId === cat.id;
          const isDropTarget = dragOverIdx === idx && draggedId && !isDragged;
          const menuCount = countMenusInCat(cat.id);

          return (
            <React.Fragment key={cat.id}>
              {isDropTarget && (
                <div className="border-2 border-dashed border-[#B8C0EE] rounded-2xl h-[72px] bg-[#F6F7FE]" />
              )}

              <div
                draggable
                onDragStart={(e) => {
                  setDraggedId(cat.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIdx !== idx) setDragOverIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropAt(idx);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverIdx(null);
                }}
                className={`flex flex-wrap sm:flex-nowrap items-center gap-4 bg-white rounded-2xl px-5 sm:px-6 py-5 transition-all border border-[#E3E6F7]/70 ${
                  isDragged
                    ? 'scale-[1.02] -rotate-1 shadow-xl outline-2 outline-[#3B54FF] cursor-grabbing opacity-80'
                    : 'shadow-xs cursor-grab'
                }`}
              >
                {/* Dotted Drag Handle */}
                <svg
                  width="14"
                  height="22"
                  viewBox="0 0 14 22"
                  fill="#8A91BF"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle cx="3" cy="4" r="2" />
                  <circle cx="11" cy="4" r="2" />
                  <circle cx="3" cy="11" r="2" />
                  <circle cx="11" cy="11" r="2" />
                  <circle cx="3" cy="18" r="2" />
                  <circle cx="11" cy="18" r="2" />
                </svg>

                <div className="flex-1 min-w-[160px]">
                  <b className="font-heading text-lg text-[#111218]">
                    {cat.nama}
                  </b>
                  <div className="text-[13px] text-[#6b7094] mt-0.5">
                    {cat.catatan ? `Catatan: ${cat.catatan}` : 'Tanpa catatan'}
                  </div>
                </div>

                <span className="bg-[#E6EAFF] text-[#111218] px-3 py-1 rounded-full text-xs font-medium tabular-nums shrink-0">
                  {menuCount} menu
                </span>

                {/* Accessible Up/Down Reorder */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCategoryByStep(idx, -1)}
                    aria-label={`Naikkan urutan ${cat.nama}`}
                    className="p-1.5 rounded-lg text-[#6b7094] hover:bg-[#F6F7FE] hover:text-[#111218] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedCategories.length - 1}
                    onClick={() => moveCategoryByStep(idx, 1)}
                    aria-label={`Turunkan urutan ${cat.nama}`}
                    className="p-1.5 rounded-lg text-[#6b7094] hover:bg-[#F6F7FE] hover:text-[#111218] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="text-[#3B54FF] hover:underline font-medium cursor-pointer"
                  >
                    Edit
                  </button>
                  <span className="text-[#C9CDE6]">·</span>
                  <button
                    type="button"
                    onClick={() => setDeletingCat(cat)}
                    className="text-[#C73030] hover:underline font-medium cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Tips Card */}
      <div className="bg-white rounded-[18px] p-6 sm:p-7 max-w-[820px] mt-7 text-sm text-[#4a4d5c] leading-relaxed border border-[#E3E6F7]/70">
        <b className="font-heading text-[#111218] block mb-1">Tips</b>
        Menghapus kategori yang masih berisi menu akan meminta konfirmasi dan
        memindahkan menunya ke &ldquo;Tanpa kategori&rdquo;.
      </div>

      {/* Add / Edit Category Modal */}
      <ConfirmDialog
        open={modalMode !== null}
        title={modalMode === 'edit' ? 'Edit kategori' : 'Tambah kategori'}
        confirmLabel="Simpan"
        cancelLabel="Batal"
        variant="primary"
        icon="plus"
        onConfirm={handleSaveModal}
        onCancel={() => setModalMode(null)}
      >
        <div className="space-y-3">
          <div>
            <label
              htmlFor="cat-name-input"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Nama kategori
            </label>
            <input
              id="cat-name-input"
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Contoh: Dessert"
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
            />
          </div>
          <div>
            <label
              htmlFor="cat-note-input"
              className="block text-xs text-[#6b7094] mb-1.5"
            >
              Catatan (opsional)
            </label>
            <input
              id="cat-note-input"
              type="text"
              value={catNote}
              onChange={(e) => setCatNote(e.target.value)}
              placeholder="Tampil di bawah daftar kategori"
              className="w-full px-3.5 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
            />
          </div>
        </div>
      </ConfirmDialog>

      {/* Delete Category Confirm */}
      <ConfirmDialog
        open={Boolean(deletingCat)}
        title={deletingCat ? `Hapus kategori "${deletingCat.nama}"?` : ''}
        description={
          deletingCat && countMenusInCat(deletingCat.id) > 0
            ? `Kategori ini masih memiliki ${countMenusInCat(
                deletingCat.id
              )} menu. Semua menu tersebut akan dipindahkan ke "Tanpa kategori".`
            : 'Kategori ini akan dihapus permanen.'
        }
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        icon="trash"
        onConfirm={() => {
          if (deletingCat) {
            removeCategory(deletingCat.id);
            showToast(`Kategori "${deletingCat.nama}" dihapus`, 'deleted');
          }
          setDeletingCat(null);
        }}
        onCancel={() => setDeletingCat(null)}
      />
    </>
  );
};
