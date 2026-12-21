import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { validatePasswordChange } from '../src/features/profile/profileValidation.js';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderAppAt(route = '/settings', queryClient = createTestQueryClient()) {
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

const SAMPLE_USER = {
  id: 'user-1',
  name: 'Avery Mercer',
  email: 'avery.mercer@example.com',
  createdAt: '2026-11-15T10:00:00Z',
};

const SAMPLE_DASHBOARD = {
  user: SAMPLE_USER,
  stats: {
    totalClothingItems: 7,
    totalOutfits: 3,
    totalFavourites: 2,
    byCategory: {},
  },
  recentClothing: [],
  recentOutfits: [],
};

function mockAuthenticatedProfile({ user = SAMPLE_USER, dashboard = SAMPLE_DASHBOARD } = {}) {
  return vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    if (url === '/auth/me') {
      return Promise.resolve({ data: { data: { user } } });
    }
    if (url === '/dashboard') {
      return Promise.resolve({ data: { data: dashboard } });
    }
    return Promise.resolve({ data: { data: null } });
  });
}

describe('Profile & Settings (Phase 9.9)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from /settings and /profile to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    const first = renderAppAt('/settings');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
    first.unmount();

    renderAppAt('/profile');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
  });

  it('renders loading skeleton for archive stats while dashboard query is pending', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { data: { user: SAMPLE_USER } } });
      return new Promise(() => {}); // /dashboard pending
    });
    renderAppAt('/settings');
    const savedArchive = await screen.findByTestId('profile-saved-archive');
    expect(savedArchive).not.toHaveTextContent('0 PIECES');
    expect(await screen.findByRole('heading', { name: /PROFILE & SETTINGS/i })).toBeInTheDocument();
  });

  it('renders Stitch-faithful Profile & Settings with real user data, initials, and archive counts', async () => {
    mockAuthenticatedProfile();
    renderAppAt('/settings');

    expect(await screen.findByRole('heading', { name: /PROFILE & SETTINGS/i })).toBeInTheDocument();
    expect(screen.getByTestId('profile-avatar-initials')).toHaveTextContent('AM');
    expect(screen.getByTestId('profile-display-name')).toHaveTextContent('AVERY MERCER');
    expect(screen.getByTestId('profile-display-email')).toHaveTextContent('avery.mercer@example.com');
    expect(screen.getByLabelText(/FULL NAME/i)).toHaveValue('Avery Mercer');
    expect(screen.getByLabelText(/EMAIL ADDRESS/i)).toHaveValue('avery.mercer@example.com');
    expect(screen.getByTestId('profile-member-since')).toHaveTextContent('NOVEMBER 2026');
    expect(await screen.findByTestId('profile-saved-archive')).toHaveTextContent('7 PIECES · 3 LOOKS');
    expect(screen.getByText('PRIVATE BY DEFAULT')).toBeInTheDocument();
    expect(screen.getByText('UNAVAILABLE IN V1')).toBeInTheDocument();
  });

  it('validates and updates full name via PATCH /users/me, prevents duplicate submit, and syncs AuthContext & dashboard', async () => {
    mockAuthenticatedProfile();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    let resolvePatch;
    const patchSpy = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePatch = resolve;
        })
    );

    renderAppAt('/settings', queryClient);
    await screen.findByLabelText(/FULL NAME/i);

    // Invalid short name -> validation error, no PATCH
    fireEvent.change(screen.getByLabelText(/FULL NAME/i), { target: { value: 'A' } });
    fireEvent.click(screen.getByRole('button', { name: /SAVE CHANGES/i }));
    expect(
      await screen.findByTestId('settings-status-banner')
    ).toHaveTextContent(/between 2 and 100 characters/i);
    expect(patchSpy).not.toHaveBeenCalled();

    // Valid name update
    fireEvent.change(screen.getByLabelText(/FULL NAME/i), {
      target: { value: '  Avery Lin  ' },
    });
    const saveBtn = screen.getByRole('button', { name: /SAVE CHANGES/i });
    fireEvent.click(saveBtn);
    fireEvent.click(saveBtn); // duplicate click while pending

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledTimes(1);
    });
    expect(patchSpy).toHaveBeenCalledWith('/users/me', { name: 'Avery Lin' });

    resolvePatch({
      data: {
        data: {
          user: { ...SAMPLE_USER, name: 'Avery Lin' },
        },
      },
    });

    expect(
      await screen.findByTestId('settings-status-banner')
    ).toHaveTextContent(/Profile details saved to your archive/i);
    expect(screen.getByTestId('profile-avatar-initials')).toHaveTextContent('AL');
    expect(screen.getByTestId('profile-display-name')).toHaveTextContent('AVERY LIN');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });
  });

  it('requires currentPassword for email changes and handles 409 EMAIL_EXISTS', async () => {
    mockAuthenticatedProfile();
    const patchSpy = vi.spyOn(apiClient, 'patch').mockRejectedValue(
      new ApiError({
        statusCode: 409,
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists.',
      })
    );

    renderAppAt('/settings');
    await screen.findByLabelText(/EMAIL ADDRESS/i);

    fireEvent.change(screen.getByLabelText(/EMAIL ADDRESS/i), {
      target: { value: 'taken@example.com' },
    });

    // Conditional current password field appears
    const curPwInput = await screen.findByLabelText(/CURRENT PASSWORD \(REQUIRED TO CHANGE EMAIL\)/i);
    fireEvent.click(screen.getByRole('button', { name: /SAVE CHANGES/i }));
    expect(
      await screen.findByTestId('settings-status-banner')
    ).toHaveTextContent(/Current password is required to change your email address/i);
    expect(patchSpy).not.toHaveBeenCalled();

    fireEvent.change(curPwInput, { target: { value: 'CorrectPass123' } });
    fireEvent.click(screen.getByRole('button', { name: /SAVE CHANGES/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/users/me', {
        email: 'taken@example.com',
        currentPassword: 'CorrectPass123',
      });
    });
    expect(
      await screen.findByTestId('settings-status-banner')
    ).toHaveTextContent(/An account with this email already exists/i);
  });

  it('validates password policy including 72-byte limit, toggles visibility, changes password, and clears inputs', async () => {
    const multibyte = '🔐'.repeat(19); // 76 UTF-8 bytes
    expect(
      validatePasswordChange({
        currentPassword: 'OldPassword1',
        newPassword: multibyte,
        confirmPassword: multibyte,
      }).newPassword
    ).toMatch(/72 bytes/i);

    mockAuthenticatedProfile();
    const patchSpy = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValueOnce({
        data: {
          data: { message: 'Password updated. Other active sessions have been revoked.' },
        },
      })
      .mockRejectedValueOnce(
        new ApiError({
          statusCode: 401,
          code: 'INVALID_CREDENTIALS',
          message: 'Current password is incorrect.',
        })
      );

    renderAppAt('/settings');
    await screen.findByLabelText(/^CURRENT PASSWORD$/i);

    const curInput = screen.getByLabelText(/^CURRENT PASSWORD$/i);
    const newInput = screen.getByLabelText(/^NEW PASSWORD$/i);
    const confInput = screen.getByLabelText(/CONFIRM NEW PASSWORD/i);

    expect(curInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /Show current password/i }));
    expect(curInput).toHaveAttribute('type', 'text');

    // Mismatched confirmation
    fireEvent.change(curInput, { target: { value: 'OldPassword1' } });
    fireEvent.change(newInput, { target: { value: 'NewPassword2' } });
    fireEvent.change(confInput, { target: { value: 'Mismatch999' } });
    fireEvent.click(screen.getByRole('button', { name: /UPDATE PASSWORD/i }));
    expect(await screen.findByTestId('settings-status-banner')).toHaveTextContent(
      /Passwords do not match/i
    );
    expect(patchSpy).not.toHaveBeenCalled();

    // Valid password change
    fireEvent.change(confInput, { target: { value: 'NewPassword2' } });
    fireEvent.click(screen.getByRole('button', { name: /UPDATE PASSWORD/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/users/me/password', {
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword2',
        confirmPassword: 'NewPassword2',
      });
    });

    expect(
      await screen.findByTestId('settings-status-banner')
    ).toHaveTextContent(/Other active sessions have been revoked/i);
    expect(curInput).toHaveValue('');
    expect(newInput).toHaveValue('');
    expect(confInput).toHaveValue('');

    // Incorrect current password error
    fireEvent.change(curInput, { target: { value: 'WrongPass1' } });
    fireEvent.change(newInput, { target: { value: 'AnotherPass2' } });
    fireEvent.change(confInput, { target: { value: 'AnotherPass2' } });
    fireEvent.click(screen.getByRole('button', { name: /UPDATE PASSWORD/i }));
    expect(await screen.findByTestId('settings-status-banner')).toHaveTextContent(
      /Current password is incorrect/i
    );
  });

  it('logs out cleanly, clears private query caches, and navigates to /login', async () => {
    mockAuthenticatedProfile();
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: {} } });
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['clothing', 'user-1', {}], { items: [{ id: 'c1' }] });
    queryClient.setQueryData(['outfits', 'user-1', {}], { outfits: [{ id: 'o1' }] });

    renderAppAt('/settings', queryClient);
    expect(await screen.findByTestId('profile-saved-archive')).toHaveTextContent('7 PIECES · 3 LOOKS');

    const logoutButtons = screen.getAllByRole('button', { name: /LOG OUT/i });
    fireEvent.click(logoutButtons[0]);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/logout');
      expect(screen.getByText(/MEMBER ACCESS/i)).toBeInTheDocument();
      expect(queryClient.getQueryData(['clothing', 'user-1', {}])).toBeUndefined();
      expect(queryClient.getQueryData(['outfits', 'user-1', {}])).toBeUndefined();
      expect(queryClient.getQueryData(['dashboard', 'user-1'])).toBeUndefined();
    });
  });

  it('renders dev-only Profile preview with Stitch fixture without calling real API mutations', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    const patchSpy = vi.spyOn(apiClient, 'patch');
    const postSpy = vi.spyOn(apiClient, 'post');

    renderAppAt('/__profile-preview');
    expect(await screen.findByRole('heading', { name: /PROFILE & SETTINGS/i })).toBeInTheDocument();
    expect(screen.getByTestId('profile-display-name')).toHaveTextContent('AVERY MERCER');
    expect(screen.getByTestId('profile-member-since')).toHaveTextContent('NOVEMBER 2026');
    expect(screen.getByTestId('profile-saved-archive')).toHaveTextContent('10 PIECES · 6 LOOKS');

    fireEvent.click(screen.getByRole('button', { name: /SAVE CHANGES/i }));
    expect(patchSpy).not.toHaveBeenCalled();
    expect(await screen.findByTestId('settings-status-banner')).toHaveTextContent(/Preview mode only/i);

    fireEvent.click(screen.getAllByRole('button', { name: /LOG OUT/i })[0]);
    expect(postSpy).not.toHaveBeenCalled();
  });
});
