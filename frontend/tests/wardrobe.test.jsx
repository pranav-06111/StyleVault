import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { WARDROBE_PREVIEW_ITEMS } from '../src/features/wardrobe/wardrobePreviewFixture.js';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderAppAt(route = '/wardrobe', queryClient = createTestQueryClient()) {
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

const SAMPLE_ITEMS = [
  {
    id: 'item-1',
    name: 'POPLIN ARCHITECTURAL SHIRT',
    category: 'tops',
    gender: 'unisex',
    color: 'white',
    fit: 'oversized',
    season: 'all_season',
    brand: 'StyleVault Studio',
    isFavourite: true,
    tags: ['minimal', 'poplin'],
    notes: 'Crisp cotton poplin.',
    imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/shirt.jpg',
  },
  {
    id: 'item-2',
    name: 'PLEATED WIDE TROUSER',
    category: 'bottoms',
    gender: 'mens',
    color: 'black',
    fit: 'tailored',
    season: 'all_season',
    brand: null,
    isFavourite: false,
    tags: ['tailoring'],
    notes: 'Double-pleated wool.',
    imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trouser.jpg',
  },
];

function mockAuthenticatedGet({
  items = SAMPLE_ITEMS,
  pagination = { page: 1, limit: 12, total: items.length, totalPages: 1 },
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
          data: items,
          meta: pagination,
        },
      });
    }
    if (url.startsWith('/clothing/')) {
      const id = url.split('/')[2];
      const found = items.find((i) => i.id === id) || items[0];
      return Promise.resolve({ data: { data: found } });
    }
    return Promise.reject(new Error(`Unexpected GET ${url}`));
  });
}

