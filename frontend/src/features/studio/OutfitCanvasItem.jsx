import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/ui/Icon.jsx';
import { cn } from '../../utils/cn.js';
import { getCollageItemStyle, pointerDeltaToPct } from './canvasGeometry.js';

export function OutfitCanvasItem({
  item,
  canvasRef,
  isSelected = false,
  disabled = false,
  onSelect,
  onDeselect,
  onUpdateGeometry,
  onMoveLayer,
  onRemove,
}) {
  const [imgError, setImgError] = useState(false);
  const cleanupRef = useRef(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  function startDrag(event) {
    if (disabled) return;
    if (event.target.closest('button') || event.target.dataset.resizeHandle === 'true') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    onSelect?.(item.clothingItemId);

    const canvasEl = canvasRef?.current;
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const origX = Number(item.posX) || 0;
    const origY = Number(item.posY) || 0;

    function onMove(moveEvent) {
      const { dxPct, dyPct } = pointerDeltaToPct(
        moveEvent.clientX - startX,
        moveEvent.clientY - startY,
        rect
      );
      onUpdateGeometry?.(item.clothingItemId, {
        posX: origX + dxPct,
        posY: origY + dyPct,
      });
    }

    function stop() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      cleanupRef.current = null;
    }

    cleanupRef.current?.();
    cleanupRef.current = stop;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }

  function startResize(event) {
    if (disabled) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect?.(item.clothingItemId);

    const canvasEl = canvasRef?.current;
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const startX = event.clientX;
    const origWidth = Number(item.widthPct) || 32;

    function onMove(moveEvent) {
      const { dxPct } = pointerDeltaToPct(moveEvent.clientX - startX, 0, rect);
      onUpdateGeometry?.(item.clothingItemId, {
        widthPct: origWidth + dxPct,
      });
    }

    function stop() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      cleanupRef.current = null;
    }

    cleanupRef.current?.();
    cleanupRef.current = stop;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }

  function handleKeyDown(event) {
    if (disabled) return;
    const step = event.shiftKey ? 5 : 2;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        onUpdateGeometry?.(item.clothingItemId, { posX: (Number(item.posX) || 0) - step });
        break;
      case 'ArrowRight':
        event.preventDefault();
        onUpdateGeometry?.(item.clothingItemId, { posX: (Number(item.posX) || 0) + step });
        break;
      case 'ArrowUp':
        event.preventDefault();
        onUpdateGeometry?.(item.clothingItemId, { posY: (Number(item.posY) || 0) - step });
        break;
      case 'ArrowDown':
        event.preventDefault();
        onUpdateGeometry?.(item.clothingItemId, { posY: (Number(item.posY) || 0) + step });
        break;
      case '+':
      case '=':
        event.preventDefault();
        onUpdateGeometry?.(item.clothingItemId, {
          widthPct: (Number(item.widthPct) || 32) + 3,
        });
        break;
      case '-':
      case '_':
        event.preventDefault();
        onUpdateGeometry?.(item.clothingItemId, {
          widthPct: (Number(item.widthPct) || 32) - 3,
        });
        break;
      case ']':
        event.preventDefault();
        onMoveLayer?.(item.clothingItemId, 'forward');
        break;
      case '[':
        event.preventDefault();
        onMoveLayer?.(item.clothingItemId, 'backward');
        break;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        onRemove?.(item.clothingItemId);
        break;
      case 'Escape':
        event.preventDefault();
        onDeselect?.();
        break;
      default:
        break;
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid={`canvas-item-${item.clothingItemId}`}
      aria-label={`${item.name} on canvas. Use arrow keys to move, plus or minus to resize, brackets to reorder, delete to remove.`}
      aria-pressed={isSelected}
      style={{
        ...getCollageItemStyle(item),
        touchAction: 'none',
      }}
      onPointerDown={startDrag}
      onFocus={() => onSelect?.(item.clothingItemId)}
      onKeyDown={handleKeyDown}
      className={cn(
        'canvas-garment absolute aspect-[3/4] bg-surface-card cursor-grab active:cursor-grabbing group focus:outline-none select-none',
        isSelected
          ? 'border-2 border-primary-text'
          : 'border border-border-subtle hover:border-primary-text'
      )}
    >
      {item.imageUrl && !imgError ? (
        <img
          src={item.imageUrl}
          alt={item.name}
          draggable={false}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover pointer-events-none"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-gutter-xs text-secondary-text pointer-events-none">
          <Icon name="checkroom" size="md" className="opacity-50" />
          <span className="font-mono text-mono-sm uppercase text-center truncate max-w-full">
            {item.name}
          </span>
        </div>
      )}

      {/* Quick Top-Right Layer & Remove Buttons */}
      <div
        className={cn(
          'absolute top-1 right-1 flex items-center gap-1 transition-opacity duration-state-change',
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        )}
      >
        <button
          type="button"
          aria-label={`Bring ${item.name} forward`}
          onClick={(event) => {
            event.stopPropagation();
            onMoveLayer?.(item.clothingItemId, 'forward');
          }}
          className="w-6 h-6 bg-secondary-bg border border-primary-text text-primary-text flex items-center justify-center hover:bg-dark-surface hover:text-white"
        >
          <Icon name="flip_to_front" size="sm" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${item.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onRemove?.(item.clothingItemId);
          }}
          className="w-6 h-6 bg-dark-surface text-white flex items-center justify-center hover:opacity-80"
        >
          <Icon name="close" size="sm" />
        </button>
      </div>

      {/* Corner Resize Handle */}
      {isSelected ? (
        <div
          role="presentation"
          data-resize-handle="true"
          data-testid={`resize-handle-${item.clothingItemId}`}
          title="Drag to resize"
          onPointerDown={startResize}
          className="absolute bottom-0 right-0 w-4 h-4 bg-dark-surface border-t border-l border-white cursor-nwse-resize"
        />
      ) : null}
    </div>
  );
}
