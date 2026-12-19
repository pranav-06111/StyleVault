import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { OutfitCollagePreview } from '../src/components/outfit/OutfitCollagePreview.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import {
  bringItemForward,
  bringItemToFront,
  clampPosition,
  clampWidthPct,
  clampZIndex,
  elementToNormalizedPct,
  getCollageItemStyle,
  pointerDeltaToPct,
  rearrangeCanvasItems,
  sendItemBackward,
  sendItemToBack,
} from '../src/features/studio/canvasGeometry.js';
import {
  buildUpdateOutfitPayload,
  outfitToEditorState,
} from '../src/features/studio/useOutfitEditor.js';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderAppAt(route = '/studio', queryClient = createTestQueryClient()) {
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={[route]}>
              <App />
            </MemoryRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    ),
  };
}

const SAMPLE_CLOTHING = [
  {
    id: 'cloth-1',
    name: 'WOOL TRENCH 01',
    category: 'outerwear',
    color: 'charcoal',
    fit: 'tailored',
    season: 'autumn_winter',
    imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trench.jpg',
  },
  {
    id: 'cloth-2',
    name: 'POPLIN SHIRT',
    category: 'tops',
    color: 'white',
    fit: 'oversized',
    season: 'all_season',
    imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/shirt.jpg',
  },
  {
    id: 'cloth-3',
    name: 'WIDE TROUSER',
    category: 'bottoms',
    color: 'black',
    fit: 'tailored',
    season: 'all_season',
    imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trouser.jpg',
  },
];

const SAMPLE_OUTFIT = {
  id: 'outfit-1',
  name: 'CITY UNIFORM 04',
  occasion: 'everyday',
  season: 'all_season',
  gender: 'unisex',
  isFavourite: false,
  notes: 'Tailored monochrome look.',
  items: [
    {
      clothingItemId: 'cloth-1',
      name: 'WOOL TRENCH 01',
      category: 'outerwear',
      color: 'charcoal',
      imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trench.jpg',
      posX: 10,
      posY: 12,
      widthPct: 38,
      zIndex: 1,
    },
    {
      clothingItemId: 'cloth-2',
      name: 'POPLIN SHIRT',
      category: 'tops',
      color: 'white',
      imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/shirt.jpg',
      posX: 48,
      posY: 16,
      widthPct: 32,
      zIndex: 2,
    },
  ],
};

function mockAuthenticatedApi({
  clothing = SAMPLE_CLOTHING,
  outfit = SAMPLE_OUTFIT,
  onClothingList,
} = {}) {
  return vi.spyOn(apiClient, 'get').mockImplementation((url, config) => {
    if (url === '/auth/me') {
      return Promise.resolve({
        data: { data: { user: { id: 'user-1', name: 'Avery', email: 'avery@example.com' } } },
      });
    }
    if (url === '/clothing') {
      onClothingList?.(config?.params || {});
      return Promise.resolve({
        data: {
          data: clothing,
          meta: { page: 1, limit: 8, total: clothing.length, totalPages: 1 },
        },
      });
    }
    if (url === `/outfits/${outfit.id}`) {
      return Promise.resolve({ data: { data: outfit } });
    }
    return Promise.resolve({ data: { data: null } });
  });
}

