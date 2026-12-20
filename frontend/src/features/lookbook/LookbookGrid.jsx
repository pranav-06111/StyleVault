import { Link } from 'react-router-dom';
import { OutfitCard } from '../../components/outfit/OutfitCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export function LookbookGrid({
  outfits = [],
  page = 1,
  limit = 9,
  hasActiveFilters = false,
  togglingOutfitId = null,
  onResetFilters,
  onToggleFavourite,
  onViewDetails,
  onDelete,
}) {
  if (outfits.length === 0) {
    return (
      <div
        data-testid={hasActiveFilters ? 'lookbook-no-results' : 'lookbook-empty-state'}
        className="py-section-lg flex flex-col items-center justify-center text-center gap-gutter-md border border-border-subtle bg-primary-bg p-section-sm"
      >
        <Icon name="auto_stories" size="xl" className="text-secondary-text" />
        <p className="font-headline text-headline-md uppercase text-primary-text">
          {hasActiveFilters ? 'NO LOOKS MATCH THESE FILTERS' : 'YOUR LOOKBOOK IS EMPTY'}
        </p>
        <p className="font-body text-body-md text-secondary-text max-w-md">
          {hasActiveFilters
            ? 'Adjust your search or clear active filters to browse your full lookbook archive.'
            : 'Compose your first outfit in Outfit Studio to begin archiving signature looks.'}
        </p>
        {hasActiveFilters ? (
          <Button type="button" variant="primary" size="md" onClick={onResetFilters}>
            RESET FILTERS
          </Button>
        ) : (
          <Link
            to="/studio"
            className="mt-gutter-sm inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
          >
            + CREATE OUTFIT
          </Link>
        )}
      </div>
    );
  }

  const startOffset = (Math.max(1, page) - 1) * limit;

  return (
    <div
      id="lookbook-grid"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-gutter-lg gap-y-section-sm items-stretch"
    >
      {outfits.map((outfit, index) => (
        <OutfitCard
          key={outfit.id}
          outfit={outfit}
          lookIndex={startOffset + index}
          isTogglingFavourite={togglingOutfitId === outfit.id}
          onToggleFavourite={onToggleFavourite}
          onViewDetails={onViewDetails}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
