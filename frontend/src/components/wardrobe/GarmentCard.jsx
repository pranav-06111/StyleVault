import { useState } from 'react';
import { Icon } from '../ui/Icon.jsx';
import { cn } from '../../utils/cn.js';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';

export function GarmentCard({
  item,
  imageBgClass = 'bg-primary-bg',
  showFavouriteButton = false,
  onToggleFavourite,
  isTogglingFavourite = false,
}) {
  const [imgError, setImgError] = useState(false);
  const subtitleParts = [formatEnumLabel(item.category), formatEnumLabel(item.gender)].filter(Boolean);

  return (
    <article className="flex flex-col gap-gutter-sm">
      <div className={cn('relative aspect-[3/4] w-full overflow-hidden', imageBgClass)}>
        {item.imageUrl && !imgError ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-gutter-xs p-gutter-md text-secondary-text">
            <Icon name="checkroom" size="lg" className="opacity-50" />
            <span className="font-mono text-mono-sm uppercase tracking-widest text-center">
              IMAGE UNAVAILABLE
            </span>
          </div>
        )}

        {showFavouriteButton ? (
          <button
            type="button"
            aria-label={
              item.isFavourite
                ? `Remove ${item.name} from favourites`
                : `Add ${item.name} to favourites`
            }
            aria-pressed={Boolean(item.isFavourite)}
            disabled={isTogglingFavourite}
            onClick={() => onToggleFavourite?.(item)}
            className="absolute top-gutter-sm right-gutter-sm w-8 h-8 bg-secondary-bg flex items-center justify-center text-primary-text hover:opacity-80 transition-opacity duration-state-change disabled:opacity-50"
          >
            <Icon name="favorite" filled={Boolean(item.isFavourite)} size="md" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <h3 className="font-label text-label-md uppercase text-primary-text truncate">
          {item.name}
        </h3>
        <p className="font-label text-label-sm uppercase text-secondary-text truncate">
          {subtitleParts.join(' · ')}
        </p>
      </div>
    </article>
  );
}
