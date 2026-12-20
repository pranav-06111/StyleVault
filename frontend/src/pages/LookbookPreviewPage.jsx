import { useMemo, useState } from 'react';
import { useToast } from '../components/ui/Toast.jsx';
import { LookbookContent } from '../features/lookbook/LookbookContent.jsx';
import { LOOKBOOK_PREVIEW_OUTFITS } from '../features/lookbook/lookbookPreviewFixture.js';

export function LookbookPreviewPage() {
  const { showToast } = useToast();
  const [outfits, setOutfits] = useState(LOOKBOOK_PREVIEW_OUTFITS);
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    occasion: '',
    season: '',
    favourite: false,
    sort: 'newest',
    page: 1,
    limit: 9,
  });
  const [detailState, setDetailState] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredOutfits = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const list = outfits.filter((look) => {
      if (filters.favourite && !look.isFavourite) return false;
      if (filters.occasion && look.occasion !== filters.occasion) return false;
      if (filters.season && look.season !== filters.season) return false;
      if (q) {
        const matchTitle = look.name.toLowerCase().includes(q);
        const matchItems = look.items.some((i) => i.name.toLowerCase().includes(q));
        if (!matchTitle && !matchItems) return false;
      }
      return true;
    });

    if (filters.sort === 'name_asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (filters.sort === 'most_pieces') {
      return [...list].sort((a, b) => b.items.length - a.items.length);
    }
    if (filters.sort === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [outfits, searchInput, filters]);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      filters.occasion ||
      filters.season ||
      filters.favourite ||
      filters.sort !== 'newest'
  );

  return (
    <LookbookContent
      outfits={filteredOutfits}
      pagination={{ page: 1, limit: 9, total: filteredOutfits.length, totalPages: 1 }}
      filters={filters}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: 1 }))}
      onPageChange={() => {}}
      onResetFilters={() => {
        setSearchInput('');
        setFilters({ occasion: '', season: '', favourite: false, sort: 'newest', page: 1, limit: 9 });
      }}
      hasActiveFilters={hasActiveFilters}
      onToggleFavourite={(outfit) => {
        setOutfits((prev) =>
          prev.map((o) => (o.id === outfit.id ? { ...o, isFavourite: !o.isFavourite } : o))
        );
      }}
      detailOutfit={detailState?.outfit || null}
      detailLookLabel={detailState?.label || 'LOOK 01'}
      onOpenDetail={(outfit) => {
        const idx = filteredOutfits.findIndex((o) => o.id === outfit.id);
        setDetailState({
          outfit,
          label: `LOOK ${String(Math.max(0, idx) + 1).padStart(2, '0')}`,
        });
      }}
      onCloseDetail={() => setDetailState(null)}
      deleteTarget={deleteTarget}
      onRequestDelete={(outfit) => setDeleteTarget(outfit)}
      onConfirmDelete={(outfit) => {
        setOutfits((prev) => prev.filter((o) => o.id !== outfit.id));
        setDeleteTarget(null);
        showToast({ message: `Preview only — "${outfit.name}" removed from local preview.` });
      }}
      onCancelDelete={() => setDeleteTarget(null)}
      previewOnly
    />
  );
}
