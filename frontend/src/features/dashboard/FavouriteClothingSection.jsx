import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon.jsx';
import { GarmentCard } from '../../components/wardrobe/GarmentCard.jsx';

export function FavouriteClothingSection({
  items = [],
  onToggleFavourite,
  isTogglingFavourite = false,
}) {
  return (
    <section
      aria-label="Favourite clothing pieces"
      className="bg-primary-bg w-full py-section-sm border-b border-border-subtle"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
        <div className="flex items-end justify-between gap-gutter-md border-b border-border-subtle pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
              CORE ESSENTIALS
            </span>
            <h2 className="font-headline text-headline-lg uppercase text-primary-text">
              FAVOURITE PIECES
            </h2>
          </div>

          <Link
            to="/wardrobe?favourite=true"
            className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs hover:opacity-65 transition-opacity duration-state-change"
          >
            <span>MANAGE FAVOURITES</span>
            <Icon name="arrow_forward" size="sm" />
          </Link>
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {items.slice(0, 4).map((item) => (
              <GarmentCard
                key={item.id}
                item={item}
                imageBgClass="bg-secondary-bg"
                showFavouriteButton
                onToggleFavourite={onToggleFavourite}
                isTogglingFavourite={isTogglingFavourite}
              />
            ))}
          </div>
        ) : (
          <div className="bg-secondary-bg border border-border-subtle p-gutter-xl flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-title text-title-md uppercase text-primary-text">
                NO FAVOURITE PIECES MARKED
              </p>
              <p className="font-body text-body-md text-secondary-text">
                Star essential garments in My Wardrobe to pin your core rotation here.
              </p>
            </div>
            <Link
              to="/wardrobe"
              className="inline-flex items-center justify-center border border-primary-text text-primary-text px-gutter-lg py-gutter-md font-label text-label-sm uppercase tracking-widest hover:bg-dark-surface hover:text-white transition-colors duration-state-change shrink-0"
            >
              BROWSE WARDROBE
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
