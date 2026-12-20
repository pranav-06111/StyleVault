import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon.jsx';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';
import { OutfitCollagePreview } from './OutfitCollagePreview.jsx';

export function OutfitCard({
  outfit,
  lookIndex = 0,
  isTogglingFavourite = false,
  onToggleFavourite,
  onViewDetails,
  onDelete,
}) {
  const items = Array.isArray(outfit.items) ? outfit.items : [];
  const itemCount = outfit.itemCount ?? items.length;
  const badgeLabel = `LOOK ${String(lookIndex + 1).padStart(2, '0')}`;
  const metaParts = [
    formatEnumLabel(outfit.occasion),
    formatEnumLabel(outfit.season),
    `${itemCount} ${itemCount === 1 ? 'PIECE' : 'PIECES'}`,
  ].filter(Boolean);

  return (
    <article
      data-testid={`outfit-card-${outfit.id}`}
      className="flex flex-col justify-between gap-gutter-md bg-transparent rounded-none group"
    >
      {/* Outfit Composition Stage */}
      <div className="relative bg-primary-bg aspect-[3/4] w-full overflow-hidden">
        <button
          type="button"
          aria-label={`View details for ${outfit.name}`}
          onClick={() => onViewDetails?.(outfit)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-text"
        >
          <OutfitCollagePreview
            items={items}
            aspectClass="aspect-[3/4]"
            bgClass="bg-primary-bg"
            badgeLabel={badgeLabel}
          />
        </button>

        {/* Favourite Toggle */}
        <button
          type="button"
          disabled={isTogglingFavourite}
          aria-label={
            outfit.isFavourite
              ? `Remove ${outfit.name} from favourites`
              : `Save ${outfit.name} to favourites`
          }
          aria-pressed={Boolean(outfit.isFavourite)}
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavourite?.(outfit);
          }}
          className="absolute top-gutter-sm right-gutter-sm z-30 w-9 h-9 bg-secondary-bg flex items-center justify-center text-primary-text hover:opacity-70 transition-opacity duration-state-change disabled:opacity-40"
        >
          <Icon name="favorite" size="md" filled={Boolean(outfit.isFavourite)} />
        </button>
      </div>

      {/* Look Metadata & Actions */}
      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2
              title={outfit.name}
              className="font-title text-title-md uppercase text-primary-text truncate"
            >
              {outfit.name}
            </h2>
            <p className="font-label text-label-sm uppercase tracking-widest text-secondary-text truncate">
              {metaParts.join(' · ')}
            </p>
          </div>
        </div>

        {/* Understated Actions */}
        <div className="flex items-center justify-between pt-gutter-xs border-t border-border-subtle">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onViewDetails?.(outfit)}
              className="font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs hover:opacity-65 transition-opacity duration-state-change"
            >
              VIEW DETAILS
            </button>
            <Link
              to={`/studio/${outfit.id}/edit`}
              className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text transition-colors duration-state-change pb-gutter-xs"
            >
              EDIT IN STUDIO
            </Link>
          </div>
          <button
            type="button"
            aria-label={`Delete ${outfit.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onDelete?.(outfit);
            }}
            className="w-8 h-8 flex items-center justify-end text-secondary-text hover:text-primary-text transition-colors duration-state-change"
          >
            <Icon name="delete" size="md" />
          </button>
        </div>
      </div>
    </article>
  );
}
