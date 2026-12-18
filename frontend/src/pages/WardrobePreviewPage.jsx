import { useMemo, useState } from 'react';
import { DEFAULT_WARDROBE_FILTERS } from '../features/wardrobe/useWardrobeFilters.js';
import { WardrobeContent } from '../features/wardrobe/WardrobeContent.jsx';
import { WARDROBE_PREVIEW_ITEMS } from '../features/wardrobe/wardrobePreviewFixture.js';

export function WardrobePreviewPage() {
  const [items, setItems] = useState(WARDROBE_PREVIEW_ITEMS);
  const [filters, setFilters] = useState({ ...DEFAULT_WARDROBE_FILTERS });
  const [searchInput, setSearchInput] = useState('');
  const [detailItem, setDetailItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredItems = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const list = items.filter((item) => {
      if (filters.category && item.category !== filters.category) return false;
      if (filters.favourite && !item.isFavourite) return false;
      if (filters.color && item.color !== filters.color) return false;
      if (filters.fit && item.fit !== filters.fit) return false;
      if (filters.season && item.season !== filters.season) return false;
      if (q && !`${item.name} ${item.color} ${item.notes || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (filters.sort === 'name_asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (filters.sort === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [items, filters, searchInput]);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      filters.category ||
      filters.color ||
      filters.fit ||
      filters.season ||
      filters.favourite ||
      filters.sort !== 'newest'
  );

  return (
    <div className="flex flex-col flex-1">
      <div className="bg-secondary-bg border-b border-border-subtle px-gutter-md lg:px-page-margin py-gutter-xs text-center">
        <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
          DEVELOPMENT WARDROBE PREVIEW · LOCAL STITCH ASSETS ONLY
        </p>
      </div>
      <WardrobeContent
        items={filteredItems}
        pagination={{ page: 1, limit: 12, total: filteredItems.length, totalPages: 1 }}
        filters={filters}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: 1 }))}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        onResetFilters={() => {
          setSearchInput('');
          setFilters({ ...DEFAULT_WARDROBE_FILTERS });
        }}
        hasActiveFilters={hasActiveFilters}
        onToggleFavourite={(target) =>
          setItems((prev) =>
            prev.map((item) =>
              item.id === target.id ? { ...item, isFavourite: !item.isFavourite } : item
            )
          )
        }
        detailItem={detailItem}
        onOpenDetail={setDetailItem}
        onCloseDetail={() => setDetailItem(null)}
        deleteTarget={deleteTarget}
        onRequestDelete={setDeleteTarget}
        onConfirmDelete={(target) => {
          setItems((prev) => prev.filter((item) => item.id !== target.id));
          setDeleteTarget(null);
        }}
        onCancelDelete={() => setDeleteTarget(null)}
        onEdit={() => setDetailItem(null)}
        previewOnly
      />
    </div>
  );
}
