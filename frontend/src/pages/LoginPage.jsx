import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import loginCampaignImg from '../assets/auth/login_editorial_1.jpg';
import { useAuth } from '../context/AuthContext.jsx';
import { AuthSplitLayout } from '../features/auth/AuthSplitLayout.jsx';
import { loginUser } from '../features/auth/authService.js';
import { getSafeRedirectPath, validateLoginFields } from '../features/auth/authValidation.js';

export function LoginPage() {
  const { isAuthenticated, isLoading: authLoading, setAuthenticatedUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = getSafeRedirectPath(location.state?.from);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBannerError('');
    setForgotNotice(false);

    const validationErrors = validateLoginFields({ email, password });
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setBannerError('Review the highlighted fields before signing in.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await loginUser({ email, password });
      setAuthenticatedUser(user);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      if (err?.statusCode === 429) {
        setBannerError('Too many sign-in attempts. Please wait before trying again.');
      } else if (err?.statusCode === 401 || err?.statusCode === 400) {
        setBannerError(err.message || 'Invalid email or password.');
      } else if (err?.statusCode === 503 || err?.code === 'DATABASE_UNAVAILABLE') {
        setBannerError('The service is temporarily unavailable. Please wait a moment and try again.');
      } else if (err?.statusCode === 0) {
        setBannerError('Unable to reach StyleVault. Check your connection and try again.');
      } else if (err?.statusCode >= 500) {
        setBannerError('Unable to sign in right now. Please try again.');
      } else {
        setBannerError(err?.message || 'Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout
      imageSrc={loginCampaignImg}
      imageAlt="Monochromatic editorial fashion campaign featuring two models in tailored black wool outerwear"
      markerText="STYLEVAULT · ARCHIVE 01"
      captionText="Curated personal wardrobe and editorial styling."
    >
      <section className="w-full max-w-md mx-auto py-section-sm flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
            MEMBER ACCESS
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text">
            WELCOME BACK.
          </h1>
          <p className="font-body text-body-lg text-secondary-text">
            Return to your personal style.
          </p>
        </div>

        {bannerError ? (
          <div
            role="alert"
            aria-live="polite"
            className="border border-primary-text bg-primary-bg px-gutter-md py-gutter-md flex items-start gap-gutter-sm"
          >
            <span className="material-symbols-outlined icon-thin text-body-lg text-primary-text shrink-0" aria-hidden="true">
              error
            </span>
            <p className="font-body text-body-md text-primary-text">{bannerError}</p>
          </div>
        ) : null}

        {forgotNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="border border-border-subtle bg-primary-bg px-gutter-md py-gutter-md flex items-start gap-gutter-sm"
          >
            <span className="material-symbols-outlined icon-thin text-body-lg text-primary-text shrink-0" aria-hidden="true">
              info
            </span>
            <p className="font-body text-body-md text-primary-text">
              Self-service password reset is scheduled for V2. Sign in with your current credentials or update your password from Profile &amp; Settings once signed in.
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
          {/* Email Field */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="login-email"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            >
              EMAIL ADDRESS
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              aria-invalid={Boolean(fieldErrors.email) || undefined}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              className={`w-full bg-white border px-gutter-md py-gutter-md font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:ring-0 focus:outline-none transition-colors duration-state-change disabled:opacity-60 ${
                fieldErrors.email ? 'border-primary-text' : 'border-border-subtle'
              }`}
            />
            {fieldErrors.email ? (
              <p
                id="login-email-error"
                className="font-label text-label-sm text-primary-text pt-gutter-xs"
              >
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          {/* Password Field with Visibility Toggle */}
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="font-label text-label-sm uppercase tracking-widest text-primary-text"
              >
                PASSWORD
              </label>
              <button
                type="button"
                onClick={() => setForgotNotice((prev) => !prev)}
                className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text transition-colors duration-state-change"
              >
                FORGOT?
              </button>
            </div>
            <div className="relative flex items-center">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                aria-invalid={Boolean(fieldErrors.password) || undefined}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                className={`w-full bg-white border px-gutter-md py-gutter-md pr-12 font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:ring-0 focus:outline-none transition-colors duration-state-change disabled:opacity-60 ${
                  fieldErrors.password ? 'border-primary-text' : 'border-border-subtle'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-0 top-0 bottom-0 px-gutter-md flex items-center justify-center text-secondary-text hover:text-primary-text transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined icon-thin text-body-lg" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {fieldErrors.password ? (
              <p
                id="login-password-error"
                className="font-label text-label-sm text-primary-text pt-gutter-xs"
              >
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-85 mt-gutter-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{submitting ? 'SIGNING IN...' : 'SIGN IN'}</span>
          </button>
        </form>

        <div className="pt-gutter-lg border-t border-border-subtle flex flex-col gap-gutter-sm">
          <p className="font-body text-body-md text-secondary-text">
            New to STYLEVAULT?
            <Link
              to="/register"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs ml-gutter-xs hover:opacity-70 transition-opacity duration-state-change"
            >
              CREATE AN ACCOUNT
            </Link>
          </p>
        </div>
      </section>
    </AuthSplitLayout>
  );
}
