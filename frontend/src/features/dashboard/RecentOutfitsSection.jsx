import { Link } from 'react-router-dom';
import { OutfitCollagePreview } from '../../components/outfit/OutfitCollagePreview.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';

export function RecentOutfitsSection({ outfits = [], totalOutfits = 0 }) {
  return (
    <section aria-label="Recently saved outfits" className="bg-secondary-bg w-full py-section-sm">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
        <div className="flex items-end justify-between gap-gutter-md border-b border-border-subtle pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
              LOOKBOOK ARCHIVE
            </span>
            <h2 className="font-headline text-headline-lg uppercase text-primary-text">
              RECENTLY SAVED OUTFITS
            </h2>
          </div>

          <Link
            to="/lookbook"
            className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs hover:opacity-65 transition-opacity duration-state-change"
          >
            <span>FULL LOOKBOOK ({totalOutfits})</span>
            <Icon name="arrow_forward" size="sm" />
          </Link>
        </div>

        {outfits.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {outfits.slice(0, 3).map((outfit, index) => {
              const itemCount = outfit.itemCount ?? (outfit.items?.length || 0);
              const metaParts = [
                formatEnumLabel(outfit.occasion),
                formatEnumLabel(outfit.season),
                `${itemCount} ${itemCount === 1 ? 'PIECE' : 'PIECES'}`,
              ].filter(Boolean);

              return (
                <Link
                  key={outfit.id}
                  to={`/lookbook`}
                  className="flex flex-col gap-gutter-md group"
                >
                  <OutfitCollagePreview
                    items={outfit.items || []}
                    aspectClass="aspect-[3/4]"
                    bgClass="bg-primary-bg"
                    badgeLabel={`LOOK ${String(index + 1).padStart(2, '0')}`}
                  />
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-md uppercase text-primary-text group-hover:opacity-70 transition-opacity duration-state-change truncate">
                      {outfit.name}
                    </h3>
                    <p className="font-label text-label-sm uppercase tracking-widest text-secondary-text truncate">
                      {metaParts.join(' · ')}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="bg-primary-bg border border-border-subtle p-gutter-xl flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-title text-title-md uppercase text-primary-text">
                NO OUTFITS SAVED YET
              </p>
              <p className="font-body text-body-md text-secondary-text">
                Arrange garments on the Outfit Studio canvas to build your personal lookbook.
              </p>
            </div>
            <Link
              to="/studio"
              className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-lg py-gutter-md font-label text-label-sm uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change shrink-0"
            >
              CREATE OUTFIT
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
