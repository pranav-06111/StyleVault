import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ErrorBoundary } from '../src/components/ui/ErrorBoundary.jsx';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { apiClient } from '../src/services/apiClient.js';
import { lazyRoute } from '../src/utils/lazyRoute.js';

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

describe('Frontend Hardening (Phase 9.10)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('catches runtime errors in ErrorBoundary without exposing stack traces and allows recovery', async () => {
    const user = userEvent.setup();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    function Bomb() {
      if (shouldThrow) {
        throw new Error('SECRET_INTERNAL_STACK_DETAIL');
      }
      return <div>Recovered Content</div>;
    }

    render(
      <MemoryRouter>
        <ErrorBoundary>
          <Bomb />
        </ErrorBoundary>
      </MemoryRouter>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('SOMETHING WENT WRONG');
    expect(alert).not.toHaveTextContent('SECRET_INTERNAL_STACK_DETAIL');

    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: /TRY AGAIN/i }));
    expect(screen.getByText('Recovered Content')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it('displays chunk update prompt in ErrorBoundary when dynamic import fails', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function ChunkFail() {
      throw new Error('Failed to fetch dynamically imported module: /assets/DashboardPage.js');
    }

    render(
      <MemoryRouter>
        <ErrorBoundary>
          <ChunkFail />
        </ErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('PAGE UPDATE AVAILABLE');
    consoleSpy.mockRestore();
  });

  it('retries lazyRoute once after a transient import failure', async () => {
    let attempts = 0;
    const LazyWidget = lazyRoute(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('Transient network error');
      }
      return {
        Widget() {
          return <div>Lazy Widget Loaded</div>;
        },
      };
    }, 'Widget');

    render(
      <Suspense fallback={<div>Loading...</div>}>
        <LazyWidget />
      </Suspense>
    );

    expect(await screen.findByText('Lazy Widget Loaded')).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('cancels in-flight queries, clears private cache, and deduplicates concurrent logout calls', async () => {
    const user = userEvent.setup();
    const client = createTestClient();
    const cancelSpy = vi.spyOn(client, 'cancelQueries');
    const removeSpy = vi.spyOn(client, 'removeQueries');

    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: { data: { user: { id: 'u1', name: 'Test User', email: 'test@example.com' } } },
    });

    let resolveLogout;
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogout = resolve;
        })
    );

    function SessionProbe() {
      const { user: authUser, logout } = useAuth();
      return (
        <div>
          <span>{authUser ? authUser.email : 'anonymous'}</span>
          <button type="button" onClick={logout}>
            Sign out now
          </button>
        </div>
      );
    }

    client.setQueryData(['clothing', 'u1', {}], [{ id: 'item-1' }]);

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <SessionProbe />
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByText('test@example.com')).toBeInTheDocument();

    const btn = screen.getByRole('button', { name: /Sign out now/i });
    await Promise.all([user.click(btn), user.click(btn)]);
    expect(postSpy).toHaveBeenCalledTimes(1);

    resolveLogout({ data: { data: {} } });
    await waitFor(() => {
      expect(screen.getByText('anonymous')).toBeInTheDocument();
    });

    expect(cancelSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();
    expect(client.getQueryData(['clothing', 'u1', {}])).toBeUndefined();
  });

  it('renders skip link, mobile drawer links, and resolves lazy-loaded routes via App', async () => {
    const user = userEvent.setup();
    const client = createTestClient();

    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { data: { user: { id: 'u1', name: 'Test User', email: 'test@example.com' } } },
    });

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/unknown-hardening-path']}>
            <App />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/ARCHIVE ENTRY MISSING/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Skip to main content/i })).toHaveAttribute(
      'href',
      '#main-content'
    );

    const menuBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    await user.click(menuBtn);
    const drawer = document.getElementById('mobile-nav-drawer');
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveTextContent('SETTINGS');
    expect(drawer).toHaveTextContent('SAVED');
  });
});
