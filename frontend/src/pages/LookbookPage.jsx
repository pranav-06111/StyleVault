import { useState } from 'react';
import { useToast } from '../components/ui/Toast.jsx';
import { LookbookContent } from '../features/lookbook/LookbookContent.jsx';
import { useLookbookFilters } from '../features/lookbook/useLookbookFilters.js';
import {
  useDeleteOutfit,
  useOutfitsList,
  useToggleOutfitFavourite,
} from '../features/outfits/useOutfits.js';

export function LookbookPage() {
  const { showToast } = useToast();
  const {
    filters,
    searchInput,
    setSearchInput,
    updateFilter,
    setPage,
    resetFilters,
    hasActiveFilters,
  } = useLookbookFilters();

  const { data, isLoading, isError, error, refetch } = useOutfitsList(filters);
  const toggleFavouriteMutation = useToggleOutfitFavourite();
  const deleteMutation = useDeleteOutfit();

  const [togglingOutfitId, setTogglingOutfitId] = useState(null);
  const [detailState, setDetailState] = useState(null); // { outfit, label }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const outfits = data?.outfits ?? [];
  const pagination = data?.pagination ?? {
    page: filters.page,
    limit: filters.limit,
    total: 0,
    totalPages: 1,
  };

  async function handleToggleFavourite(outfit) {
    if (togglingOutfitId === outfit.id) return;
    setTogglingOutfitId(outfit.id);
    try {
      await toggleFavouriteMutation.mutateAsync({
        id: outfit.id,
        isFavourite: !outfit.isFavourite,
      });
    } catch (err) {
      showToast({
        message: err?.message || 'Unable to update favourite status.',
        tone: 'dark',
      });
    } finally {
      setTogglingOutfitId(null);
    }
  }

  async function handleConfirmDelete(outfit) {
    if (deleteMutation.isPending) return;
    setDeleteError('');
    try {
      await deleteMutation.mutateAsync(outfit.id);
      setDeleteTarget(null);
      if (detailState?.outfit?.id === outfit.id) {
        setDetailState(null);
      }
      showToast({ message: `Removed "${outfit.name}" from your lookbook.` });
      if (outfits.length === 1 && filters.page > 1) {
        setPage(filters.page - 1);
      }
    } catch (err) {
      setDeleteError(err?.message || 'Unable to delete this outfit right now.');
    }
  }

  function handleOpenDetail(outfit) {
    const idx = outfits.findIndex((o) => o.id === outfit.id);
    const num = (Math.max(1, pagination.page) - 1) * (pagination.limit || 9) + Math.max(0, idx) + 1;
    setDetailState({
      outfit,
      label: `LOOK ${String(num).padStart(2, '0')}`,
    });
  }

  return (
    <LookbookContent
      outfits={outfits}
      pagination={pagination}
      filters={filters}
      searchInput={searchInput}
      onSearchChange={setSearchInput}
      onFilterChange={updateFilter}
      onPageChange={setPage}
      onResetFilters={resetFilters}
      hasActiveFilters={hasActiveFilters}
      isLoading={isLoading}
      isError={isError}
      error={error}
      onRetry={() => refetch()}
      onToggleFavourite={handleToggleFavourite}
      togglingOutfitId={togglingOutfitId}
      detailOutfit={detailState?.outfit || null}
      detailLookLabel={detailState?.label || 'LOOK 01'}
      onOpenDetail={handleOpenDetail}
      onCloseDetail={() => setDetailState(null)}
      deleteTarget={deleteTarget}
      isDeleting={deleteMutation.isPending}
      deleteError={deleteError}
      onRequestDelete={(outfit) => {
        setDeleteError('');
        setDeleteTarget(outfit);
      }}
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={() => {
        setDeleteError('');
        setDeleteTarget(null);
      }}
    />
  );
}
