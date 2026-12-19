import { Icon } from '../../components/ui/Icon.jsx';

export function CanvasToolbar({
  selectedItem,
  onMoveLayer,
  onResizeDelta,
  onRemove,
}) {
  if (!selectedItem) return null;

  return (
    <div
      data-testid="canvas-selection-toolbar"
      className="relative z-20 flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-lg py-gutter-sm border-b border-border-subtle bg-secondary-bg"
    >
      <div className="flex items-center gap-gutter-xs min-w-0">
        <span className="font-label text-label-sm uppercase tracking-widest text-primary-text truncate max-w-[160px]">
          {selectedItem.name}
        </span>
        <span className="font-mono text-mono-sm uppercase text-secondary-text tabular-nums">
          Z:{selectedItem.zIndex} · {Math.round(selectedItem.widthPct)}%
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-xs">
        <button
          type="button"
          aria-label="Send to back"
          title="Send to back"
          onClick={() => onMoveLayer?.(selectedItem.clothingItemId, 'back')}
          className="px-gutter-xs py-1 border border-border-subtle bg-primary-bg text-primary-text font-mono text-mono-sm uppercase hover:border-primary-text"
        >
          BACK
        </button>
        <button
          type="button"
          aria-label="Send backward"
          title="Send backward"
          onClick={() => onMoveLayer?.(selectedItem.clothingItemId, 'backward')}
          className="px-gutter-xs py-1 border border-border-subtle bg-primary-bg text-primary-text font-mono text-mono-sm uppercase hover:border-primary-text"
        >
          DOWN
        </button>
        <button
          type="button"
          aria-label="Bring forward"
          title="Bring forward"
          onClick={() => onMoveLayer?.(selectedItem.clothingItemId, 'forward')}
          className="px-gutter-xs py-1 border border-border-subtle bg-primary-bg text-primary-text font-mono text-mono-sm uppercase hover:border-primary-text"
        >
          UP
        </button>
        <button
          type="button"
          aria-label="Bring to front"
          title="Bring to front"
          onClick={() => onMoveLayer?.(selectedItem.clothingItemId, 'front')}
          className="px-gutter-xs py-1 border border-border-subtle bg-primary-bg text-primary-text font-mono text-mono-sm uppercase hover:border-primary-text"
        >
          FRONT
        </button>

        <span aria-hidden="true" className="w-px h-4 bg-border-subtle mx-1" />

        <button
          type="button"
          aria-label="Decrease garment size"
          onClick={() => onResizeDelta?.(selectedItem.clothingItemId, -4)}
          className="w-7 h-7 border border-border-subtle bg-primary-bg text-primary-text flex items-center justify-center hover:border-primary-text"
        >
          <Icon name="remove" size="sm" />
        </button>
        <button
          type="button"
          aria-label="Increase garment size"
          onClick={() => onResizeDelta?.(selectedItem.clothingItemId, 4)}
          className="w-7 h-7 border border-border-subtle bg-primary-bg text-primary-text flex items-center justify-center hover:border-primary-text"
        >
          <Icon name="add" size="sm" />
        </button>

        <button
          type="button"
          aria-label={`Remove ${selectedItem.name} from canvas`}
          onClick={() => onRemove?.(selectedItem.clothingItemId)}
          className="w-7 h-7 bg-dark-surface text-white flex items-center justify-center hover:opacity-80"
        >
          <Icon name="close" size="sm" />
        </button>
      </div>
    </div>
  );
}
