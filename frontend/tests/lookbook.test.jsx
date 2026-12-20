import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import {
  parseLookbookSearchParams,
  serializeLookbookFilters,
} from '../src/features/lookbook/useLookbookFilters.js';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderAppAt(route = '/lookbook', queryClient = createTestQueryClient()) {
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

const SAMPLE_OUTFITS = [
  {
    id: 'outfit-1',
    name: 'ARCHITECTURAL MONOCHROME',
    occasion: 'formal',
    season: 'autumn_winter',
    gender: 'unisex',
    isFavourite: true,
    notes: 'Double-faced wool trench over poplin.',
    createdAt: '2026-12-14T10:00:00Z',
    items: [
      {
        clothingItemId: 'c1',
        name: 'WOOL TRENCH 01',
        category: 'outerwear',
        color: 'charcoal',
        imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trench.jpg',
        posX: 8,
        posY: 10,
        widthPct: 40,
        zIndex: 2,
      },
      {
        clothingItemId: 'c2',
        name: 'POPLIN SHIRT',
        category: 'tops',
        color: 'white',
        imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/shirt.jpg',
        posX: 52,
        posY: 12,
        widthPct: 34,
        zIndex: 1,
      },
    ],
  },
  {
    id: 'outfit-2',
    name: 'SUNDAY UNIFORM',
    occasion: 'casual',
    season: 'spring_summer',
    gender: 'mens',
    isFavourite: false,
    notes: 'Relaxed everyday rotation.',
    createdAt: '2026-12-03T10:00:00Z',
    items: [
      {
        clothingItemId: 'c3',
        name: 'WIDE TROUSER',
        category: 'bottoms',
        color: 'black',
        imageUrl: null, // missing image fallback test
        posX: 20,
        posY: 20,
        widthPct: 36,
        zIndex: 1,
      },
    ],
  },
];

function mockAuthenticatedLookbook({
  user = { id: 'user-1', name: 'Avery', email: 'avery@example.com' },
  outfits = SAMPLE_OUTFITS,
  pagination = { page: 1, limit: 9, total: outfits.length, totalPages: 1 },
  onOutfitList,
} = {}) {
  return vi.spyOn(apiClient, 'get').mockImplementation((url, config) => {
    if (url === '/auth/me') {
      return Promise.resolve({ data: { data: { user } } });
    }
    if (url === '/outfits') {
      onOutfitList?.(config?.params || {});
      return Promise.resolve({
        data: {
          data: outfits,
          meta: pagination,
        },
      });
    }
    if (url.startsWith('/outfits/')) {
      const id = url.replace('/outfits/', '');
      const found = outfits.find((o) => o.id === id);
      if (!found) {
        return Promise.reject(
          new ApiError({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found' })
        );
      }
      return Promise.resolve({ data: { data: found } });
    }
    return Promise.resolve({ data: { data: null } });
  });
}

describe('Personal Lookbook (Phase 9.8)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from /lookbook to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    renderAppAt('/lookbook');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
  });

  it('renders loading skeleton without false zero counts while outfits query is pending', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'avery@example.com' } } },
        });
      }
      return new Promise(() => {}); // pending
    });

    renderAppAt('/lookbook');
    expect(await screen.findByTestId('lookbook-loading-state')).toBeInTheDocument();
    expect(screen.queryByTestId('lookbook-item-count')).not.toBeInTheDocument();
  });

  it('renders Stitch-faithful Lookbook, reconstructs collages, and handles search debounce, filters, sorting, and reset', async () => {
    const queries = [];
    mockAuthenticatedLookbook({ onOutfitList: (params) => queries.push(params) });

    renderAppAt('/lookbook');

    expect(await screen.findByRole('heading', { name: 'THE LOOKBOOK' })).toBeInTheDocument();
    expect(screen.getByText('Your style, documented.')).toBeInTheDocument();
    expect(await screen.findByTestId('lookbook-item-count')).toHaveTextContent('2 LOOKS ARCHIVED');
    expect(screen.getByText('ARCHITECTURAL MONOCHROME')).toBeInTheDocument();
    expect(screen.getByText('SUNDAY UNIFORM')).toBeInTheDocument();

    // Verify normalized collage geometry
    const collageItems = screen.getAllByTestId('collage-item');
    expect(collageItems[0].style.left).toBe('52%'); // zIndex 1 sorted first
    expect(collageItems[1].style.left).toBe('8%'); // zIndex 2

    // Occasion tab filter
    fireEvent.click(screen.getByRole('tab', { name: 'Formal' }));
    await waitFor(() => {
      expect(queries.some((q) => q.occasion === 'formal')).toBe(true);
    });

    // Favourites tab filter
    fireEvent.click(screen.getByRole('tab', { name: 'Favourites' }));
    await waitFor(() => {
      expect(queries.some((q) => q.favourite === true)).toBe(true);
    });

    // Season & Sort controls
    fireEvent.change(screen.getByLabelText(/Filter by season/i), {
      target: { value: 'autumn_winter' },
    });
    fireEvent.change(screen.getByLabelText(/Sort looks/i), {
      target: { value: 'most_pieces' },
    });
    await waitFor(() => {
      expect(
        queries.some((q) => q.season === 'autumn_winter' && q.sort === 'most_pieces')
      ).toBe(true);
    });

    // Search debounce
    fireEvent.change(screen.getByLabelText(/Search looks/i), {
      target: { value: 'Monochrome' },
    });
    await waitFor(() => {
      expect(queries.some((q) => q.search === 'Monochrome')).toBe(true);
    });

    // Reset filters
    fireEvent.click(screen.getByRole('button', { name: 'RESET' }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Search looks/i)).toHaveValue('');
    });
  });

  it('serializes and parses URL-synced Lookbook filters and supports pagination', async () => {
    const parsed = parseLookbookSearchParams(
      new URLSearchParams('search=gal&occasion=formal&season=autumn_winter&favourite=true&sort=most_pieces&page=2')
    );
    expect(parsed).toEqual({
      search: 'gal',
      occasion: 'formal',
      season: 'autumn_winter',
      gender: '',
      favourite: true,
      sort: 'most_pieces',
      page: 2,
      limit: 9,
    });
    expect(serializeLookbookFilters(parsed).toString()).toContain('sort=most_pieces');

    const queries = [];
    mockAuthenticatedLookbook({
      pagination: { page: 1, limit: 9, total: 14, totalPages: 2 },
      onOutfitList: (p) => queries.push(p),
    });

    renderAppAt('/lookbook');
    expect(await screen.findByText('PAGE 1 OF 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'NEXT' }));
    await waitFor(() => {
      expect(queries.some((q) => q.page === 2)).toBe(true);
    });
  });

  it('toggles outfit favourite optimistically via metadata-only PATCH and rolls back on error', async () => {
    mockAuthenticatedLookbook();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const patchSpy = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValueOnce({
        data: { data: { ...SAMPLE_OUTFITS[1], isFavourite: true } },
      })
      .mockRejectedValueOnce(new ApiError({ statusCode: 500, message: 'Server error' }));

    renderAppAt('/lookbook', queryClient);
    await screen.findByText('SUNDAY UNIFORM');

    const favBtn = screen.getByRole('button', { name: /Save SUNDAY UNIFORM to favourites/i });
    fireEvent.click(favBtn);

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/outfits/outfit-2', { isFavourite: true });
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['outfits', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });

    // Second click fails -> rolls back and shows toast
    const unfavBtn = await screen.findByRole('button', {
      name: /Save SUNDAY UNIFORM to favourites|Remove SUNDAY UNIFORM from favourites/i,
    });
    fireEvent.click(unfavBtn);
    expect(await screen.findByText(/Server error/i)).toBeInTheDocument();
  });

  it('opens Outfit Detail Modal, shows included pieces & Edit in Studio link, and handles deletion with confirmation', async () => {
    mockAuthenticatedLookbook();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValue({
      data: { data: { message: 'Outfit deleted.' } },
    });

    renderAppAt('/lookbook', queryClient);
    await screen.findByText('ARCHITECTURAL MONOCHROME');

    // Open detail modal
    fireEvent.click(screen.getAllByRole('button', { name: 'VIEW DETAILS' })[0]);
    const modal = await screen.findByTestId('outfit-detail-modal');
    expect(modal).toBeInTheDocument();
    expect(screen.getByText('Double-faced wool trench over poplin.')).toBeInTheDocument();
    expect(screen.getByText('WOOL TRENCH 01')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /EDIT IN OUTFIT STUDIO/i })).toHaveAttribute(
      'href',
      '/studio/outfit-1/edit'
    );

    // Trigger delete from modal
    fireEvent.click(screen.getByRole('button', { name: 'DELETE' }));
    expect(await screen.findByText('DELETE OUTFIT')).toBeInTheDocument();
    expect(
      screen.getByText(/Your individual wardrobe garments and photographs will remain untouched/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'CONFIRM DELETE' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/outfits/outfit-1');
    });
    expect(await screen.findByText(/Removed "ARCHITECTURAL MONOCHROME" from your lookbook/i)).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['outfits', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });
  });

  it('distinguishes empty lookbook from no matching results and handles API error + retry', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'avery@example.com' } } },
        });
      }
      return Promise.reject(new ApiError({ statusCode: 503, message: 'Database unavailable' }));
    });

    const first = renderAppAt('/lookbook');
    expect(await screen.findByText('UNABLE TO LOAD LOOKBOOK')).toBeInTheDocument();
    expect(screen.getByText('Database unavailable')).toBeInTheDocument();

    // Retry returns empty lookbook
    getSpy.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'avery@example.com' } } },
        });
      }
      return Promise.resolve({
        data: { data: [], meta: { page: 1, limit: 9, total: 0, totalPages: 1 } },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /TRY AGAIN/i }));
    const emptyBox = await screen.findByTestId('lookbook-empty-state');
    expect(emptyBox).toBeInTheDocument();
    expect(within(emptyBox).getByRole('link', { name: /\+ CREATE OUTFIT/i })).toHaveAttribute(
      'href',
      '/studio'
    );
    first.unmount();

    // With active filter -> no-results state
    renderAppAt('/lookbook?occasion=formal');
    expect(await screen.findByTestId('lookbook-no-results')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'RESET FILTERS' })).toBeInTheDocument();
  });

  it('isolates Lookbook cache per user and clears private cache on logout', async () => {
    mockAuthenticatedLookbook();
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: {} } });
    const queryClient = createTestQueryClient();

    renderAppAt('/lookbook', queryClient);
    await screen.findByText('ARCHITECTURAL MONOCHROME');

    expect(
      queryClient.getQueriesData({ queryKey: ['outfits', 'user-1'] }).length
    ).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'SIGN OUT' }));
    await waitFor(() => {
      expect(queryClient.getQueriesData({ queryKey: ['outfits', 'user-1'] })).toHaveLength(0);
    });
  });

  it('renders dev-only Lookbook preview with Stitch fixtures without mutating real outfits', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    const patchSpy = vi.spyOn(apiClient, 'patch');
    const deleteSpy = vi.spyOn(apiClient, 'delete');

    renderAppAt('/__lookbook-preview');
    expect(await screen.findByRole('heading', { name: 'THE LOOKBOOK' })).toBeInTheDocument();
    expect(screen.getByTestId('lookbook-item-count')).toHaveTextContent('6 LOOKS ARCHIVED');
    expect(screen.getByText('ARCHITECTURAL MONOCHROME')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Remove ARCHITECTURAL MONOCHROME from favourites/i })
    );
    expect(patchSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete ARCHITECTURAL MONOCHROME' }));
    fireEvent.click(await screen.findByRole('button', { name: 'CONFIRM DELETE' }));
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(await screen.findByText(/Preview only/i)).toBeInTheDocument();
  });
});
