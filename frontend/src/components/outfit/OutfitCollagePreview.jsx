import { useState } from 'react';
import { Icon } from '../ui/Icon.jsx';
import { cn } from '../../utils/cn.js';

function CollageItem({ item }) {
  const [imgError, setImgError] = useState(false);

  const leftPct = Number.isFinite(Number(item.posX)) ? Math.max(0, Math.min(95, Number(item.posX))) : 0;
  const topPct = Number.isFinite(Number(item.posY)) ? Math.max(0, Math.min(95, Number(item.posY))) : 0;
  const widthPct = Number.isFinite(Number(item.widthPct))
    ? Math.max(10, Math.min(100, Number(item.widthPct)))
    : 35;
  const zIndex = Number.isFinite(Number(item.zIndex)) ? Number(item.zIndex) : 1;

  return (
    <div
      data-testid="collage-item"
      data-clothing-id={item.clothingItemId}
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: `${widthPct}%`,
        zIndex,
      }}
      className="absolute aspect-[3/4] bg-surface-card border border-border-subtle overflow-hidden"
    >
      {item.imageUrl && !imgError ? (
        <img
          src={item.imageUrl}
          alt={item.name || 'Outfit garment'}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-gutter-xs text-secondary-text">
          <Icon name="checkroom" size="md" className="opacity-50" />
          <span className="font-mono text-mono-sm uppercase tracking-widest text-center truncate max-w-full">
            {item.name || 'PIECE'}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Renders an outfit's saved canvas composition using normalized percentage coordinates
 * (posX, posY, widthPct, zIndex) so previews scale proportionally across viewports.
 */
export function OutfitCollagePreview({
  items = [],
  aspectClass = 'aspect-[3/4]',
  bgClass = 'bg-primary-bg',
  badgeLabel = null,
  className = '',
}) {
  const orderedItems = [...items].sort((a, b) => (Number(a.zIndex) || 0) - (Number(b.zIndex) || 0));

  return (
    <div
      data-testid="outfit-collage-preview"
      className={cn('relative w-full overflow-hidden', aspectClass, bgClass, className)}
    >
      {orderedItems.length > 0 ? (
        orderedItems.map((item, idx) => (
          <CollageItem
            key={`${item.clothingItemId || item.name || 'item'}-${idx}`}
            item={item}
          />
        ))
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-gutter-xs text-secondary-text p-gutter-lg">
          <Icon name="style" size="lg" className="opacity-40" />
          <span className="font-mono text-mono-sm uppercase tracking-widest">
            NO PIECES IN LOOK
          </span>
        </div>
      )}

      {badgeLabel ? (
        <span className="absolute top-gutter-sm left-gutter-sm z-30 bg-secondary-bg px-gutter-sm py-gutter-xs font-mono text-mono-sm uppercase tracking-widest text-primary-text">
          {badgeLabel}
        </span>
      ) : null}
    </div>
  );
}
