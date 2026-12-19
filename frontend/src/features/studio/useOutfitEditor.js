import { useCallback, useMemo, useState } from 'react';
import {
  bringItemForward,
  bringItemToFront,
  clampPosition,
  clampWidthPct,
  clampZIndex,
  getNextCanvasPlacement,
  MAX_OUTFIT_ITEMS,
  rearrangeCanvasItems,
  round2,
  sendItemBackward,
  sendItemToBack,
} from './canvasGeometry.js';
import { validateOutfitForm } from './outfitValidation.js';

export const DEFAULT_OUTFIT_METADATA = {
  name: '',
  occasion: 'everyday',
  season: 'all_season',
  gender: '',
  notes: '',
  isFavourite: false,
};

export function outfitToEditorState(outfit) {
  if (!outfit) {
    return {
      metadata: { ...DEFAULT_OUTFIT_METADATA },
      items: [],
    };
  }

  return {
    metadata: {
      name: outfit.name ?? '',
      occasion: outfit.occasion ?? 'everyday',
      season: outfit.season ?? 'all_season',
      gender: outfit.gender ?? '',
      notes: outfit.notes ?? '',
      isFavourite: Boolean(outfit.isFavourite),
    },
    items: Array.isArray(outfit.items)
      ? outfit.items.map((item, idx) => ({
          clothingItemId: item.clothingItemId,
          name: item.name || 'GARMENT',
          category: item.category || '',
          color: item.color || '',
          imageUrl: item.imageUrl || null,
          posX: round2(Math.max(0, Math.min(100, Number(item.posX ?? 0)))),
          posY: round2(Math.max(0, Math.min(100, Number(item.posY ?? 0)))),
          widthPct:
            Number.isFinite(Number(item.widthPct)) && Number(item.widthPct) > 0
              ? round2(Math.min(100, Number(item.widthPct)))
              : 32,
          zIndex: clampZIndex(item.zIndex ?? idx + 1),
        }))
      : [],
  };
}

function normalizeMetadata(meta) {
  return {
    name: (meta.name || '').trim(),
    occasion: meta.occasion || 'everyday',
    season: meta.season || 'all_season',
    gender: meta.gender || '',
    notes: (meta.notes || '').trim(),
    isFavourite: Boolean(meta.isFavourite),
  };
}

function serializeItemsForApi(items) {
  return items.map((item) => ({
    clothingItemId: item.clothingItemId,
    posX: round2(item.posX),
    posY: round2(item.posY),
    widthPct: clampWidthPct(item.widthPct),
    zIndex: clampZIndex(item.zIndex),
  }));
}

function areItemsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i];
    const right = b[i];
    if (
      left.clothingItemId !== right.clothingItemId ||
      round2(left.posX) !== round2(right.posX) ||
      round2(left.posY) !== round2(right.posY) ||
      clampWidthPct(left.widthPct) !== clampWidthPct(right.widthPct) ||
      clampZIndex(left.zIndex) !== clampZIndex(right.zIndex)
    ) {
      return false;
    }
  }
  return true;
}

export function buildCreateOutfitPayload(metadata, canvasItems) {
  const norm = normalizeMetadata(metadata);
  const payload = {
    name: norm.name,
    occasion: norm.occasion,
    season: norm.season,
    isFavourite: norm.isFavourite,
    items: serializeItemsForApi(canvasItems),
  };
  if (norm.gender) payload.gender = norm.gender;
  if (norm.notes) payload.notes = norm.notes;
  return payload;
}

export function buildUpdateOutfitPayload(metadata, canvasItems, initialSnapshot) {
  const currentMeta = normalizeMetadata(metadata);
  const initialMeta = normalizeMetadata(initialSnapshot.metadata);
  const payload = {};

  if (currentMeta.name !== initialMeta.name) payload.name = currentMeta.name;
  if (currentMeta.occasion !== initialMeta.occasion) payload.occasion = currentMeta.occasion;
  if (currentMeta.season !== initialMeta.season) payload.season = currentMeta.season;
  if (currentMeta.isFavourite !== initialMeta.isFavourite) {
    payload.isFavourite = currentMeta.isFavourite;
  }
  if (currentMeta.gender !== initialMeta.gender) {
    payload.gender = currentMeta.gender === '' ? null : currentMeta.gender;
  }
  if (currentMeta.notes !== initialMeta.notes) {
    payload.notes = currentMeta.notes === '' ? null : currentMeta.notes;
  }

  if (!areItemsEqual(canvasItems, initialSnapshot.items)) {
    payload.items = serializeItemsForApi(canvasItems);
  }

  return Object.keys(payload).length > 0 ? payload : null;
}

/**
 * Predictable local editor state for Outfit Studio (Create, Edit, and Preview).
 */
