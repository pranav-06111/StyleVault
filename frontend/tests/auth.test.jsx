import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { getSafeRedirectPath, validateRegisterFields } from '../src/features/auth/authValidation.js';
import { LoginPage } from '../src/pages/LoginPage.jsx';
import { RegisterPage } from '../src/pages/RegisterPage.jsx';
import { ProtectedRoute } from '../src/routes/ProtectedRoute.jsx';
import { apiClient, ApiError, createApiClient } from '../src/services/apiClient.js';

function renderAuthApp(initialRoute) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  function DashboardStub() {
    const { user, logout } = useAuth();
    return (
      <div>
        <h1>DASHBOARD STUB</h1>
        <p>{user?.email}</p>
        <button type="button" onClick={logout}>
          SIGN OUT
        </button>
      </div>
    );
  }

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={[initialRoute]}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<DashboardStub />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    ),
  };
}

describe('Authentication UI, Validation & Session Management', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('prevents open redirects in getSafeRedirectPath', () => {
    expect(getSafeRedirectPath('https://evil.com')).toBe('/dashboard');
    expect(getSafeRedirectPath('//evil.com')).toBe('/dashboard');
    expect(getSafeRedirectPath('/login')).toBe('/dashboard');
    expect(getSafeRedirectPath({ pathname: '/wardrobe', search: '?favourite=true' })).toBe(
      '/wardrobe?favourite=true'
    );
  });

  it('renders Stitch LoginPage, toggles password visibility, validates client-side, and handles login errors/success', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    const postSpy = vi.spyOn(apiClient, 'post');

    renderAuthApp('/login');

    expect(screen.getByRole('heading', { name: 'WELCOME BACK.' })).toBeInTheDocument();
    const img = screen.getByRole('img');
    expect(img.getAttribute('src')).toBeTruthy();
    expect(img.getAttribute('src')).not.toContain('lh3.googleusercontent.com');

    // Password visibility toggle
    const pwInput = screen.getByLabelText('PASSWORD');
    expect(pwInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(pwInput).toHaveAttribute('type', 'text');

    // Forgot notice (V1 honest notice)
    fireEvent.click(screen.getByRole('button', { name: 'FORGOT?' }));
    expect(screen.getByRole('status')).toHaveTextContent(/scheduled for V2/i);

    // Client-side validation blocks empty submit
    fireEvent.click(screen.getByRole('button', { name: 'SIGN IN' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Review the highlighted fields');
    expect(postSpy).not.toHaveBeenCalled();

    // Invalid credentials (401)
    postSpy.mockRejectedValueOnce(
      new ApiError({ statusCode: 401, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' })
    );
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'aanya@example.com' } });
    fireEvent.change(pwInput, { target: { value: 'WrongPass123' } });
    fireEvent.click(screen.getByRole('button', { name: 'SIGN IN' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    });

    // Successful login redirects to /dashboard
    postSpy.mockResolvedValueOnce({
      data: { success: true, data: { user: { id: 'u1', name: 'Aanya', email: 'aanya@example.com' } } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'SIGN IN' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'DASHBOARD STUB' })).toBeInTheDocument();
      expect(screen.getByText('aanya@example.com')).toBeInTheDocument();
    });

    // Logout clears session and returns to /login via ProtectedRoute
    postSpy.mockResolvedValueOnce({ data: { success: true, data: { message: 'Logged out.' } } });
    fireEvent.click(screen.getByRole('button', { name: 'SIGN OUT' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'WELCOME BACK.' })).toBeInTheDocument();
    });
  });

  it('renders Stitch RegisterPage, updates password requirements, handles duplicate email, and registers', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    const postSpy = vi.spyOn(apiClient, 'post');

    renderAuthApp('/register');

    expect(screen.getByRole('heading', { name: 'MAKE STYLE YOUR OWN.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SIGN IN' })).toHaveAttribute('href', '/login');

    // Mismatched confirm password blocked client-side
    fireEvent.change(screen.getByLabelText('FULL NAME'), { target: { value: 'Avery Mercer' } });
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), { target: { value: 'avery@example.com' } });
    fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'StrongPass1' } });
    fireEvent.change(screen.getByLabelText('CONFIRM PASSWORD'), { target: { value: 'Different1' } });
    fireEvent.click(screen.getByRole('button', { name: 'CREATE YOUR VAULT' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.');

    // Duplicate email (409)
    fireEvent.change(screen.getByLabelText('CONFIRM PASSWORD'), { target: { value: 'StrongPass1' } });
    postSpy.mockRejectedValueOnce(
      new ApiError({ statusCode: 409, code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'CREATE YOUR VAULT' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('An account with this email already exists.');
    });

    // Successful registration
    postSpy.mockResolvedValueOnce({
      data: { success: true, data: { user: { id: 'u2', name: 'Avery Mercer', email: 'avery@example.com' } } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'CREATE YOUR VAULT' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'DASHBOARD STUB' })).toBeInTheDocument();
    });
  });

  it('uses single-flight refresh on concurrent 401s and invokes onAuthFailure when refresh fails', async () => {
    const client = createApiClient('http://localhost:5000/api/v1');
    const onFailure = vi.fn();
    client.setOnAuthFailure(onFailure);

    let refreshCalls = 0;
    let protectedCalls = 0;

    client.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') {
        refreshCalls += 1;
        return { status: 200, data: { success: true }, headers: {}, config };
      }
      protectedCalls += 1;
      if (protectedCalls <= 2) {
        const err = new Error('Unauthorized');
        err.response = { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Expired' } } };
        err.config = config;
        throw err;
      }
      return { status: 200, data: { success: true }, headers: {}, config };
    };

    const [r1, r2] = await Promise.all([client.get('/clothing'), client.get('/outfits')]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(refreshCalls).toBe(1);
    expect(onFailure).not.toHaveBeenCalled();

    // Now simulate refresh failure
    client.defaults.adapter = async (config) => {
      const err = new Error('Unauthorized');
      err.response = { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Revoked' } } };
      err.config = config;
      throw err;
    };

    await expect(client.get('/clothing')).rejects.toMatchObject({ statusCode: 401 });
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('aligns registration password validation with backend rules (passphrase + 72-byte UTF-8 limit)', () => {
    // 8+ chars with upper + number -> valid
    expect(
      validateRegisterFields({
        name: 'Avery Mercer',
        email: 'avery@example.com',
        password: 'Password1',
        confirmPassword: 'Password1',
      })
    ).toBeNull();

    // 12+ char lowercase passphrase without upper/number -> valid
    expect(
      validateRegisterFields({
        name: 'Avery Mercer',
        email: 'avery@example.com',
        password: 'correcthorsebatterystaple',
        confirmPassword: 'correcthorsebatterystaple',
      })
    ).toBeNull();

    // 8+ chars without upper/number -> rejected
    expect(
      validateRegisterFields({
        name: 'Avery Mercer',
        email: 'avery@example.com',
        password: 'onlylower',
        confirmPassword: 'onlylower',
      })
    ).toMatch(/12 characters/i);

    // Multibyte UTF-8 exceeding 72 bytes (19 x 4-byte emoji = 76 bytes, length 38) -> rejected
    const multibyte76 = '🔒'.repeat(19);
    expect(
      validateRegisterFields({
        name: 'Avery Mercer',
        email: 'avery@example.com',
        password: multibyte76,
        confirmPassword: multibyte76,
      })
    ).toMatch(/72 bytes/i);
  });

  it('displays clear service-unavailable message instead of generic error on 503/500 registration failures', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      new ApiError({
        statusCode: 503,
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database service is temporarily unavailable. Please try again.',
      })
    );

    renderAuthApp('/register');

    fireEvent.change(screen.getByLabelText('FULL NAME'), { target: { value: 'Avery Mercer' } });
    fireEvent.change(screen.getByLabelText('EMAIL ADDRESS'), {
      target: { value: 'avery@example.com' },
    });
    fireEvent.change(screen.getByLabelText('PASSWORD'), { target: { value: 'StyleVault123' } });
    fireEvent.change(screen.getByLabelText('CONFIRM PASSWORD'), {
      target: { value: 'StyleVault123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'CREATE YOUR VAULT' }));

    expect(
      await screen.findByText('The service is temporarily unavailable. Please wait a moment and try again.')
    ).toBeInTheDocument();
    expect(screen.queryByText('An unexpected error occurred.')).not.toBeInTheDocument();
  });
});