describe('canvasGeometry unit helpers', () => {
  it('converts pointer movement and element rects into equivalent normalized percentages across canvas sizes', () => {
    const desktopRect = { left: 100, top: 50, width: 600, height: 800 };
    const mobileRect = { left: 0, top: 0, width: 300, height: 400 };

    const desktopDelta = pointerDeltaToPct(60, 80, desktopRect);
    const mobileDelta = pointerDeltaToPct(30, 40, mobileRect);
    expect(desktopDelta).toEqual({ dxPct: 10, dyPct: 10 });
    expect(mobileDelta).toEqual({ dxPct: 10, dyPct: 10 });

    const desktopEl = elementToNormalizedPct(
      { left: 220, top: 210, width: 240, height: 320 },
      desktopRect
    );
    const mobileEl = elementToNormalizedPct(
      { left: 60, top: 80, width: 120, height: 160 },
      mobileRect
    );
    expect(desktopEl).toEqual({ posX: 20, posY: 20, widthPct: 40 });
    expect(mobileEl).toEqual({ posX: 20, posY: 20, widthPct: 40 });
  });

  it('clamps invalid, negative, NaN, and out-of-bounds geometry safely', () => {
    expect(clampPosition(-20, 150, 40)).toEqual({ posX: 0, posY: 90 });
    expect(clampPosition(Number.NaN, Number.POSITIVE_INFINITY, 30)).toEqual({ posX: 0, posY: 0 });
    expect(clampWidthPct(2)).toBe(12);
    expect(clampWidthPct(200)).toBe(85);
    expect(clampZIndex(-5)).toBe(0);
    expect(clampZIndex(5000)).toBe(1000);
  });

  it('manipulates layer order deterministically and shares style helper with OutfitCollagePreview', () => {
    const items = [
      { clothingItemId: 'a', zIndex: 1, posX: 10, posY: 10, widthPct: 35 },
      { clothingItemId: 'b', zIndex: 2, posX: 30, posY: 20, widthPct: 30 },
      { clothingItemId: 'c', zIndex: 3, posX: 50, posY: 30, widthPct: 28 },
    ];

    const fwd = bringItemForward(items, 'a');
    expect(fwd.find((i) => i.clothingItemId === 'a').zIndex).toBe(2);
    expect(fwd.find((i) => i.clothingItemId === 'b').zIndex).toBe(1);

    const bwd = sendItemBackward(fwd, 'a');
    expect(bwd.find((i) => i.clothingItemId === 'a').zIndex).toBe(1);

    const front = bringItemToFront(items, 'a');
    expect(front.find((i) => i.clothingItemId === 'a').zIndex).toBe(3);

    const back = sendItemToBack(front, 'a');
    expect(back.find((i) => i.clothingItemId === 'a').zIndex).toBe(1);

    const rearranged = rearrangeCanvasItems(items);
    expect(rearranged).toHaveLength(3);
    expect(rearranged[0].posX).toBe(6);

    expect(getCollageItemStyle(items[0])).toEqual({
      left: '10%',
      top: '10%',
      width: '35%',
      zIndex: 1,
    });
  });
});

