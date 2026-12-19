import { useRef } from 'react';
import { Icon } from '../../components/ui/Icon.jsx';
import { CanvasToolbar } from './CanvasToolbar.jsx';
import { OutfitCanvasItem } from './OutfitCanvasItem.jsx';

export function OutfitCanvas({
  items = [],
  selectedId = null,
  disabled = false,
  onSelect,
  onDeselect,
  onUpdateGeometry,
  onMoveLayer,
  onRemove,
}) {
  const canvasRef = useRef(null);
  const selectedItem = items.find((i) => i.clothingItemId === selectedId) || null;
  const count = items.length;

  function handleResizeDelta(clothingItemId, deltaPct) {
    const target = items.find((i) => i.clothingItemId === clothingItemId);
    if (!target) return;
    onUpdateGeometry?.(clothingItemId, {
      widthPct: (Number(target.widthPct) || 32) + deltaPct,
    });
  }

  return (
    <section
      aria-label="Styling canvas"
      className="lg:col-span-6 bg-primary-bg relative flex flex-col overflow-hidden"
    >
      {/* Canvas Top Utility Strip */}
      <div className="relative z-20 flex items-center justify-between px-gutter-lg py-gutter-md border-b border-border-subtle bg-primary-bg">
        <div className="flex items-center gap-gutter-xs text-secondary-text">
          <Icon name="open_with" size="sm" />
          <span className="font-mono text-mono-sm uppercase tracking-widest">
            DRAG PIECES TO ARRANGE
          </span>
        </div>
        <span
          id="canvas-piece-badge"
          data-testid="canvas-piece-badge"
          className="font-mono text-mono-sm uppercase tracking-widest text-primary-text tabular-nums"
        >
          {count} {count === 1 ? 'PIECE' : 'PIECES'} ON CANVAS
        </span>
      </div>

      {/* Selected Item Layer & Size Toolbar */}
      <CanvasToolbar
        selectedItem={selectedItem}
        onMoveLayer={onMoveLayer}
        onResizeDelta={handleResizeDelta}
        onRemove={onRemove}
      />

      {/* Interactive 3:4 Composition Surface (matches OutfitCollagePreview aspect ratio) */}
      <div
        ref={canvasRef}
        id="styling-canvas"
        data-testid="styling-canvas"
        onPointerDown={(event) => {
          if (event.target === event.currentTarget || event.target.dataset.canvasBg === 'true') {
            onDeselect?.();
          }
        }}
        className="relative w-full aspect-[3/4] min-h-[520px] select-none overflow-hidden"
      >
        {/* Subtle Editorial Grid Crosshairs */}
        <div
          aria-hidden="true"
          data-canvas-bg="true"
          className="absolute inset-6 border border-border-subtle pointer-events-none"
        />

        {count === 0 ? (
          <div
            id="canvas-empty"
            data-canvas-bg="true"
            className="absolute inset-0 flex flex-col items-center justify-center text-center gap-gutter-sm p-gutter-xl"
          >
            <Icon name="styler" size="xl" className="text-secondary-text" />
            <p className="font-title text-title-md uppercase text-primary-text">
              CANVAS EMPTY
            </p>
            <p className="font-body text-body-md text-secondary-text max-w-xs">
              Select pieces from your wardrobe on the left to compose an outfit.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <OutfitCanvasItem
              key={item.clothingItemId}
              item={item}
              canvasRef={canvasRef}
              isSelected={selectedId === item.clothingItemId}
              disabled={disabled}
              onSelect={onSelect}
              onDeselect={onDeselect}
              onUpdateGeometry={onUpdateGeometry}
              onMoveLayer={onMoveLayer}
              onRemove={onRemove}
            />
          ))
        )}
      </div>
    </section>
  );
}
