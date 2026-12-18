import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast.jsx';
import {
  useClothingList,
  useDeleteClothing,
  useToggleClothingFavourite,
} from '../features/wardrobe/useClothing.js';
import { useWardrobeFilters } from '../features/wardrobe/useWardrobeFilters.js';
import { WardrobeContent } from '../features/wardrobe/WardrobeContent.jsx';

export function WardrobePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    filters,
    searchInput,
    setSearchInput,
    updateFilter,
    setPage,
    resetFilters,
    hasActiveFilters,
  } = useWardrobeFilters();

  const { data, isLoading, isError, error, refetch } = useClothingList(filters);
  const toggleFavouriteMutation = useToggleClothingFavourite();
  const deleteMutation = useDeleteClothing();

  const [togglingItemId, setTogglingItemId] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: filters.page, limit: filters.limit, total: 0, totalPages: 1 };

  async function handleToggleFavourite(item) {
    if (togglingItemId === item.id) return;
    setTogglingItemId(item.id);
    try {
      await toggleFavouriteMutation.mutateAsync({
        id: item.id,
        isFavourite: !item.isFavourite,
      });
    } catch (err) {
      showToast({ message: err?.message || 'Unable to update favourite status.', tone: 'dark' });
    } finally {
      setTogglingItemId(null);
    }
  }

  async function handleConfirmDelete(item) {
    setDeleteError('');
    try {
      await deleteMutation.mutateAsync(item.id);
      setDeleteTarget(null);
      showToast({ message: `Removed "${item.name}" from your wardrobe.` });
      if (items.length === 1 && filters.page > 1) {
        setPage(filters.page - 1);
      }
    } catch (err) {
      setDeleteError(err?.message || 'Unable to delete this garment right now.');
    }
  }

  function handleEdit(item) {
    setDetailItem(null);
    navigate(`/wardrobe/${item.id}/edit`);
  }

  return (
    <WardrobeContent
      items={items}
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
      togglingItemId={togglingItemId}
      detailItem={detailItem}
      onOpenDetail={(item) => setDetailItem(item)}
      onCloseDetail={() => setDetailItem(null)}
      deleteTarget={deleteTarget}
      isDeleting={deleteMutation.isPending}
      deleteError={deleteError}
      onRequestDelete={(item) => {
        setDeleteError('');
        setDeleteTarget(item);
      }}
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={() => {
        setDeleteError('');
        setDeleteTarget(null);
      }}
      onEdit={handleEdit}
    />
  );
}
