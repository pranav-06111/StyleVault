import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function renderAt(initialRoute) {
  const testQueryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={testQueryClient}>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <App />
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('Routing & Layout Foundation', () => {
  it('renders public landing page and 404 route', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    renderAt('/');
    expect(screen.getByRole('heading', { name: 'YOUR WARDROBE. YOUR RULES.' })).toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected /dashboard to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    renderAt('/dashboard');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'WELCOME BACK.' })).toBeInTheDocument();
    });
  });

  it('renders 404 page for unknown paths', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    renderAt('/non-existent-route');
    expect(screen.getByRole('heading', { name: 'ARCHIVE ENTRY MISSING' })).toBeInTheDocument();
  });
});
