import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon.jsx';
import { GarmentCard } from '../../components/wardrobe/GarmentCard.jsx';

export function WardrobeGrid({
  items = [],
  hasActiveFilters = false,
  onResetFilters,
  onToggleFavourite,
  togglingItemId = null,
  onViewDetails,
  onEdit,
  onDelete,
}) {
  if (items.length === 0) {
    if (hasActiveFilters) {
      return (
        <div
          data-testid="wardrobe-no-matches"
          className="py-section-lg flex flex-col items-center justify-center text-center gap-gutter-md border border-border-subtle bg-primary-bg p-section-sm"
        >
          <Icon name="checkroom" size="lg" className="text-secondary-text" />
          <p className="font-headline text-headline-md uppercase text-primary-text">
            NO PIECES MATCH THESE FILTERS
          </p>
          <p className="font-body text-body-md text-secondary-text max-w-md">
            Adjust your search or clear active filters to view your full archive.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-gutter-sm bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
          >
            RESET FILTERS
          </button>
        </div>
      );
    }

    return (
      <div
        data-testid="wardrobe-empty"
        className="py-section-lg flex flex-col items-center justify-center text-center gap-gutter-md border border-border-subtle bg-primary-bg p-section-sm"
      >
        <Icon name="checkroom" size="lg" className="text-secondary-text" />
        <p className="font-headline text-headline-md uppercase text-primary-text">
          YOUR WARDROBE ARCHIVE IS EMPTY
        </p>
        <p className="font-body text-body-md text-secondary-text max-w-md">
          Upload your first garment to start organizing your personal collection.
        </p>
        <Link
          to="/wardrobe/new"
          className="mt-gutter-sm bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
        >
          + ADD CLOTHING
        </Link>
      </div>
    );
  }

  return (
    <div
      data-testid="wardrobe-grid"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-gutter-lg gap-y-section-sm items-stretch"
    >
      {items.map((item) => (
        <GarmentCard
          key={item.id}
          item={item}
          imageBgClass="bg-primary-bg"
          showFavouriteButton
          onToggleFavourite={onToggleFavourite}
          isTogglingFavourite={togglingItemId === item.id}
          showActions
          showFit
          onViewDetails={onViewDetails}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
