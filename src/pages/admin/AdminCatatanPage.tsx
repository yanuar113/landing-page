import React, { useEffect, useMemo, useState } from 'react';
import { Lock, LockOpen, Search } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageMeta } from '../../components/ui/PageMeta';
import { NoteStatus, VisitorNote } from '../../types/kopung';
import { formatRelativeTimeId } from '../../utils/formatters';

type FilterKind =
  | 'semua'
  | 'pending'
  | 'approved'
  | 'reported'
  | 'rejected'
  | 'hidden';

const PAGE_SIZE = 8;

export const AdminCatatanPage: React.FC = () => {
  const { db, editSettings, setNoteStatus, bulkModerateNotes, removeNote, showToast } =
    useKopung();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKind>('semua');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [deletingNote, setDeletingNote] = useState<VisitorNote | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const isBoardOpen = db.settings.notesBoardOpen !== false;

  const handleToggleBoardOpen = async () => {
    if (busy) return;
    setBusy(true);
    const next = !isBoardOpen;
    const res = await editSettings({ notesBoardOpen: next });
    setBusy(false);
    if (res.ok) {
      showToast(
        next
          ? 'Papan catatan pengunjung sekarang dibuka kembali.'
          : 'Papan catatan pengunjung ditutup sementara.',
        'success'
      );
    } else {
      showToast(res.error || 'Gagal mengubah status papan catatan.', 'error');
    }
  };

  const counts = useMemo(
    () => ({
      semua: db.notes.length,
      pending: db.notes.filter((n) => n.status === 'pending').length,
      approved: db.notes.filter((n) => n.status === 'approved').length,
      reported: db.notes.filter((n) => n.status === 'reported').length,
      rejected: db.notes.filter((n) => n.status === 'rejected').length,
      hidden: db.notes.filter((n) => n.status === 'hidden').length,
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

  // Prune stale selectedIds whenever underlying notes, filter, or search changes
  useEffect(() => {
    const validIds = new Set(filteredNotes.map((n) => n.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [filteredNotes]);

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

  const handleBulkAction = async (
    action: NoteStatus | 'delete',
    successText: string,
    toastType: 'success' | 'deleted' = 'success'
  ) => {
    if (selectedIds.length === 0 || busy) return;
    setBusy(true);
    const res = await bulkModerateNotes(selectedIds, action);
    setBusy(false);
    if (res.ok) {
      showToast(`${res.data ?? selectedIds.length} ${successText}`, toastType);
      setSelectedIds([]);
    } else {
      showToast(res.error || 'Gagal memproses tindakan massal.', 'error');
    }
  };

  const handleSingleStatus = async (
    note: VisitorNote,
    nextStatus: NoteStatus,
    message: string
  ) => {
    if (busy) return;
    setBusy(true);
    const res = await setNoteStatus(note.id, nextStatus);
    setBusy(false);
    if (res.ok) {
      showToast(message, 'success');
    } else {
      showToast(res.error || 'Gagal memperbarui status catatan.', 'error');
    }
  };

  const statusBadge = (note: VisitorNote) => {
    if (note.status === 'pending') {
      return (
        <span className="bg-[#FFF3B8] text-[#111218] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
          Menunggu
        </span>
      );
    }
    if (note.status === 'approved') {
      return (
        <span className="bg-[#D6F2E4] text-[#111218] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
          Disetujui
        </span>
      );
    }
    if (note.status === 'reported') {
      return (
        <span className="bg-[#FFD9D9] text-[#8a1f1f] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full tabular-nums">
          Dilaporkan{note.reportCount ? ` (${note.reportCount})` : ''}
        </span>
      );
    }
    if (note.status === 'rejected') {
      return (
        <span className="bg-[#FFE3E3] text-[#C73030] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
          Ditolak
        </span>
      );
    }
    return (
      <span className="bg-[#C9CDE6] text-[#111218] text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full">
        Disembunyikan
      </span>
    );
  };

  const filterTabs: { id: FilterKind; label: string; count: number }[] = [
    { id: 'semua', label: 'Semua', count: counts.semua },
    { id: 'pending', label: 'Menunggu', count: counts.pending },
    { id: 'approved', label: 'Disetujui', count: counts.approved },
    { id: 'reported', label: 'Dilaporkan', count: counts.reported },
    { id: 'rejected', label: 'Ditolak', count: counts.rejected },
    { id: 'hidden', label: 'Disembunyikan', count: counts.hidden },
  ];

  return (
    <>
      <PageMeta title={`Moderasi Catatan — Admin ${db.settings.namaKedai}`} />

      <div className="mb-7">
        <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
          Moderasi Catatan
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
          {db.settings.commentAutoApprove
            ? 'Mode tayang otomatis aktif: catatan baru langsung muncul. Tinjau catatan yang dilaporkan atau tidak pantas.'
            : 'Mode moderasi aktif: catatan baru masuk antrean Menunggu dan baru tayang setelah disetujui.'}
        </p>
      </div>

      {/* Board Open / Closed Toggle */}
      <div
        className={`rounded-[18px] p-4 sm:p-5 mb-6 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
          isBoardOpen
            ? 'bg-white border-[#E3E6F7]'
            : 'bg-[#FFF7E8] border-[#F0D5A3]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isBoardOpen
                ? 'bg-[#D6F2E4] text-[#1d6b4a]'
                : 'bg-[#1B2C57] text-[#D8C2A9]'
            }`}
          >
            {isBoardOpen ? (
              <LockOpen className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="font-heading text-sm sm:text-base font-bold text-[#111218]">
              {isBoardOpen
                ? 'Papan catatan sedang dibuka'
                : 'Papan catatan ditutup sementara'}
            </div>
            <p className="m-0 mt-0.5 text-xs text-[#6b7094] leading-relaxed">
              {isBoardOpen
                ? 'Pengunjung dapat membaca dan mengirim catatan baru sesuai aturan moderasi.'
                : 'Catatan yang sudah ada tetap tampil, tapi pengunjung belum bisa mengirim catatan baru.'}
            </p>
          </div>
        </div>

        <label className="flex items-center justify-between sm:justify-end gap-3 text-xs sm:text-sm font-medium text-[#111218] shrink-0 cursor-pointer">
          <span>{isBoardOpen ? 'Buka' : 'Ditutup'}</span>
          <button
            type="button"
            role="switch"
            aria-checked={isBoardOpen}
            aria-label="Buka atau tutup papan catatan pengunjung"
            disabled={busy}
            onClick={() => void handleToggleBoardOpen()}
            className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
              isBoardOpen ? 'bg-[#3B54FF]' : 'bg-[#1B2C57]'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                isBoardOpen ? 'right-1' : 'left-1'
              }`}
            />
          </button>
        </label>
      </div>

      {/* Search, Filter Tabs, Select All */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative w-full sm:w-[240px]">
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
                className={`px-3.5 py-2 rounded-full tabular-nums transition-colors cursor-pointer ${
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void handleBulkAction('approved', 'catatan disetujui')
              }
              className="font-heading px-4 py-1.5 rounded-full bg-[#1B2C57] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              Setujui pilihan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void handleBulkAction('hidden', 'catatan disembunyikan')
              }
              className="font-heading px-4 py-1.5 rounded-full border border-[#D3D8F3] text-xs font-medium hover:bg-[#F6F7FE] disabled:opacity-50 cursor-pointer"
            >
              Sembunyikan pilihan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setBulkDeleteOpen(true)}
              className="font-heading px-4 py-1.5 rounded-full bg-[#C73030] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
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
            const isMuted =
              note.status === 'hidden' || note.status === 'rejected';
            const isSelected = selectedIds.includes(note.id);

            return (
              <div
                key={note.id}
                style={{ backgroundColor: note.warna }}
                className={`group relative p-5 rounded-[6px] min-h-[178px] flex flex-col justify-between shadow-[0_8px_18px_rgba(17,18,24,0.12)] transition-all duration-200 hover:-translate-y-1 ${
                  isMuted ? 'opacity-60' : 'opacity-100'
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
                  {statusBadge(note)}
                </div>

                <div className="font-handwriting text-[22px] leading-[1.2] text-[#111218] my-2 break-words">
                  {note.pesan}
                </div>

                <small className="font-sans text-xs text-[#4a4d5c] block">
                  {note.nama} · {formatRelativeTimeId(note.createdAt)}
                </small>

                {/* Moderation Actions */}
                <div className="mt-3 pt-2 flex flex-wrap gap-1.5 font-heading text-xs">
                  {note.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleSingleStatus(
                          note,
                          'approved',
                          'Catatan disetujui dan tayang'
                        )
                      }
                      className="bg-[#1B2C57] text-white px-2.5 py-1.5 rounded-full shadow-sm hover:scale-105 transition-transform disabled:opacity-50 cursor-pointer"
                    >
                      Setujui
                    </button>
                  )}
                  {note.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleSingleStatus(
                          note,
                          'rejected',
                          'Catatan ditolak'
                        )
                      }
                      className="bg-white text-[#C73030] px-2.5 py-1.5 rounded-full shadow-sm hover:scale-105 transition-transform disabled:opacity-50 cursor-pointer"
                    >
                      Tolak
                    </button>
                  )}
                  {note.status !== 'hidden' && note.status !== 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleSingleStatus(
                          note,
                          'hidden',
                          'Catatan disembunyikan'
                        )
                      }
                      className="bg-white text-[#111218] px-2.5 py-1.5 rounded-full shadow-sm hover:scale-105 transition-transform disabled:opacity-50 cursor-pointer"
                    >
                      Sembunyikan
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDeletingNote(note)}
                    className="bg-[#C73030] text-white px-2.5 py-1.5 rounded-full hover:scale-105 transition-transform disabled:opacity-50 cursor-pointer"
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

      {/* Delete Single Note ConfirmDialog */}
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
          const target = deletingNote;
          setDeletingNote(null);
          if (!target) return;
          void (async () => {
            const res = await removeNote(target.id);
            if (res.ok) {
              showToast('Catatan dihapus', 'deleted');
            } else {
              showToast(res.error || 'Gagal menghapus catatan.', 'error');
            }
          })();
        }}
        onCancel={() => setDeletingNote(null)}
      />

      {/* Bulk Delete ConfirmDialog */}
      <ConfirmDialog
        open={bulkDeleteOpen}
        title={`Hapus ${selectedIds.length} catatan?`}
        description="Semua catatan yang dipilih akan dihapus permanen dari database server."
        confirmLabel="Hapus semua"
        cancelLabel="Batal"
        variant="danger"
        icon="trash"
        onConfirm={() => {
          setBulkDeleteOpen(false);
          void handleBulkAction('delete', 'catatan dihapus', 'deleted');
        }}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </>
  );
};
