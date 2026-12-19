import { useState } from 'react';
import { Icon } from '../../components/ui/Icon.jsx';
import { cn } from '../../utils/cn.js';

export function StudioGarmentCard({
  item,
  isSelected = false,
  disabled = false,
  onToggle,
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <button
      type="button"
      data-testid={`studio-garment-${item.id}`}
      aria-pressed={isSelected}
      disabled={disabled}
      onClick={() => onToggle?.(item)}
      className="wardrobe-pick-btn text-left flex flex-col gap-gutter-xs group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-text disabled:opacity-50"
    >
      <div
        className={cn(
          'relative aspect-[3/4] w-full bg-primary-bg overflow-hidden transition-colors duration-state-change',
          isSelected
            ? 'border-2 border-primary-text'
            : 'border border-transparent hover:border-border-subtle'
        )}
      >
        {item.imageUrl && !imgError ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-gutter-xs text-secondary-text">
            <Icon name="checkroom" size="md" className="opacity-50" />
            <span className="font-mono text-mono-sm uppercase text-center truncate max-w-full">
              {item.name}
            </span>
          </div>
        )}

        {isSelected ? (
          <span className="absolute top-gutter-xs right-gutter-xs w-5 h-5 bg-dark-surface text-white flex items-center justify-center">
            <Icon name="check" size="sm" />
          </span>
        ) : null}
      </div>

      <span
        title={item.name}
        className="font-label text-label-sm uppercase text-primary-text leading-tight line-clamp-2"
      >
        {item.name}
      </span>
    </button>
  );
}
