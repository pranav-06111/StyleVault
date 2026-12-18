import { useEffect, useState } from 'react';
import { Icon } from '../../components/ui/Icon.jsx';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';
import { useClothingDetail } from './useClothing.js';

function GarmentDetailBody({ item, onClose, onEdit, onDelete }) {
  const [failedImageUrl, setFailedImageUrl] = useState(null);
  const imgError = Boolean(item.imageUrl && failedImageUrl === item.imageUrl);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const subtitle = [formatEnumLabel(item.category), formatEnumLabel(item.gender)]
    .filter(Boolean)
    .join(' · ');
  const tags = Array.isArray(item.tags) ? item.tags : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface/60 p-gutter-md sm:p-gutter-lg"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-secondary-bg border border-primary-text w-full max-w-2xl rounded-none grid grid-cols-1 md:grid-cols-2 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="bg-primary-bg aspect-[3/4] w-full">
          {item.imageUrl && !imgError ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              onError={() => setFailedImageUrl(item.imageUrl)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-gutter-xs p-gutter-md text-secondary-text">
              <Icon name="checkroom" size="lg" className="opacity-50" />
              <span className="font-mono text-mono-sm uppercase tracking-widest">
                IMAGE UNAVAILABLE
              </span>
            </div>
          )}
        </div>

        <div className="p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <span className="font-mono text-label-sm uppercase tracking-widest text-secondary-text">
                {subtitle}
              </span>
              <button
                type="button"
                aria-label="Close details"
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center text-primary-text hover:opacity-60"
              >
                <Icon name="close" size="md" />
              </button>
            </div>

            <h2
              id="detail-modal-title"
              className="font-headline text-headline-md uppercase text-primary-text"
            >
              {item.name}
            </h2>

            <dl className="grid grid-cols-2 gap-y-gutter-sm gap-x-gutter-md border-y border-border-subtle py-gutter-md">
              <dt className="font-label text-label-sm uppercase text-secondary-text">COLOUR</dt>
              <dd className="font-label text-label-sm uppercase text-primary-text">
                {formatEnumLabel(item.color) || '—'}
              </dd>

              <dt className="font-label text-label-sm uppercase text-secondary-text">FIT</dt>
              <dd className="font-label text-label-sm uppercase text-primary-text">
                {formatEnumLabel(item.fit) || '—'}
              </dd>

              <dt className="font-label text-label-sm uppercase text-secondary-text">SEASON</dt>
              <dd className="font-label text-label-sm uppercase text-primary-text">
                {formatEnumLabel(item.season) || '—'}
              </dd>

              {item.brand ? (
                <>
                  <dt className="font-label text-label-sm uppercase text-secondary-text">BRAND</dt>
                  <dd className="font-label text-label-sm uppercase text-primary-text">
                    {item.brand}
                  </dd>
                </>
              ) : null}
            </dl>

            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-gutter-xs">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-border-subtle bg-primary-bg px-gutter-sm py-gutter-xs font-mono text-mono-sm uppercase tracking-widest text-primary-text"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            {item.notes ? (
              <p className="font-body text-body-md text-secondary-text">{item.notes}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm">
            <button
              type="button"
              onClick={() => onEdit?.(item)}
              className="flex-1 bg-dark-surface text-white py-gutter-md font-label text-label-sm uppercase tracking-widest rounded-none hover:opacity-85 transition-opacity duration-state-change"
            >
              EDIT PIECE
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(item)}
              className="px-gutter-lg py-gutter-md border border-primary-text font-label text-label-sm uppercase tracking-widest text-primary-text rounded-none hover:bg-dark-surface hover:text-white transition-colors duration-state-change"
            >
              REMOVE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveGarmentDetailModal({ item, onClose, onEdit, onDelete }) {
  const { data } = useClothingDetail(item?.id, item);
  const resolvedItem = data || item;
  if (!resolvedItem) return null;

  return (
    <GarmentDetailBody
      item={resolvedItem}
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}

export function GarmentDetailModal({
  item,
  previewOnly = false,
  onClose,
  onEdit,
  onDelete,
}) {
  if (!item) return null;

  if (previewOnly) {
    return (
      <GarmentDetailBody
        item={item}
        onClose={onClose}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  return (
    <LiveGarmentDetailModal
      item={item}
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}
