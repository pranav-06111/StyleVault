import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { DASHBOARD_PREVIEW_DATA } from '../src/features/dashboard/dashboardPreviewFixture.js';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderAppAt(route = '/dashboard', queryClient = createTestQueryClient()) {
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

const POPULATED_DASHBOARD = {
  stats: {
    totalClothingItems: 10,
    totalOutfits: 6,
    totalFavourites: 4,
    byCategory: {
      outerwear: 2,
      tops: 3,
      bottoms: 2,
      accessories: 3,
    },
  },
  recentClothing: [
    {
      id: 'cloth-1',
      name: 'Poplin Architectural Shirt',
      category: 'tops',
      gender: 'unisex',
      isFavourite: false,
      imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/shirt.jpg',
    },
    {
      id: 'cloth-2',
      name: 'Sculpted Bias Midi Dress',
      category: 'dresses',
      gender: 'womens',
      isFavourite: false,
      imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/dress.jpg',
    },
  ],
  favouriteClothing: [
    {
      id: 'cloth-3',
      name: 'Wool Trench 01',
      category: 'outerwear',
      gender: 'unisex',
      isFavourite: true,
      imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trench.jpg',
    },
  ],
  recentOutfits: [
    {
      id: 'outfit-1',
      name: 'Architectural Monochrome',
      occasion: 'formal',
      season: 'autumn_winter',
      gender: 'unisex',
      itemCount: 2,
      items: [
        {
          clothingItemId: 'cloth-3',
          name: 'Wool Trench 01',
          category: 'outerwear',
          imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/trench.jpg',
          posX: 10,
          posY: 12,
          widthPct: 42,
          zIndex: 2,
        },
        {
          clothingItemId: 'cloth-1',
          name: 'Poplin Architectural Shirt',
          category: 'tops',
          imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/shirt.jpg',
          posX: 52,
          posY: 18,
          widthPct: 35,
          zIndex: 1,
        },
      ],
    },
  ],
};

const EMPTY_DASHBOARD = {
  stats: {
    totalClothingItems: 0,
    totalOutfits: 0,
    totalFavourites: 0,
    byCategory: {},
  },
  recentClothing: [],
  favouriteClothing: [],
  recentOutfits: [],
};

describe('Personal Dashboard (Phase 9.4)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from /dashboard to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    renderAppAt('/dashboard');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'WELCOME BACK.' })).toBeInTheDocument();
    });
  });

  it('renders loading skeleton without false zero counts while dashboard query is pending', async () => {
    let resolveDashboard;
    const pendingDashboard = new Promise((resolve) => {
      resolveDashboard = resolve;
    });

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', fullName: 'Pranav', email: 'p@example.com' } } },
        });
      }
      if (url === '/dashboard') {
        return pendingDashboard;
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderAppAt('/dashboard');

    expect(await screen.findByTestId('dashboard-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('dashboard-stats-line')).not.toBeInTheDocument();

    resolveDashboard({ data: { data: EMPTY_DASHBOARD } });
    expect(await screen.findByTestId('dashboard-stats-line')).toBeInTheDocument();
  });

  it('renders populated dashboard data, dynamic username, stats, collage coordinates, and navigation links', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            data: {
              user: { id: 'user-1', fullName: 'Avery Vance', email: 'avery@example.com' },
            },
          },
        });
      }
      if (url === '/dashboard') {
        return Promise.resolve({ data: { data: POPULATED_DASHBOARD } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderAppAt('/dashboard');

    expect(await screen.findByRole('heading', { name: 'YOUR STYLE. YOUR SPACE.' })).toBeInTheDocument();
    expect(screen.getByText(/Avery Vance\. Your personal archive and daily rotation are ready\./i)).toBeInTheDocument();

    expect(screen.getByTestId('dashboard-stats-line')).toHaveTextContent(
      '10 PIECES ARCHIVED · 6 LOOKS SAVED · 4 FAVOURITES'
    );
    expect(screen.getByTestId('dashboard-category-breakdown')).toHaveTextContent(
      'ACCESSORIES 3 · BOTTOMS 2 · OUTERWEAR 2 · TOPS 3'
    );

    // Navigation actions
    expect(screen.getByRole('link', { name: '+ ADD CLOTHING' })).toHaveAttribute('href', '/wardrobe/new');
    expect(screen.getByRole('link', { name: 'CREATE OUTFIT' })).toHaveAttribute('href', '/studio');
    expect(screen.getByRole('link', { name: /ALL 10 PIECES/i })).toHaveAttribute('href', '/wardrobe');
    expect(screen.getByRole('link', { name: /MANAGE FAVOURITES/i })).toHaveAttribute(
      'href',
      '/wardrobe?favourite=true'
    );
    expect(screen.getByRole('link', { name: /FULL LOOKBOOK \(6\)/i })).toHaveAttribute('href', '/lookbook');
    expect(screen.getByRole('link', { name: 'OPEN IN STUDIO' })).toHaveAttribute(
      'href',
      '/studio?outfitId=outfit-1'
    );

    // Featured outfit and collage canvas coordinates & z-index order
    const featuredRegion = screen.getByRole('region', { name: 'Featured rotation' });
    const collage = within(featuredRegion).getByTestId('outfit-collage-preview');
    const items = within(collage).getAllByTestId('collage-item');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveStyle({ left: '52%', top: '18%', width: '35%', zIndex: '1' });
    expect(items[1]).toHaveStyle({ left: '10%', top: '12%', width: '42%', zIndex: '2' });

    // Graceful image fallback on error
    const firstImg = within(items[0]).getByRole('img');
    fireEvent.error(firstImg);
    expect(within(items[0]).queryByRole('img')).not.toBeInTheDocument();
  });

  it('toggles favourite status via PATCH /clothing/:id and invalidates dashboard query', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', fullName: 'Avery', email: 'a@example.com' } } },
        });
      }
      if (url === '/dashboard') {
        return Promise.resolve({ data: { data: POPULATED_DASHBOARD } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { data: { id: 'cloth-3', isFavourite: false } },
    });

    renderAppAt('/dashboard');

    const favButton = await screen.findByRole('button', {
      name: 'Remove Wool Trench 01 from favourites',
    });
    fireEvent.click(favButton);

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/clothing/cloth-3', { isFavourite: false });
    });
    await waitFor(() => {
      const dashboardCalls = getSpy.mock.calls.filter(([u]) => u === '/dashboard');
      expect(dashboardCalls.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('renders honest zero counts and empty states for new accounts', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-empty', fullName: 'Sam', email: 'sam@example.com' } } },
        });
      }
      if (url === '/dashboard') {
        return Promise.resolve({ data: { data: EMPTY_DASHBOARD } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderAppAt('/dashboard');

    expect(await screen.findByTestId('dashboard-stats-line')).toHaveTextContent(
      '0 PIECES ARCHIVED · 0 LOOKS SAVED · 0 FAVOURITES'
    );
    expect(screen.getByText('YOUR WARDROBE ARCHIVE IS EMPTY')).toBeInTheDocument();
    expect(screen.getByText('NO FAVOURITE PIECES MARKED')).toBeInTheDocument();
    expect(screen.getByText('NO OUTFITS SAVED YET')).toBeInTheDocument();
    expect(screen.queryByTestId('dashboard-category-breakdown')).not.toBeInTheDocument();
  });

  it('renders accessible error state and retries fetching dashboard on button click', async () => {
    let attempts = 0;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', fullName: 'Avery', email: 'a@example.com' } } },
        });
      }
      if (url === '/dashboard') {
        attempts += 1;
        if (attempts === 1) {
          return Promise.reject(
            new ApiError({ statusCode: 503, code: 'DATABASE_UNAVAILABLE', message: 'Service temporarily down.' })
          );
        }
        return Promise.resolve({ data: { data: EMPTY_DASHBOARD } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderAppAt('/dashboard');

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('UNABLE TO LOAD DASHBOARD')).toBeInTheDocument();
    expect(within(alert).getByText('Service temporarily down.')).toBeInTheDocument();

    fireEvent.click(within(alert).getByRole('button', { name: 'TRY AGAIN' }));

    expect(await screen.findByTestId('dashboard-stats-line')).toHaveTextContent(
      '0 PIECES ARCHIVED · 0 LOOKS SAVED · 0 FAVOURITES'
    );
  });

  it('isolates query cache per user and clears dashboard cache on logout', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-alpha', fullName: 'Alpha', email: 'alpha@example.com' } } },
        });
      }
      if (url === '/dashboard') {
        return Promise.resolve({ data: { data: EMPTY_DASHBOARD } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { success: true } });

    const queryClient = createTestQueryClient();
    renderAppAt('/dashboard', queryClient);

    expect(await screen.findByTestId('dashboard-stats-line')).toBeInTheDocument();
    expect(queryClient.getQueryData(['dashboard', 'user-alpha'])).toEqual(EMPTY_DASHBOARD);
    expect(queryClient.getQueryData(['dashboard', 'user-beta'])).toBeUndefined();

    fireEvent.click(screen.getByRole('button', { name: 'SIGN OUT' }));

    await waitFor(() => {
      expect(queryClient.getQueryData(['dashboard', 'user-alpha'])).toBeUndefined();
    });
  });

  it('uses only local recovered Stitch assets in the dev preview fixture (zero external Google URLs)', () => {
    const serialized = JSON.stringify(DASHBOARD_PREVIEW_DATA);
    expect(serialized).not.toContain('lh3.googleusercontent.com');
    expect(serialized).not.toContain('stitch-export');
    expect(DASHBOARD_PREVIEW_DATA.recentClothing.length).toBeGreaterThan(0);
    expect(DASHBOARD_PREVIEW_DATA.recentOutfits.length).toBeGreaterThan(0);
  });
});
