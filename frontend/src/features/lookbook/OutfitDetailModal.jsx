import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OutfitCollagePreview } from '../../components/outfit/OutfitCollagePreview.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';
import { useOutfitDetail } from '../outfits/useOutfits.js';

function PieceThumbnail({ item }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="w-12 h-16 bg-primary-bg shrink-0 overflow-hidden border border-border-subtle">
      {item.imageUrl && !imgError ? (
        <img
          src={item.imageUrl}
          alt={item.name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-secondary-text">
          <Icon name="checkroom" size="sm" />
        </div>
      )}
    </div>
  );
}

function formatArchivedDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return `ARCHIVED ${date
    .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    .toUpperCase()}`;
}

export function OutfitDetailModal({
  outfit = null,
  lookLabel = 'LOOK 01',
  previewOnly = false,
  onClose,
  onDelete,
}) {
  const detailQuery = useOutfitDetail(
    previewOnly ? null : outfit?.id,
    previewOnly ? null : outfit
  );

  const activeOutfit = previewOnly ? outfit : detailQuery.data || outfit;
  const isError = !previewOnly && detailQuery.isError && !detailQuery.data;

  useEffect(() => {
    if (!outfit) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outfit, onClose]);

  if (!outfit) return null;

  const items = Array.isArray(activeOutfit?.items) ? activeOutfit.items : [];
  const itemCount = activeOutfit?.itemCount ?? items.length;
  const metaParts = [
    formatEnumLabel(activeOutfit?.occasion),
    formatEnumLabel(activeOutfit?.season),
  ].filter(Boolean);
  const silhouetteLabel = formatEnumLabel(activeOutfit?.gender) || 'UNISEX';
  const archivedLabel =
    activeOutfit?.createdLabel || formatArchivedDate(activeOutfit?.createdAt) || 'ARCHIVED LOOK';

  return (
    <div
      id="detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      data-testid="outfit-detail-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface/65 p-gutter-md lg:p-gutter-lg overflow-y-auto"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className="bg-secondary-bg border border-primary-text w-full max-w-4xl rounded-none grid grid-cols-1 lg:grid-cols-12 overflow-hidden my-auto">
        {isError ? (
          <div className="lg:col-span-12 p-gutter-xl flex flex-col items-start gap-gutter-md">
            <h2 id="detail-title" className="font-headline text-headline-md uppercase text-primary-text">
              UNABLE TO LOAD OUTFIT
            </h2>
            <p className="font-body text-body-md text-secondary-text">
              {detailQuery.error?.message || 'This outfit could not be retrieved.'}
            </p>
            <div className="flex items-center gap-gutter-sm">
              <Button type="button" variant="secondary" onClick={() => detailQuery.refetch()}>
                RETRY
              </Button>
              <Button type="button" variant="primary" onClick={onClose}>
                CLOSE
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Left: Large Outfit Composition */}
            <div className="lg:col-span-6 bg-primary-bg p-gutter-lg flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border-subtle">
              <div className="flex items-center justify-between pb-gutter-md">
                <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
                  {lookLabel}
                </span>
                <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
                  {silhouetteLabel}
                </span>
              </div>

              {detailQuery.isLoading && !activeOutfit ? (
                <Skeleton className="aspect-[3/4] w-full" />
              ) : (
                <OutfitCollagePreview
                  items={items}
                  aspectClass="aspect-[3/4]"
                  bgClass="bg-surface-card"
                />
              )}

              <div className="pt-gutter-md flex items-center justify-between">
                <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text tabular-nums">
                  {itemCount} {itemCount === 1 ? 'PIECE' : 'PIECES'}
                </span>
                <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
                  {archivedLabel}
                </span>
              </div>
            </div>

            {/* Right: Outfit Metadata, Individual Items & Notes */}
            <div className="lg:col-span-6 p-gutter-xl flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
                    {metaParts.join(' · ') || 'PERSONAL LOOK'}
                  </span>
                  <button
                    id="close-detail-btn"
                    type="button"
                    aria-label="Close outfit preview"
                    onClick={onClose}
                    className="w-8 h-8 flex items-center justify-center text-primary-text hover:opacity-60 transition-opacity duration-state-change"
                  >
                    <Icon name="close" size="lg" />
                  </button>
                </div>

                <h2
                  id="detail-title"
                  className="font-headline text-headline-lg uppercase text-primary-text"
                >
                  {activeOutfit?.name}
                </h2>

                {/* Personal Styling Notes */}
                <div className="border-y border-border-subtle py-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
                    STYLING NOTES
                  </span>
                  <p className="font-body text-body-md text-primary-text text-pretty">
                    {activeOutfit?.notes || 'No styling notes recorded for this look.'}
                  </p>
                </div>

                {/* Individual Clothing Items */}
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
                    INCLUDED PIECES ({items.length})
                  </span>
                  {items.length > 0 ? (
                    <ul className="flex flex-col divide-y divide-border-subtle border-y border-border-subtle max-h-60 overflow-y-auto">
                      {items.map((item, idx) => (
                        <li
                          key={`${item.clothingItemId || item.name}-${idx}`}
                          className="py-gutter-sm flex items-center gap-gutter-md"
                        >
                          <PieceThumbnail item={item} />
                          <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                            <span className="font-label text-label-sm uppercase tracking-widest text-primary-text truncate">
                              {item.name}
                            </span>
                            <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text truncate">
                              {[formatEnumLabel(item.category), item.color]
                                .filter(Boolean)
                                .join(' · ')
                                .toUpperCase()}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="font-body text-body-md text-secondary-text border-y border-border-subtle py-gutter-sm">
                      No garments remain in this outfit. Open it in Studio to add pieces.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm">
                <Link
                  to={previewOnly ? '/studio' : `/studio/${activeOutfit.id}/edit`}
                  onClick={() => onClose?.()}
                  className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-dark-surface text-white py-gutter-md px-gutter-lg font-label text-label-sm uppercase tracking-widest rounded-none hover:opacity-85 transition-opacity duration-state-change"
                >
                  <Icon name="tune" size="md" />
                  <span>EDIT IN OUTFIT STUDIO</span>
                </Link>
                <button
                  id="detail-delete-btn"
                  type="button"
                  onClick={() => onDelete?.(activeOutfit)}
                  className="px-gutter-lg py-gutter-md border border-primary-text font-label text-label-sm uppercase tracking-widest text-primary-text rounded-none hover:bg-dark-surface hover:text-white transition-colors duration-state-change"
                >
                  DELETE
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
