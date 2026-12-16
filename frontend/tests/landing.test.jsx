import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { LandingPage } from '../src/pages/LandingPage.jsx';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function renderLanding() {
  vi.spyOn(apiClient, 'get').mockRejectedValue(
    new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('Editorial Landing Page (Stitch Fidelity)', () => {
  it('renders all approved Stitch sections, headlines, and CTAs', () => {
    renderLanding();

    expect(screen.getByText('YOUR WARDROBE. YOUR RULES.')).toBeInTheDocument();
    expect(screen.getAllByText('PERSONAL STYLE / 001').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'STYLE WITH INTENT.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CREATE YOUR VAULT' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'EXPLORE THE STUDIO' })).toHaveAttribute('href', '/studio');
    expect(screen.getByRole('link', { name: 'ARCHIVE 01' })).toHaveAttribute('href', '#rotation');

    expect(screen.getByRole('heading', { name: 'YOUR WARDROBE' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'OUTFIT STUDIO' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'PERSONAL LOOKBOOK' })).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'MAKE MORE OF WHAT YOU OWN.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'BUILD AN OUTFIT' })).toBeInTheDocument();

    expect(screen.getByText('Digital Wardrobe')).toBeInTheDocument();
    expect(screen.getByText('Outfit Composition')).toBeInTheDocument();
    expect(screen.getByText('Personal Lookbook')).toBeInTheDocument();
    expect(screen.getByText('Private Collections')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'THE DAILY ROTATION' })).toBeInTheDocument();
    expect(screen.getByText('WOOL TRENCH 01')).toBeInTheDocument();
    expect(screen.getByText('PLEATED WIDE TROUSER')).toBeInTheDocument();
    expect(screen.getByText('HEAVYWEIGHT RIB KNIT')).toBeInTheDocument();
    expect(screen.getByText('STRUCTURED CROSSBODY')).toBeInTheDocument();
    expect(screen.getByText('© 2026 STYLEVAULT')).toBeInTheDocument();
  });

  it('toggles Daily Rotation bookmark pins and updates the header saved badge', () => {
    renderLanding();

    expect(screen.queryByTestId('saved-count')).not.toBeInTheDocument();

    const pin1 = screen.getByRole('button', { name: 'Pin WOOL TRENCH 01 to rotation' });
    const pin2 = screen.getByRole('button', { name: 'Pin PLEATED WIDE TROUSER to rotation' });

    fireEvent.click(pin1);
    expect(pin1).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('saved-count')).toHaveTextContent('1');

    fireEvent.click(pin2);
    expect(screen.getByTestId('saved-count')).toHaveTextContent('2');

    fireEvent.click(pin1);
    expect(pin1).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('saved-count')).toHaveTextContent('1');
  });
});
