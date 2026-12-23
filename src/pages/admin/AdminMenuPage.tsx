import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search } from 'lucide-react';
import { useKopung } from '../../context/KopungContext';
import { CategoryTabs } from '../../components/CategoryTabs';
import { DataTable, DataTableColumn } from '../../components/admin/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  AddMenuModal,
  MenuFormFields,
} from '../../components/admin/MenuFormModal';
import { MenuIllustration } from '../../components/MenuIllustration';
import { PageMeta } from '../../components/ui/PageMeta';
import { MenuItem } from '../../types/kopung';
import { formatRupiah } from '../../utils/formatters';
import {
  cardGridStaggerVariants,
  staggerCardVariants,
} from '../../utils/motion';

export const AdminMenuPage: React.FC = () => {
  const {
    db,
    sortedCategories,
    sortedMenus,
    newNotesCount,
    getCategoryName,
    addMenu,
    editMenu,
    removeMenu,
    showToast,
  } = useKopung();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('semua');
  const [addOpen, setAddOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [deletingMenu, setDeletingMenu] = useState<MenuItem | null>(null);

  const featuredCount = useMemo(
    () => sortedMenus.filter((m) => m.featured).length,
    [sortedMenus]
  );

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedMenus.filter((m) => {
      const matchCat = catFilter === 'semua' || m.kategoriId === catFilter;
      const matchSearch =
        !q ||
        m.nama.toLowerCase().includes(q) ||
        m.deskripsi.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [sortedMenus, catFilter, search]);

  const handleToggleAvailable = async (menu: MenuItem) => {
    const next = !menu.tersedia;
    const res = await editMenu(menu.id, { tersedia: next });
    if (res.ok) {
      showToast(
        `${menu.nama} ${next ? 'ditampilkan' : 'disembunyikan'} di website`,
        'success'
      );
    } else {
      showToast(res.error || 'Gagal memperbarui status menu.', 'error');
    }
  };

  const columns: DataTableColumn<MenuItem>[] = [
    {
      key: 'thumb',
      header: '',
      className: 'w-16',
      render: (m) => (
        <div
          style={{ backgroundColor: m.warnaLatar || '#D9E0FF' }}
          className="w-11 h-11 rounded-[10px] overflow-hidden flex items-center justify-center shrink-0"
        >
          {m.foto ? (
            <img
              src={m.foto}
              alt={m.nama}
              className="w-full h-full object-cover"
            />
          ) : (
            <MenuIllustration
              kind={m.ilustrasi}
              categoryId={m.kategoriId}
              onDarkBg={m.warnaLatar === '#2B3FC0'}
              size={38}
            />
          )}
        </div>
      ),
    },
    {
      key: 'nama',
      header: 'Nama',
      render: (m) => (
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <b className="font-semibold text-[#111218]">{m.nama}</b>
            {m.badge && (
              <span className="bg-[#FFE9C2] text-[#111218] px-2.5 py-0.5 rounded-full text-xs font-medium">
                {m.badge}
              </span>
            )}
            {m.featured && (
              <span className="bg-[#D6F2E4] text-[#111218] px-2.5 py-0.5 rounded-full text-xs font-medium">
                Featured
              </span>
            )}
          </div>
          <div className="text-xs text-[#6b7094] mt-0.5 truncate max-w-[260px]">
            {m.varian.length > 0
              ? `${m.varian.length} varian · ${m.deskripsi || 'Tanpa deskripsi'}`
              : m.deskripsi || 'Belum ada deskripsi'}
          </div>
        </div>
      ),
    },
    {
      key: 'kategori',
      header: 'Kategori',
      render: (m) => (
        <span className="text-sm text-[#111218]">
          {getCategoryName(m.kategoriId)}
        </span>
      ),
    },
    {
      key: 'harga',
      header: 'Harga',
      render: (m) => (
        <span className="tabular-nums font-medium text-[#111218]">
          {formatRupiah(m.harga)}
        </span>
      ),
    },
    {
      key: 'tampil',
      header: 'Tampil',
      render: (m) => (
        <button
          type="button"
          role="switch"
          aria-checked={m.tersedia}
          aria-label={`Tampilkan ${m.nama} di website`}
          onClick={() => handleToggleAvailable(m)}
          className={`w-10 h-6 rounded-full relative transition-colors cursor-pointer ${
            m.tersedia ? 'bg-[#3B54FF]' : 'bg-[#C9CDE6]'
          }`}
        >
          <span
            className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
              m.tersedia ? 'right-1' : 'left-1'
            }`}
          />
        </button>
      ),
    },
    {
      key: 'aksi',
      header: '',
      className: 'text-right whitespace-nowrap',
      render: (m) =>
        editingMenu?.id === m.id ? (
          <span className="text-sm text-[#3B54FF] font-medium">Mengedit…</span>
        ) : (
          <div className="inline-flex items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => setEditingMenu(m)}
              className="text-[#3B54FF] hover:underline font-medium cursor-pointer"
            >
              Edit
            </button>
            <span className="text-[#C9CDE6]">·</span>
            <button
              type="button"
              onClick={() => setDeletingMenu(m)}
              className="text-[#C73030] hover:underline font-medium cursor-pointer"
            >
              Hapus
            </button>
          </div>
        ),
    },
  ];

  return (
    <>
      <PageMeta title={`Kelola Menu — Admin ${db.settings.namaKedai}`} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="font-heading m-0 text-3xl sm:text-[32px] font-bold tracking-[-0.02em] text-[#111218]">
            Kelola Menu
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-[#6b7094]">
            Perubahan langsung tampil di website.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="font-heading px-5 py-3 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-[1.03] transition-transform cursor-pointer"
        >
          + Tambah Menu
        </button>
      </div>

      {/* 4 Summary Cards */}
      <motion.div
        variants={cardGridStaggerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        {[
          { label: 'Total menu', value: sortedMenus.length },
          { label: 'Featured', value: featuredCount },
          { label: 'Kategori', value: sortedCategories.length },
          { label: 'Catatan baru', value: newNotesCount },
        ].map((card) => (
          <motion.div
            key={card.label}
            variants={staggerCardVariants}
            className="bg-white rounded-[18px] p-5 shadow-xs border border-[#E3E6F7]/70"
          >
            <div className="text-xs text-[#6b7094]">{card.label}</div>
            <div className="font-heading text-3xl font-bold mt-1 tabular-nums text-[#111218]">
              {card.value}
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative w-full sm:w-[280px]">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#6b7094] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari menu..."
            aria-label="Cari menu"
            className="w-full pl-10 pr-4 py-2.5 border border-[#D3D8F3] rounded-xl text-sm bg-white text-[#111218] focus:outline-none focus:border-[#3B54FF]"
          />
        </div>

        <CategoryTabs
          categories={sortedCategories}
          activeId={catFilter}
          onChange={setCatFilter}
          tone="light"
        />
      </div>

      {/* Data Table */}
      <DataTable
        data={filteredMenus}
        columns={columns}
        keyExtractor={(m) => m.id}
        activeRowId={editingMenu?.id}
        emptyMessage="Belum ada menu yang cocok dengan filter."
        footerText={`Menampilkan ${filteredMenus.length} dari ${sortedMenus.length} menu`}
      />

      {/* Add Menu Modal */}
      <AddMenuModal
        open={addOpen}
        categories={sortedCategories}
        onSave={(payload) => {
          void (async () => {
            const res = await addMenu(payload);
            if (res.ok && res.data) {
              setAddOpen(false);
              showToast(`${res.data.nama} berhasil ditambahkan`, 'success');
            } else {
              showToast(res.error || 'Gagal menambahkan menu.', 'error');
            }
          })();
        }}
        onClose={() => setAddOpen(false)}
        onError={(msg) => showToast(msg, 'error')}
      />

      {/* Edit Menu Slide-Over Drawer */}
      <Drawer
        open={Boolean(editingMenu)}
        title="Edit Menu"
        onClose={() => setEditingMenu(null)}
      >
        {editingMenu && (
          <MenuFormFields
            mode="edit"
            initialMenu={editingMenu}
            categories={sortedCategories}
            onSave={(payload) => {
              const targetId = editingMenu.id;
              void (async () => {
                const res = await editMenu(targetId, payload);
                if (res.ok) {
                  showToast(`${payload.nama} berhasil disimpan`, 'success');
                  setEditingMenu(null);
                } else {
                  showToast(res.error || 'Gagal menyimpan perubahan menu.', 'error');
                }
              })();
            }}
            onCancel={() => setEditingMenu(null)}
            onError={(msg) => showToast(msg, 'error')}
          />
        )}
      </Drawer>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingMenu)}
        title={deletingMenu ? `Hapus "${deletingMenu.nama}"?` : ''}
        description="Menu ini akan hilang dari website. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        icon="trash"
        onConfirm={() => {
          const target = deletingMenu;
          setDeletingMenu(null);
          if (!target) return;
          void (async () => {
            const res = await removeMenu(target.id);
            if (res.ok) {
              showToast(`${target.nama} dihapus`, 'deleted');
            } else {
              showToast(res.error || 'Gagal menghapus menu.', 'error');
            }
          })();
        }}
        onCancel={() => setDeletingMenu(null)}
      />
    </>
  );
};
