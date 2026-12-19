export const MAX_OUTFIT_ITEMS = 12;
export const MIN_WIDTH_PCT = 12;
export const MAX_WIDTH_PCT = 85;
export const DEFAULT_WIDTH_PCT = 32;
export const MIN_POS_PCT = 0;
export const MAX_POS_X_PCT = 92;
export const MAX_POS_Y_PCT = 90;
export const MIN_Z_INDEX = 0;
export const MAX_Z_INDEX = 1000;

export function round2(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function clampWidthPct(widthPct) {
  const num = Number(widthPct);
  if (!Number.isFinite(num)) return DEFAULT_WIDTH_PCT;
  return round2(Math.max(MIN_WIDTH_PCT, Math.min(MAX_WIDTH_PCT, num)));
}

export function clampPosition(posX, posY, widthPct = DEFAULT_WIDTH_PCT) {
  const safeWidth = clampWidthPct(widthPct);
  const maxX = Math.max(MIN_POS_PCT, Math.min(MAX_POS_X_PCT, 100 - safeWidth * 0.4));
  const rawX = Number(posX);
  const rawY = Number(posY);

  return {
    posX: round2(Math.max(MIN_POS_PCT, Math.min(maxX, Number.isFinite(rawX) ? rawX : 0))),
    posY: round2(Math.max(MIN_POS_PCT, Math.min(MAX_POS_Y_PCT, Number.isFinite(rawY) ? rawY : 0))),
  };
}

export function clampZIndex(zIndex) {
  const num = Math.round(Number(zIndex));
  if (!Number.isFinite(num)) return 1;
  return Math.max(MIN_Z_INDEX, Math.min(MAX_Z_INDEX, num));
}

/**
 * Converts pointer delta in pixels into percentage delta relative to the canvas rect.
 */
export function pointerDeltaToPct(dxPx, dyPx, canvasRect) {
  if (!canvasRect || !canvasRect.width || !canvasRect.height) {
    return { dxPct: 0, dyPct: 0 };
  }
  return {
    dxPct: (dxPx / canvasRect.width) * 100,
    dyPct: (dyPx / canvasRect.height) * 100,
  };
}

/**
 * Converts an element rect and canvas rect into normalized percentage geometry.
 */
export function elementToNormalizedPct(elementRect, canvasRect) {
  if (!elementRect || !canvasRect || !canvasRect.width || !canvasRect.height) {
    return { posX: 0, posY: 0, widthPct: DEFAULT_WIDTH_PCT };
  }
  const rawWidthPct = (elementRect.width / canvasRect.width) * 100;
  const widthPct = clampWidthPct(rawWidthPct);
  const rawX = ((elementRect.left - canvasRect.left) / canvasRect.width) * 100;
  const rawY = ((elementRect.top - canvasRect.top) / canvasRect.height) * 100;
  const { posX, posY } = clampPosition(rawX, rawY, widthPct);
  return { posX, posY, widthPct };
}

/**
 * Shared CSS geometry helper used by both OutfitCanvasItem and OutfitCollagePreview
 * so saved compositions render identically in the Studio, Dashboard, and Lookbook.
 */
export function getCollageItemStyle(item) {
  const leftPct = Number.isFinite(Number(item?.posX))
    ? Math.max(0, Math.min(95, Number(item.posX)))
    : 0;
  const topPct = Number.isFinite(Number(item?.posY))
    ? Math.max(0, Math.min(95, Number(item.posY)))
    : 0;
  const widthPct = Number.isFinite(Number(item?.widthPct))
    ? Math.max(10, Math.min(100, Number(item.widthPct)))
    : 35;
  const zIndex = Number.isFinite(Number(item?.zIndex)) ? clampZIndex(item.zIndex) : 1;

  return {
    left: `${leftPct}%`,
    top: `${topPct}%`,
    width: `${widthPct}%`,
    zIndex,
  };
}

/**
 * Reassigns deterministic sequential zIndex values (1..N) while preserving relative order.
 */
export function normalizeZIndices(items) {
  const sorted = [...items].sort((a, b) => (Number(a.zIndex) || 0) - (Number(b.zIndex) || 0));
  const rankMap = new Map();
  sorted.forEach((item, index) => {
    rankMap.set(item.clothingItemId, Math.min(MAX_Z_INDEX, index + 1));
  });
  return items.map((item) => ({
    ...item,
    zIndex: rankMap.get(item.clothingItemId) ?? 1,
  }));
}

export function bringItemForward(items, clothingItemId) {
  const sorted = normalizeZIndices(items).sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((i) => i.clothingItemId === clothingItemId);
  if (idx === -1 || idx === sorted.length - 1) return items;

  const swapped = [...sorted];
  const current = { ...swapped[idx], zIndex: swapped[idx + 1].zIndex };
  const next = { ...swapped[idx + 1], zIndex: swapped[idx].zIndex };
  swapped[idx] = next;
  swapped[idx + 1] = current;

  const zMap = new Map(swapped.map((i) => [i.clothingItemId, i.zIndex]));
  return items.map((i) => ({ ...i, zIndex: zMap.get(i.clothingItemId) ?? i.zIndex }));
}

export function sendItemBackward(items, clothingItemId) {
  const sorted = normalizeZIndices(items).sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((i) => i.clothingItemId === clothingItemId);
  if (idx <= 0) return items;

  const swapped = [...sorted];
  const current = { ...swapped[idx], zIndex: swapped[idx - 1].zIndex };
  const prev = { ...swapped[idx - 1], zIndex: swapped[idx].zIndex };
  swapped[idx] = prev;
  swapped[idx - 1] = current;

  const zMap = new Map(swapped.map((i) => [i.clothingItemId, i.zIndex]));
  return items.map((i) => ({ ...i, zIndex: zMap.get(i.clothingItemId) ?? i.zIndex }));
}

export function bringItemToFront(items, clothingItemId) {
  const normalized = normalizeZIndices(items);
  const maxZ = normalized.reduce((max, i) => Math.max(max, i.zIndex), 0);
  return normalizeZIndices(
    normalized.map((i) =>
      i.clothingItemId === clothingItemId ? { ...i, zIndex: Math.min(MAX_Z_INDEX, maxZ + 1) } : i
    )
  );
}

export function sendItemToBack(items, clothingItemId) {
  const normalized = normalizeZIndices(items);
  return normalizeZIndices(
    normalized.map((i) =>
      i.clothingItemId === clothingItemId ? { ...i, zIndex: 0 } : i
    )
  );
}

const REARRANGE_SLOTS = [
  { posX: 6, posY: 8, widthPct: 38 },
  { posX: 52, posY: 6, widthPct: 34 },
  { posX: 32, posY: 34, widthPct: 36 },
  { posX: 64, posY: 44, widthPct: 28 },
  { posX: 10, posY: 62, widthPct: 30 },
  { posX: 44, posY: 64, widthPct: 28 },
];

/**
 * Computes a clean staggered collage position for newly added garments.
 */
export function getNextCanvasPlacement(existingItems) {
  const index = existingItems.length;
  const maxZ = existingItems.reduce((max, i) => Math.max(max, Number(i.zIndex) || 0), 0);
  const slot = REARRANGE_SLOTS[index % REARRANGE_SLOTS.length];
  const offset = Math.floor(index / REARRANGE_SLOTS.length) * 5;
  const widthPct = clampWidthPct(slot.widthPct);
  const { posX, posY } = clampPosition(slot.posX + offset, slot.posY + offset, widthPct);
  return {
    posX,
    posY,
    widthPct,
    zIndex: Math.min(MAX_Z_INDEX, maxZ + 1),
  };
}

/**
 * Auto-arranges all current canvas items into balanced Stitch-inspired slots.
 */
export function rearrangeCanvasItems(items) {
  return items.map((item, idx) => {
    const slot = REARRANGE_SLOTS[idx % REARRANGE_SLOTS.length];
    const offset = Math.floor(idx / REARRANGE_SLOTS.length) * 4;
    const widthPct = clampWidthPct(slot.widthPct);
    const { posX, posY } = clampPosition(slot.posX + offset, slot.posY + offset, widthPct);
    return {
      ...item,
      posX,
      posY,
      widthPct,
    };
  });
}