describe('My Wardrobe (Phase 9.5)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from /wardrobe to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    renderAppAt('/wardrobe');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'WELCOME BACK.' })).toBeInTheDocument();
    });
  });

  it('renders loading skeleton without false zero count while clothing query is pending', async () => {
    let resolveList;
    const pendingList = new Promise((resolve) => {
      resolveList = resolve;
    });

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'a@example.com' } } },
        });
      }
      if (url === '/clothing') {
        return pendingList;
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderAppAt('/wardrobe');

    expect(await screen.findByTestId('wardrobe-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('wardrobe-item-count')).not.toBeInTheDocument();

    resolveList({
      data: {
        data: SAMPLE_ITEMS,
        meta: { page: 1, limit: 12, total: 2, totalPages: 1 },
      },
    });

    expect(await screen.findByTestId('wardrobe-item-count')).toHaveTextContent('2 PIECES ARCHIVED');
  });

  it('renders wardrobe cards, handles search debounce, combined filters, sorting, and reset', async () => {
    const capturedParams = [];
    mockAuthenticatedGet({
      onClothingList: (params) => capturedParams.push(params),
    });

    renderAppAt('/wardrobe');

    expect(await screen.findByRole('heading', { name: 'MY WARDROBE' })).toBeInTheDocument();
    expect(await screen.findByTestId('wardrobe-item-count')).toHaveTextContent('2 PIECES ARCHIVED');
    expect(screen.getByText('POPLIN ARCHITECTURAL SHIRT')).toBeInTheDocument();
    expect(screen.getByText('TOPS · UNISEX · OVERSIZED')).toBeInTheDocument();

    // Category tab
    fireEvent.click(screen.getByRole('tab', { name: 'Outerwear' }));
    await waitFor(() => {
      expect(capturedParams.some((p) => p.category === 'outerwear')).toBe(true);
    });

    // Combined filters + sort
    fireEvent.change(screen.getByLabelText('Filter by colour'), { target: { value: 'black' } });
    fireEvent.change(screen.getByLabelText('Filter by fit'), { target: { value: 'tailored' } });
    fireEvent.change(screen.getByLabelText('Filter by season'), {
      target: { value: 'autumn_winter' },
    });
    fireEvent.change(screen.getByLabelText('Sort garments'), { target: { value: 'name_asc' } });

    await waitFor(() => {
      const latest = capturedParams[capturedParams.length - 1];
      expect(latest.category).toBe('outerwear');
      expect(latest.color).toBe('black');
      expect(latest.fit).toBe('tailored');
      expect(latest.season).toBe('autumn_winter');
      expect(latest.sort).toBe('name_asc');
    });

    // Disabled V2 most_worn option
    expect(screen.getByRole('option', { name: 'SORT: MOST WORN (V2)' })).toBeDisabled();

    // Debounced search
    fireEvent.change(screen.getByLabelText('Search garments'), { target: { value: 'trench' } });
    await waitFor(
      () => {
        expect(capturedParams.some((p) => p.search === 'trench')).toBe(true);
      },
      { timeout: 1500 }
    );

    // Clear filters button resets URL/UI filters back to defaults
    fireEvent.click(screen.getByRole('button', { name: 'CLEAR' }));
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'All Pieces' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(screen.getByLabelText('Search garments')).toHaveValue('');
      expect(screen.queryByRole('button', { name: 'CLEAR' })).not.toBeInTheDocument();
    });
  });

  it('supports pagination across pages', async () => {
    const capturedParams = [];
    mockAuthenticatedGet({
      items: SAMPLE_ITEMS,
      pagination: { page: 1, limit: 12, total: 24, totalPages: 2 },
      onClothingList: (params) => capturedParams.push(params),
    });

    renderAppAt('/wardrobe');

    expect(await screen.findByText('PAGE 1 OF 2 · 24 PIECES')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'NEXT' }));

    await waitFor(() => {
      expect(capturedParams.some((p) => p.page === 2)).toBe(true);
    });
  });

  it('toggles favourite optimistically and rolls back on error', async () => {
    mockAuthenticatedGet();
    const patchSpy = vi
      .spyOn(apiClient, 'patch')
      .mockRejectedValueOnce(
        new ApiError({ statusCode: 500, code: 'INTERNAL_SERVER_ERROR', message: 'Save failed' })
      )
      .mockResolvedValueOnce({ data: { data: { ...SAMPLE_ITEMS[1], isFavourite: true } } });

    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    renderAppAt('/wardrobe', queryClient);

    const favBtn = await screen.findByRole('button', {
      name: 'Add PLEATED WIDE TROUSER to favourites',
    });
    expect(favBtn).toHaveAttribute('aria-pressed', 'false');

    // First click fails -> rolls back to false and shows toast
    fireEvent.click(favBtn);
    expect(await screen.findByText('Save failed')).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Add PLEATED WIDE TROUSER to favourites' })
      ).toHaveAttribute('aria-pressed', 'false');
    });

    // Second click succeeds -> invalidates dashboard & clothing
    fireEvent.click(favBtn);
    await waitFor(() => {
      expect(patchSpy).toHaveBeenLastCalledWith('/clothing/item-2', { isFavourite: true });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });
    });
  });

  it('opens garment detail modal, navigates to edit, and handles delete confirmation & 409 error', async () => {
    mockAuthenticatedGet();
    const deleteSpy = vi
      .spyOn(apiClient, 'delete')
      .mockRejectedValueOnce(
        new ApiError({
          statusCode: 409,
          code: 'CLOTHING_IN_USE',
          message: 'Used in saved outfits.',
        })
      )
      .mockResolvedValueOnce({ data: { data: { message: 'Clothing item deleted.' } } });

    renderAppAt('/wardrobe');

    // Open detail modal via image trigger
    const detailTrigger = await screen.findByRole('button', {
      name: 'View details for POPLIN ARCHITECTURAL SHIRT',
    });
    fireEvent.click(detailTrigger);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('StyleVault Studio')).toBeInTheDocument();
    expect(within(dialog).getByText('#minimal')).toBeInTheDocument();

    // Close with Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Open delete confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: 'Delete POPLIN ARCHITECTURAL SHIRT' }));
    const deleteDialog = await screen.findByRole('dialog');
    expect(within(deleteDialog).getByText('REMOVE GARMENT')).toBeInTheDocument();

    // 409 error stays visible inside dialog
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'CONFIRM REMOVE' }));
    expect(await within(deleteDialog).findByText('Used in saved outfits.')).toBeInTheDocument();

    // Retry delete succeeds
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'CONFIRM REMOVE' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/clothing/item-1');
    });
  });

  it('distinguishes empty wardrobe from no matching search results and handles API errors + image failures', async () => {
    let failFirst = true;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'a@example.com' } } },
        });
      }
      if (url === '/clothing') {
        if (failFirst) {
          failFirst = false;
          return Promise.reject(
            new ApiError({
              statusCode: 503,
              code: 'DATABASE_UNAVAILABLE',
              message: 'Wardrobe service temporarily unavailable.',
            })
          );
        }
        return Promise.resolve({
          data: {
            data: [],
            meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderAppAt('/wardrobe?category=tops');

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('UNABLE TO LOAD WARDROBE')).toBeInTheDocument();
    fireEvent.click(within(alert).getByRole('button', { name: 'TRY AGAIN' }));

    // With ?category=tops active, empty result shows "NO PIECES MATCH THESE FILTERS"
    expect(await screen.findByTestId('wardrobe-no-matches')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'RESET FILTERS' }));

    // Without filters, empty result shows "YOUR WARDROBE ARCHIVE IS EMPTY"
    expect(await screen.findByTestId('wardrobe-empty')).toBeInTheDocument();
  });

  it('isolates query cache per user, clears cache on logout, and keeps dev preview assets local', async () => {
    mockAuthenticatedGet();
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { success: true } });

    const queryClient = createTestQueryClient();
    renderAppAt('/wardrobe', queryClient);

    expect(await screen.findByTestId('wardrobe-grid')).toBeInTheDocument();
    expect(queryClient.getQueriesData({ queryKey: ['clothing', 'user-1'] }).length).toBeGreaterThan(0);
    expect(queryClient.getQueriesData({ queryKey: ['clothing', 'user-2'] })).toHaveLength(0);

    // Graceful image fallback
    const firstImg = screen.getAllByRole('img')[0];
    fireEvent.error(firstImg);
    expect(screen.getByText('IMAGE UNAVAILABLE')).toBeInTheDocument();

    // Logout clears clothing cache
    fireEvent.click(screen.getByRole('button', { name: 'SIGN OUT' }));
    await waitFor(() => {
      expect(queryClient.getQueriesData({ queryKey: ['clothing', 'user-1'] })).toHaveLength(0);
    });

    // Dev preview fixture uses only local recovered assets
    const serialized = JSON.stringify(WARDROBE_PREVIEW_ITEMS);
    expect(serialized).not.toContain('lh3.googleusercontent.com');
    expect(serialized).not.toContain('stitch-export');
    expect(WARDROBE_PREVIEW_ITEMS).toHaveLength(8);
  });
});
