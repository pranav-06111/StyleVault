import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { cn } from '../../utils/cn.js';
import { MAX_OUTFIT_ITEMS } from './canvasGeometry.js';
import { StudioGarmentCard } from './StudioGarmentCard.jsx';

const STUDIO_CATEGORIES = [
  { value: '', label: 'ALL' },
  { value: 'tops', label: 'TOPS' },
  { value: 'bottoms', label: 'BOTTOMS' },
  { value: 'outerwear', label: 'OUTERWEAR' },
  { value: 'dresses', label: 'DRESSES' },
  { value: 'ethnic_wear', label: 'ETHNIC' },
  { value: 'footwear', label: 'FOOTWEAR' },
  { value: 'accessories', label: 'ACCESSORIES' },
];

export function StudioWardrobePanel({
  items = [],
  pagination = { page: 1, totalPages: 1, total: 0 },
  searchInput = '',
  category = '',
  favouriteOnly = false,
  selectedIds = new Set(),
  isLoading = false,
  isError = false,
  error = null,
  isSubmitting = false,
  onSearchChange,
  onCategoryChange,
  onFavouriteChange,
  onPageChange,
  onRetry,
  onToggleGarment,
}) {
  const selectedCount = selectedIds.size;
  const hasFilters = Boolean(searchInput.trim() || category || favouriteOnly);

  return (
    <aside
      aria-label="Wardrobe selection"
      className="lg:col-span-3 bg-secondary-bg p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-label text-label-md uppercase tracking-widest text-primary-text">
          WARDROBE
        </h2>
        <span
          id="selection-count"
          data-testid="studio-selection-count"
          className="font-mono text-mono-sm uppercase text-secondary-text tabular-nums shrink-0"
        >
          {selectedCount} / {MAX_OUTFIT_ITEMS} SELECTED
        </span>
      </div>

      {/* Search */}
      <div className="relative flex items-center border-b border-border-subtle focus-within:border-primary-text transition-colors duration-state-change">
        <Icon name="search" size="sm" className="text-secondary-text mr-gutter-xs" />
        <input
          id="studio-search"
          type="search"
          aria-label="Search wardrobe items"
          placeholder="SEARCH PIECES..."
          value={searchInput}
          onChange={(event) => onSearchChange?.(event.target.value)}
          className="w-full bg-transparent border-0 py-gutter-sm px-0 font-label text-label-sm uppercase tracking-widest text-primary-text placeholder:text-secondary-text focus:outline-none focus:ring-0"
        />
      </div>

      {/* Compact Category Filters + Favourites */}
      <div className="flex flex-wrap gap-gutter-xs" role="tablist" aria-label="Filter wardrobe">
        {STUDIO_CATEGORIES.map((cat) => {
          const active = category === cat.value;
          return (
            <button
              key={cat.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange?.(cat.value)}
              className={cn(
                'studio-cat-btn px-gutter-sm py-gutter-xs font-label text-label-sm uppercase tracking-widest rounded-none transition-colors duration-state-change',
                active
                  ? 'bg-dark-surface text-white'
                  : 'bg-primary-bg text-primary-text hover:opacity-75'
              )}
            >
              {cat.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={favouriteOnly}
          onClick={() => onFavouriteChange?.(!favouriteOnly)}
          className={cn(
            'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs font-label text-label-sm uppercase tracking-widest rounded-none transition-colors duration-state-change',
            favouriteOnly
              ? 'bg-dark-surface text-white'
              : 'bg-primary-bg text-primary-text hover:opacity-75'
          )}
        >
          <Icon name="favorite" size="sm" filled={favouriteOnly} />
          <span>FAVOURITES</span>
        </button>
      </div>

      {/* Garment Grid / States */}
      {isLoading ? (
        <div
          data-testid="studio-wardrobe-loading"
          className="grid grid-cols-2 gap-gutter-md pt-gutter-xs"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex flex-col gap-gutter-xs">
              <Skeleton className="aspect-[3/4] w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="bg-primary-bg border border-border-subtle p-gutter-md flex flex-col gap-gutter-sm">
          <p className="font-label text-label-sm uppercase text-primary-text">
            UNABLE TO LOAD WARDROBE
          </p>
          <p className="font-body text-body-md text-secondary-text">
            {error?.message || 'Could not retrieve your garments.'}
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            RETRY
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-primary-bg border border-border-subtle p-gutter-lg flex flex-col items-start gap-gutter-sm">
          <p className="font-label text-label-sm uppercase text-primary-text">
            {hasFilters ? 'NO MATCHING GARMENTS' : 'YOUR WARDROBE IS EMPTY'}
          </p>
          <p className="font-body text-body-md text-secondary-text">
            {hasFilters
              ? 'Try clearing your search or category filter.'
              : 'Add clothing pieces to your wardrobe before composing an outfit.'}
          </p>
          {hasFilters ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onSearchChange?.('');
                onCategoryChange?.('');
                onFavouriteChange?.(false);
              }}
            >
              RESET FILTERS
            </Button>
          ) : (
            <Link
              to="/wardrobe/new"
              className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-md py-gutter-sm rounded-none font-label text-label-sm uppercase tracking-widest hover:opacity-85"
            >
              + ADD CLOTHING
            </Link>
          )}
        </div>
      ) : (
        <>
          <div
            id="studio-wardrobe-grid"
            className="grid grid-cols-2 gap-gutter-md pt-gutter-xs"
          >
            {items.map((item) => (
              <StudioGarmentCard
                key={item.id}
                item={item}
                isSelected={selectedIds.has(item.id)}
                disabled={isSubmitting}
                onToggle={onToggleGarment}
              />
            ))}
          </div>

          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-gutter-sm border-t border-border-subtle">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange?.(pagination.page - 1)}
                className="font-label text-label-sm uppercase tracking-widest text-primary-text disabled:opacity-40"
              >
                PREV
              </button>
              <span className="font-mono text-mono-sm uppercase text-secondary-text tabular-nums">
                {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange?.(pagination.page + 1)}
                className="font-label text-label-sm uppercase tracking-widest text-primary-text disabled:opacity-40"
              >
                NEXT
              </button>
            </div>
          ) : null}
        </>
      )}
    </aside>
  );
}