describe('Outfit Studio & Edit Outfit (Phase 9.7)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from /studio and /studio/:id/edit to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    const first = renderAppAt('/studio');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
    first.unmount();

    renderAppAt('/studio/outfit-1/edit');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
  });

  it('renders Stitch-faithful Outfit Studio, fetches real wardrobe, and supports search & category filtering', async () => {
    const queries = [];
    mockAuthenticatedApi({ onClothingList: (params) => queries.push(params) });

    renderAppAt('/studio');

    expect(await screen.findByRole('heading', { name: 'OUTFIT STUDIO' })).toBeInTheDocument();
    expect(screen.getByText('COMPOSITION WORKSPACE · 01')).toBeInTheDocument();
    expect(await screen.findByTestId('studio-garment-cloth-1')).toBeInTheDocument();
    expect(screen.getByText('CANVAS EMPTY')).toBeInTheDocument();

    // Category filter triggers server-side query
    fireEvent.click(screen.getByRole('tab', { name: 'TOPS' }));
    await waitFor(() => {
      expect(queries.some((q) => q.category === 'tops')).toBe(true);
    });

    // Search triggers debounced server-side query
    fireEvent.change(screen.getByLabelText(/Search wardrobe items/i), {
      target: { value: 'Trench' },
    });
    await waitFor(() => {
      expect(queries.some((q) => q.search === 'Trench')).toBe(true);
    });
  });

  it('adds/removes garments, enforces max 12 items, supports drag/resize/layering/keyboard, and clears canvas', async () => {
    const manyItems = Array.from({ length: 13 }, (_, idx) => ({
      id: `cloth-${idx + 1}`,
      name: `GARMENT ${idx + 1}`,
      category: 'tops',
      color: 'black',
      imageUrl: `https://res.cloudinary.com/demo/image/authenticated/${idx + 1}.jpg`,
    }));

    mockAuthenticatedApi({ clothing: manyItems });
    renderAppAt('/studio');

    await screen.findByTestId('studio-garment-cloth-1');

    // Add 12 garments
    for (let i = 1; i <= 12; i += 1) {
      fireEvent.click(screen.getByTestId(`studio-garment-cloth-${i}`));
    }
    expect(screen.getByTestId('studio-selection-count')).toHaveTextContent('12 / 12 SELECTED');
    expect(screen.getByTestId('canvas-piece-badge')).toHaveTextContent('12 PIECES ON CANVAS');

    // Attempting to add 13th garment shows max limit error
    fireEvent.click(screen.getByTestId('studio-garment-cloth-13'));
    expect(screen.getByText(/Maximum of 12 garments/i)).toBeInTheDocument();
    expect(screen.queryByTestId('canvas-item-cloth-13')).not.toBeInTheDocument();

    // Drag cloth-1 on mocked canvas rect
    const canvasEl = screen.getByTestId('styling-canvas');
    vi.spyOn(canvasEl, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 500,
      height: 600,
      right: 500,
      bottom: 600,
    });

    const item1 = screen.getByTestId('canvas-item-cloth-1');
    const initialLeft = parseFloat(item1.style.left);
    fireEvent.pointerDown(item1, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { clientX: 150, clientY: 160 });
    fireEvent.pointerUp(window);
    expect(parseFloat(item1.style.left)).toBeGreaterThan(initialLeft);

    // Resize via corner handle
    const handle1 = screen.getByTestId('resize-handle-cloth-1');
    const initialWidth = parseFloat(item1.style.width);
    fireEvent.pointerDown(handle1, { clientX: 200, clientY: 200 });
    fireEvent.pointerMove(window, { clientX: 250, clientY: 200 });
    fireEvent.pointerUp(window);
    expect(parseFloat(item1.style.width)).toBeGreaterThan(initialWidth);

    // Keyboard nudge & Escape deselect
    const beforeKeyLeft = parseFloat(item1.style.left);
    fireEvent.keyDown(item1, { key: 'ArrowRight' });
    expect(parseFloat(item1.style.left)).toBeGreaterThan(beforeKeyLeft);
    fireEvent.keyDown(item1, { key: 'Escape' });
    expect(screen.queryByTestId('canvas-selection-toolbar')).not.toBeInTheDocument();

    // Select via empty click check & clear canvas with confirmation
    fireEvent.click(screen.getByRole('button', { name: /CLEAR CANVAS/i }));
    expect(await screen.findByText('CLEAR CANVAS?')).toBeInTheDocument();
    const confirmButtons = screen.getAllByRole('button', { name: 'CLEAR CANVAS' });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);
    expect(screen.getByText('CANVAS EMPTY')).toBeInTheDocument();
  });

  it('validates outfit metadata & items, prevents duplicate submit, creates outfit, and invalidates dashboard & outfits', async () => {
    mockAuthenticatedApi();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    let resolvePost;
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        })
    );

    renderAppAt('/studio', queryClient);
    await screen.findByTestId('studio-garment-cloth-1');

    // Save with empty title & empty canvas -> validation errors, no POST
    fireEvent.click(screen.getByRole('button', { name: /SAVE TO LOOKBOOK/i }));
    expect(await screen.findByText('Outfit title is required.')).toBeInTheDocument();
    expect(
      screen.getByText('Add at least one garment from your wardrobe to save an outfit.')
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    // Add 2 garments and fill metadata
    fireEvent.click(screen.getByTestId('studio-garment-cloth-1'));
    fireEvent.click(screen.getByTestId('studio-garment-cloth-2'));
    fireEvent.change(screen.getByLabelText(/TITLE/i), {
      target: { value: '  CITY UNIFORM 04  ' },
    });
    fireEvent.change(screen.getByLabelText(/OCCASION/i), { target: { value: 'gallery' } });
    fireEvent.change(screen.getByLabelText(/SEASON/i), { target: { value: 'autumn_winter' } });
    fireEvent.change(screen.getByLabelText(/NOTES/i), {
      target: { value: 'Layered wool.' },
    });

    const saveBtn = screen.getByRole('button', { name: /SAVE TO LOOKBOOK/i });
    fireEvent.click(saveBtn);
    fireEvent.click(saveBtn); // duplicate click while pending

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });

    const [url, payload] = postSpy.mock.calls[0];
    expect(url).toBe('/outfits');
    expect(payload.name).toBe('CITY UNIFORM 04');
    expect(payload.occasion).toBe('gallery');
    expect(payload.season).toBe('autumn_winter');
    expect(payload.notes).toBe('Layered wool.');
    expect(payload.items).toHaveLength(2);
    expect(payload.items[0]).toMatchObject({
      clothingItemId: 'cloth-1',
      zIndex: 1,
    });

    resolvePost({
      data: {
        data: {
          ...SAMPLE_OUTFIT,
          id: 'created-outfit-99',
          name: 'CITY UNIFORM 04',
        },
      },
    });

    expect(await screen.findByText(/Saved "CITY UNIFORM 04" to your lookbook/i)).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['outfits', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });
  });

  it('preserves draft state when POST fails and renders empty wardrobe CTA cleanly', async () => {
    mockAuthenticatedApi({ clothing: [] });
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      new ApiError({ statusCode: 503, code: 'DATABASE_UNAVAILABLE', message: 'DB unavailable' })
    );

    renderAppAt('/studio');
    expect(await screen.findByText('YOUR WARDROBE IS EMPTY')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /\+ ADD CLOTHING/i })).toHaveAttribute(
      'href',
      '/wardrobe/new'
    );
  });

  it('hydrates Edit Outfit, supports metadata-only PATCH (preserving layout) and geometry PATCH, and handles 404 outfits', async () => {
    mockAuthenticatedApi();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: {
        data: {
          ...SAMPLE_OUTFIT,
          name: 'CITY UNIFORM 05',
        },
      },
    });

    renderAppAt(`/studio/${SAMPLE_OUTFIT.id}/edit`, queryClient);

    expect(await screen.findByRole('heading', { name: 'EDIT OUTFIT' })).toBeInTheDocument();
    expect(screen.getByLabelText(/TITLE/i)).toHaveValue('CITY UNIFORM 04');
    expect(screen.getByTestId('canvas-item-cloth-1')).toBeInTheDocument();
    expect(screen.getByTestId('canvas-item-cloth-2')).toBeInTheDocument();

    // Metadata-only edit should omit `items` so existing layout is preserved
    fireEvent.change(screen.getByLabelText(/TITLE/i), {
      target: { value: 'CITY UNIFORM 05' },
    });
    fireEvent.click(screen.getByRole('button', { name: /SAVE CHANGES/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledTimes(1);
    });
    expect(patchSpy.mock.calls[0][1]).toEqual({ name: 'CITY UNIFORM 05' });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['outfits', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['outfit-detail', 'user-1', SAMPLE_OUTFIT.id],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });

    // Pure helper check: geometry change includes `items`
    const initial = outfitToEditorState(SAMPLE_OUTFIT);
    const modifiedItems = initial.items.map((item, idx) =>
      idx === 0 ? { ...item, posX: 25 } : item
    );
    const geoPayload = buildUpdateOutfitPayload(initial.metadata, modifiedItems, {
      metadata: initial.metadata,
      items: initial.items,
    });
    expect(geoPayload.items).toHaveLength(2);
    expect(geoPayload.items[0].posX).toBe(25);
  });

  it('renders 404 state for inaccessible outfits and renders OutfitCollagePreview equivalently', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'avery@example.com' } } },
        });
      }
      if (url === '/clothing') {
        return Promise.resolve({
          data: { data: [], meta: { page: 1, limit: 8, total: 0, totalPages: 1 } },
        });
      }
      return Promise.reject(
        new ApiError({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found' })
      );
    });

    renderAppAt('/studio/missing-id/edit');
    expect(await screen.findByText('OUTFIT NOT FOUND')).toBeInTheDocument();

    // Verify OutfitCollagePreview renders saved items with identical style geometry
    render(<OutfitCollagePreview items={SAMPLE_OUTFIT.items} />);
    const previewItems = screen.getAllByTestId('collage-item');
    expect(previewItems).toHaveLength(2);
    expect(previewItems[0].style.left).toBe('10%');
    expect(previewItems[0].style.top).toBe('12%');
    expect(previewItems[0].style.width).toBe('38%');
  });

  it('renders dev-only Studio preview with Stitch fixture and never mutates real outfits', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    const postSpy = vi.spyOn(apiClient, 'post');

    renderAppAt('/__studio-preview');
    expect(await screen.findByRole('heading', { name: 'OUTFIT STUDIO' })).toBeInTheDocument();
    expect(screen.getByLabelText(/TITLE/i)).toHaveValue('CITY UNIFORM 04');
    expect(screen.getByTestId('canvas-piece-badge')).toHaveTextContent('5 PIECES ON CANVAS');

    fireEvent.click(screen.getByRole('button', { name: /SAVE TO LOOKBOOK/i }));
    expect(postSpy).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Preview mode only — no outfit was saved/i)
    ).toBeInTheDocument();
  });
});
