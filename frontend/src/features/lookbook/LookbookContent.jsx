import { ErrorState } from '../../components/ui/ErrorState.jsx';
import { DeleteOutfitDialog } from './DeleteOutfitDialog.jsx';
import { LookbookFilterBar } from './LookbookFilterBar.jsx';
import { LookbookGrid } from './LookbookGrid.jsx';
import { LookbookHeader } from './LookbookHeader.jsx';
import { LookbookLoadingState } from './LookbookLoadingState.jsx';
import { LookbookPagination } from './LookbookPagination.jsx';
import { OutfitDetailModal } from './OutfitDetailModal.jsx';

export function LookbookContent({
  outfits = [],
  pagination = { page: 1, limit: 9, total: 0, totalPages: 1 },
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onPageChange,
  onResetFilters,
  hasActiveFilters = false,
  isLoading = false,
  isError = false,
  error = null,
  onRetry,
  onToggleFavourite,
  togglingOutfitId = null,
  detailOutfit = null,
  detailLookLabel = 'LOOK 01',
  onOpenDetail,
  onCloseDetail,
  deleteTarget = null,
  isDeleting = false,
  deleteError = '',
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
  previewOnly = false,
}) {
  return (
    <div className="flex flex-col flex-1">
      <LookbookHeader total={pagination.total ?? 0} isLoading={isLoading} />

      <LookbookFilterBar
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
            <LookbookLoadingState />
          ) : isError ? (
            <ErrorState
              title="UNABLE TO LOAD LOOKBOOK"
              message={
                error?.message ||
                'We could not retrieve your saved outfits right now. Please try again.'
              }
              onRetry={onRetry}
            />
          ) : (
            <>
              <LookbookGrid
                outfits={outfits}
                page={pagination.page}
                limit={pagination.limit}
                hasActiveFilters={hasActiveFilters}
                togglingOutfitId={togglingOutfitId}
                onResetFilters={onResetFilters}
                onToggleFavourite={onToggleFavourite}
                onViewDetails={onOpenDetail}
                onDelete={onRequestDelete}
              />

              <LookbookPagination pagination={pagination} onPageChange={onPageChange} />
            </>
          )}
        </div>
      </section>

      <OutfitDetailModal
        outfit={detailOutfit}
        lookLabel={detailLookLabel}
        previewOnly={previewOnly}
        onClose={onCloseDetail}
        onDelete={(item) => {
          onCloseDetail?.();
          onRequestDelete?.(item);
        }}
      />

      <DeleteOutfitDialog
        outfit={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onConfirm={onConfirmDelete}
        onClose={onCancelDelete}
      />
    </div>
  );
}
