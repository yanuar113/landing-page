import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageMeta } from '../../components/ui/PageMeta';
import { NoteStatus, VisitorNote } from '../../types/kopung';
import { formatRelativeTimeId } from '../../utils/formatters';

type FilterKind = 'semua' | 'baru' | 'dilaporkan' | 'disembunyikan';

const PAGE_SIZE = 8;

export const AdminCatatanPage: React.FC = () => {
  const { db, setNoteStatus, removeNote, showToast } = useKopung();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKind>('semua');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [deletingNote, setDeletingNote] = useState<VisitorNote | null>(null);

  const counts = useMemo(
    () => ({
      semua: db.notes.length,
      baru: db.notes.filter((n) => n.status === 'baru').length,
      dilaporkan: db.notes.filter((n) => n.status === 'dilaporkan').length,
      disembunyikan: db.notes.filter((n) => n.status === 'disembunyikan')
        .length,
    }),
    [db.notes]
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.notes.filter((n) => {
      const matchFilter = filter === 'semua' || n.status === filter;
      const matchSearch =
        !q ||
        n.pesan.toLowerCase().includes(q) ||
        n.nama.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [db.notes, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredNotes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedNotes = filteredNotes.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const allOnPageSelected =
    paginatedNotes.length > 0 &&
    paginatedNotes.every((n) => selectedIds.includes(n.id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      const pageIds = new Set(paginatedNotes.map((n) => n.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...paginatedNotes.map((n) => n.id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkHide = () => {
    selectedIds.forEach((id) => setNoteStatus(id, 'disembunyikan'));
    showToast(`${selectedIds.length} catatan disembunyikan`, 'success');
    setSelectedIds([]);
  };

  const handleBulkDelete = () => {
    selectedIds.forEach((id) => removeNote(id));
    showToast(`${selectedIds.length} catatan dihapus`, 'deleted');
    setSelectedIds([]);
  };

  const statusBadge = (status: NoteStatus) => {
    if (status === 'baru') {
      return (
        <span className="bg-[#D6F2E4] text-[#111218] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
          Baru
        </span>
      );
    }
    if (status === 'dilaporkan') {
      return (
        <span className="bg-[#FFD9D9] text-[#8a1f1f] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
          Dilaporkan
        </span>
      );
    }
    if (status === 'disembunyikan') {
      return (
        <span className="bg-[#C9CDE6] text-[#111218] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
          Disembunyikan
        </span>
      );
    }
    return null;
  };

  const filterTabs: { id: FilterKind; label: string; count: number }[] = [
    { id: 'semua', label: 'Semua', count: counts.semua },
    { id: 'baru', label: 'Baru', count: counts.baru },
    { id: 'dilaporkan', label: 'Dilaporkan', count: counts.dilaporkan },
    { id: 'disembunyikan', label: 'Disembunyikan', count: counts.disembunyikan },
  ];

  return (
    <>
      <PageMeta
        title={`Moderasi Catatan — Admin ${db.settings.namaKedai}`}
      />

      <div className="mb-7">
        <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
          Moderasi Catatan
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
          Catatan baru muncul otomatis di website. Hapus atau sembunyikan yang
          tidak pantas.
        </p>
      </div>

      {/* Search, Filter Tabs, Select All */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative w-full sm:w-[250px]">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#6b7094] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari catatan..."
            aria-label="Cari catatan"
            className="w-full pl-10 pr-4 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
          />
        </div>

        <div className="font-heading flex flex-wrap gap-2 text-[13px]">
          {filterTabs.map((t) => {
            const on = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setFilter(t.id);
                  setPage(1);
                }}
                className={`px-4 py-2.5 rounded-full tabular-nums transition-colors cursor-pointer ${
                  on
                    ? 'bg-[#111218] text-white font-medium'
                    : 'border border-[#111218] text-[#111218] hover:bg-[#111218]/5'
                }`}
              >
                {t.label} {t.count}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleSelectAll}
          className="ml-auto text-sm text-[#3B54FF] hover:underline font-medium cursor-pointer"
        >
          {allOnPageSelected ? 'Batal pilih semua' : 'Pilih semua'}
        </button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-white border border-[#3B54FF]/40 rounded-2xl px-5 py-3 mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-[#111218] tabular-nums">
            {selectedIds.length} catatan dipilih
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleBulkHide}
              className="font-heading px-4 py-1.5 rounded-full border border-[#D3D8F3] text-xs font-medium hover:bg-[#F6F7FE] cursor-pointer"
            >
              Sembunyikan pilihan
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              className="font-heading px-4 py-1.5 rounded-full bg-[#C73030] text-white text-xs font-medium cursor-pointer"
            >
              Hapus pilihan
            </button>
          </div>
        </div>
      )}

      {/* Notes Grid */}
      {paginatedNotes.length === 0 ? (
        <div className="bg-white rounded-[18px] p-12 text-center text-sm text-[#6b7094]">
          Tidak ada catatan di kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {paginatedNotes.map((note) => {
            const isHidden = note.status === 'disembunyikan';
            const isSelected = selectedIds.includes(note.id);

            return (
              <div
                key={note.id}
                style={{ backgroundColor: note.warna }}
                className={`group relative p-5 rounded-[6px] min-h-[168px] flex flex-col justify-between shadow-[0_8px_18px_rgba(17,18,24,0.12)] transition-all duration-200 hover:-translate-y-1 ${
                  isHidden ? 'opacity-50' : 'opacity-100'
                } ${
                  isSelected
                    ? 'outline-2 outline-[#3B54FF] outline-offset-2'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectOne(note.id)}
                    aria-label={`Pilih catatan dari ${note.nama}`}
                    className="w-4 h-4 accent-[#3B54FF] cursor-pointer mt-1"
                  />
                  {statusBadge(note.status)}
                </div>

                <div className="font-handwriting text-[22px] leading-[1.2] text-[#111218] my-2 break-words">
                  {note.pesan}
                </div>

                <small className="font-sans text-xs text-[#4a4d5c] block">
                  {note.nama} · {formatRelativeTimeId(note.createdAt)}
                </small>

                {/* Hover / Focus Actions */}
                <div className="mt-3 pt-2 flex gap-1.5 font-heading text-xs sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => {
                      const nextStatus: NoteStatus = isHidden
                        ? 'terbit'
                        : 'disembunyikan';
                      setNoteStatus(note.id, nextStatus);
                      showToast(
                        isHidden
                          ? 'Catatan ditampilkan kembali'
                          : 'Catatan disembunyikan',
                        'success'
                      );
                    }}
                    className="bg-white text-[#111218] px-3 py-1.5 rounded-full shadow-sm hover:scale-105 transition-transform cursor-pointer"
                  >
                    {isHidden ? 'Tampilkan' : 'Sembunyikan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingNote(note)}
                    className="bg-[#C73030] text-white px-3 py-1.5 rounded-full hover:scale-105 transition-transform cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="font-heading flex justify-center items-center gap-2 mt-8 text-sm">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Halaman sebelumnya"
            className="px-3.5 py-2 rounded-full disabled:opacity-35 hover:bg-white cursor-pointer"
          >
            ‹
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-10 h-10 rounded-full tabular-nums transition-colors cursor-pointer ${
                p === safePage
                  ? 'bg-[#111218] text-white font-semibold'
                  : 'border border-[#111218] text-[#111218] hover:bg-white'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Halaman berikutnya"
            className="px-3.5 py-2 rounded-full disabled:opacity-35 hover:bg-white cursor-pointer"
          >
            ›
          </button>
        </div>
      )}

      {/* Delete Note ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(deletingNote)}
        title="Hapus catatan ini?"
        description={
          deletingNote
            ? `Catatan dari ${deletingNote.nama} akan dihapus permanen dari website.`
            : ''
        }
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        icon="trash"
        onConfirm={() => {
          if (deletingNote) {
            removeNote(deletingNote.id);
            showToast('Catatan dihapus', 'deleted');
          }
          setDeletingNote(null);
        }}
        onCancel={() => setDeletingNote(null)}
      />
    </>
  );
};
