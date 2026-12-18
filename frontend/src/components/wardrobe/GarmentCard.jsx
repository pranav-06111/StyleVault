import { useState } from 'react';
import { cn } from '../../utils/cn.js';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';
import { Icon } from '../ui/Icon.jsx';

export function GarmentCard({
  item,
  imageBgClass = 'bg-primary-bg',
  showFavouriteButton = false,
  onToggleFavourite,
  isTogglingFavourite = false,
  showActions = false,
  showFit = false,
  onViewDetails,
  onEdit,
  onDelete,
}) {
  const [imgError, setImgError] = useState(false);

  const subtitleParts = showFit
    ? [formatEnumLabel(item.category), formatEnumLabel(item.gender), formatEnumLabel(item.fit)].filter(Boolean)
    : [formatEnumLabel(item.category), formatEnumLabel(item.gender)].filter(Boolean);

  const isInteractive = Boolean(onViewDetails);

  return (
    <article className="flex flex-col gap-gutter-sm group">
      <div className={cn('relative aspect-[3/4] w-full overflow-hidden', imageBgClass)}>
        {item.imageUrl && !imgError ? (
          isInteractive ? (
            <button
              type="button"
              onClick={() => onViewDetails(item)}
              aria-label={`View details for ${item.name}`}
              className="w-full h-full block p-0 border-0 bg-transparent cursor-pointer"
            >
              <img
                src={item.imageUrl}
                alt={item.name}
                loading="lazy"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
              />
            </button>
          ) : (
            <img
              src={item.imageUrl}
              alt={item.name}
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          <div
            onClick={isInteractive ? () => onViewDetails(item) : undefined}
            className={cn(
              'w-full h-full flex flex-col items-center justify-center gap-gutter-xs p-gutter-md text-secondary-text',
              isInteractive && 'cursor-pointer'
            )}
          >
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
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavourite?.(item);
            }}
            className="absolute top-gutter-sm right-gutter-sm w-8 h-8 bg-secondary-bg flex items-center justify-center text-primary-text hover:opacity-80 transition-opacity duration-state-change disabled:opacity-50"
          >
            <Icon name="favorite" filled={Boolean(item.isFavourite)} size="md" />
          </button>
        ) : null}

        {showActions ? (
          <div className="absolute bottom-0 inset-x-0 bg-secondary-bg/95 border-t border-border-subtle px-gutter-md py-gutter-sm flex items-center justify-between opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-state-change">
            <button
              type="button"
              onClick={() => onViewDetails?.(item)}
              className="font-label text-label-sm uppercase tracking-widest text-primary-text hover:opacity-60"
            >
              VIEW DETAILS
            </button>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-label={`Edit ${item.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.(item);
                }}
                className="w-6 h-6 flex items-center justify-center text-primary-text hover:opacity-60"
              >
                <Icon name="edit" size="sm" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${item.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.(item);
                }}
                className="w-6 h-6 flex items-center justify-center text-primary-text hover:opacity-60"
              >
                <Icon name="delete" size="sm" />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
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