export function useOutfitEditor({
  initialMetadata = DEFAULT_OUTFIT_METADATA,
  initialItems = [],
} = {}) {
  const [snapshot, setSnapshot] = useState(() => ({
    metadata: { ...initialMetadata },
    items: initialItems.map((i) => ({ ...i })),
  }));
  const [metadata, setMetadata] = useState(() => ({ ...initialMetadata }));
  const [canvasItems, setCanvasItems] = useState(() => initialItems.map((i) => ({ ...i })));
  const [selectedId, setSelectedId] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const hydrate = useCallback((nextMetadata, nextItems) => {
    const cleanMeta = { ...nextMetadata };
    const cleanItems = nextItems.map((i) => ({ ...i }));
    setSnapshot({ metadata: cleanMeta, items: cleanItems });
    setMetadata(cleanMeta);
    setCanvasItems(cleanItems);
    setSelectedId(null);
    setErrors({});
    setSubmitError('');
  }, []);

  const markSaved = useCallback((savedMetadata, savedItems) => {
    setSnapshot({
      metadata: { ...savedMetadata },
      items: savedItems.map((i) => ({ ...i })),
    });
  }, []);

  const updateMetadataField = useCallback((field, value) => {
    setMetadata((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmitError('');
  }, []);

  const addGarment = useCallback(
    (garment) => {
      if (!garment?.id) return { added: false, reason: 'invalid' };
      if (canvasItems.some((i) => i.clothingItemId === garment.id)) {
        return { added: false, reason: 'duplicate' };
      }
      if (canvasItems.length >= MAX_OUTFIT_ITEMS) {
        setErrors((prev) => ({
          ...prev,
          items: `Maximum of ${MAX_OUTFIT_ITEMS} garments per outfit reached.`,
        }));
        return { added: false, reason: 'limit' };
      }

      const placement = getNextCanvasPlacement(canvasItems);
      setCanvasItems((prev) => {
        if (prev.some((i) => i.clothingItemId === garment.id)) return prev;
        if (prev.length >= MAX_OUTFIT_ITEMS) return prev;
        return [
          ...prev,
          {
            clothingItemId: garment.id,
            name: garment.name,
            category: garment.category,
            color: garment.color,
            imageUrl: garment.imageUrl || null,
            ...placement,
          },
        ];
      });

      setSelectedId(garment.id);
      setErrors((prev) => {
        if (!prev.items) return prev;
        const next = { ...prev };
        delete next.items;
        return next;
      });
      setSubmitError('');
      return { added: true };
    },
    [canvasItems]
  );

  const removeGarment = useCallback((clothingItemId) => {
    setCanvasItems((prev) => prev.filter((i) => i.clothingItemId !== clothingItemId));
    setSelectedId((prev) => (prev === clothingItemId ? null : prev));
    setSubmitError('');
  }, []);

  const toggleGarment = useCallback(
    (garment) => {
      if (!garment?.id) return { added: false };
      const exists = canvasItems.some((i) => i.clothingItemId === garment.id);
      if (exists) {
        removeGarment(garment.id);
        return { added: false, removed: true };
      }
      return addGarment(garment);
    },
    [canvasItems, addGarment, removeGarment]
  );

  const updateItemGeometry = useCallback((clothingItemId, patch) => {
    setCanvasItems((prev) =>
      prev.map((item) => {
        if (item.clothingItemId !== clothingItemId) return item;
        const nextWidth =
          patch.widthPct !== undefined ? clampWidthPct(patch.widthPct) : item.widthPct;
        const { posX, posY } = clampPosition(
          patch.posX !== undefined ? patch.posX : item.posX,
          patch.posY !== undefined ? patch.posY : item.posY,
          nextWidth
        );
        return {
          ...item,
          posX,
          posY,
          widthPct: nextWidth,
          zIndex: patch.zIndex !== undefined ? clampZIndex(patch.zIndex) : item.zIndex,
        };
      })
    );
    setSubmitError('');
  }, []);

  const moveLayer = useCallback((clothingItemId, direction) => {
    setCanvasItems((prev) => {
      switch (direction) {
        case 'forward':
          return bringItemForward(prev, clothingItemId);
        case 'backward':
          return sendItemBackward(prev, clothingItemId);
        case 'front':
          return bringItemToFront(prev, clothingItemId);
        case 'back':
          return sendItemToBack(prev, clothingItemId);
        default:
          return prev;
      }
    });
    setSubmitError('');
  }, []);

  const rearrange = useCallback(() => {
    setCanvasItems((prev) => rearrangeCanvasItems(prev));
    setSubmitError('');
  }, []);

  const clearCanvas = useCallback(() => {
    setCanvasItems([]);
    setSelectedId(null);
    setSubmitError('');
  }, []);

  const resetToInitial = useCallback(() => {
    setMetadata({ ...snapshot.metadata });
    setCanvasItems(snapshot.items.map((i) => ({ ...i })));
    setSelectedId(null);
    setErrors({});
    setSubmitError('');
  }, [snapshot]);

  const validateAll = useCallback(() => {
    const nextErrors = validateOutfitForm(metadata, canvasItems);
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [metadata, canvasItems]);

  const isDirty = useMemo(() => {
    const currentMeta = normalizeMetadata(metadata);
    const initialMeta = normalizeMetadata(snapshot.metadata);
    if (
      currentMeta.name !== initialMeta.name ||
      currentMeta.occasion !== initialMeta.occasion ||
      currentMeta.season !== initialMeta.season ||
      currentMeta.gender !== initialMeta.gender ||
      currentMeta.notes !== initialMeta.notes ||
      currentMeta.isFavourite !== initialMeta.isFavourite
    ) {
      return true;
    }
    return !areItemsEqual(canvasItems, snapshot.items);
  }, [metadata, canvasItems, snapshot]);

  return {
    metadata,
    canvasItems,
    selectedId,
    setSelectedId,
    errors,
    setErrors,
    submitError,
    setSubmitError,
    snapshot,
    isDirty,
    hydrate,
    markSaved,
    updateMetadataField,
    addGarment,
    removeGarment,
    toggleGarment,
    updateItemGeometry,
    moveLayer,
    rearrange,
    clearCanvas,
    resetToInitial,
    validateAll,
  };
}
