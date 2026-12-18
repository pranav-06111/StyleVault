import { ErrorState } from '../../components/ui/ErrorState.jsx';
import { DeleteClothingDialog } from './DeleteClothingDialog.jsx';
import { GarmentDetailModal } from './GarmentDetailModal.jsx';
import { WardrobeFilterBar } from './WardrobeFilterBar.jsx';
import { WardrobeGrid } from './WardrobeGrid.jsx';
import { WardrobeHeader } from './WardrobeHeader.jsx';
import { WardrobeLoadingState } from './WardrobeLoadingState.jsx';
import { WardrobePagination } from './WardrobePagination.jsx';

export function WardrobeContent({
  items = [],
  pagination = { page: 1, totalPages: 1, total: 0 },
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onPageChange,
  onResetFilters,
  hasActiveFilters,
  isLoading = false,
  isError = false,
  error = null,
  onRetry,
  onToggleFavourite,
  togglingItemId = null,
  detailItem = null,
  onOpenDetail,
  onCloseDetail,
  deleteTarget = null,
  isDeleting = false,
  deleteError = '',
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
  onEdit,
  previewOnly = false,
}) {
  return (
    <div className="flex flex-col flex-1">
      <WardrobeHeader total={pagination.total ?? 0} isLoading={isLoading} />

      <WardrobeFilterBar
        filters={filters}
        searchInput={searchInput}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
        onResetFilters={onResetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      <section className="bg-secondary-bg w-full py-section-sm flex-1">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          {isLoading ? (
            <WardrobeLoadingState />
          ) : isError ? (
            <ErrorState
              title="UNABLE TO LOAD WARDROBE"
              message={
                error?.message ||
                'We could not retrieve your garments right now. Please try again.'
              }
              onRetry={onRetry}
            />
          ) : (
            <>
              <WardrobeGrid
                items={items}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={onResetFilters}
                onToggleFavourite={onToggleFavourite}
                togglingItemId={togglingItemId}
                onViewDetails={onOpenDetail}
                onEdit={onEdit}
                onDelete={onRequestDelete}
              />

              <WardrobePagination pagination={pagination} onPageChange={onPageChange} />
            </>
          )}
        </div>
      </section>

      <GarmentDetailModal
        item={detailItem}
        previewOnly={previewOnly}
        onClose={onCloseDetail}
        onEdit={onEdit}
        onDelete={(item) => {
          onCloseDetail?.();
          onRequestDelete?.(item);
        }}
      />

      <DeleteClothingDialog
        item={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onConfirm={onConfirmDelete}
        onClose={onCancelDelete}
      />
    </div>
  );
}
