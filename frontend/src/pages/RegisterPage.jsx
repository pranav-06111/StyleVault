import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import registerCampaignImg from '../assets/auth/register_editorial_1.jpg';
import { useAuth } from '../context/AuthContext.jsx';
import { AuthSplitLayout } from '../features/auth/AuthSplitLayout.jsx';
import { registerUser } from '../features/auth/authService.js';
import {
  getPasswordRequirements,
  validateRegisterFields,
} from '../features/auth/authValidation.js';

export function RegisterPage() {
  const { isAuthenticated, isLoading: authLoading, setAuthenticatedUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [legalNotice, setLegalNotice] = useState('');

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const reqs = getPasswordRequirements(password);

  async function handleSubmit(event) {
    event.preventDefault();
    setBannerError('');
    setLegalNotice('');

    const validationMessage = validateRegisterFields({
      name,
      email,
      password,
      confirmPassword,
    });
    if (validationMessage) {
      setBannerError(validationMessage);
      return;
    }

    setSubmitting(true);
    try {
      const user = await registerUser({ name, email, password });
      setAuthenticatedUser(user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err?.statusCode === 409) {
        setBannerError(err.message || 'An account with this email already exists.');
      } else if (err?.statusCode === 429) {
        setBannerError('Too many registration attempts. Please wait before trying again.');
      } else if (err?.statusCode === 400) {
        setBannerError(err.message || 'Please check your registration details.');
      } else if (err?.statusCode === 503 || err?.code === 'DATABASE_UNAVAILABLE') {
        setBannerError('The service is temporarily unavailable. Please wait a moment and try again.');
      } else if (err?.statusCode === 0) {
        setBannerError('Unable to reach StyleVault. Check your connection and try again.');
      } else if (err?.statusCode >= 500) {
        setBannerError('Unable to create your vault right now. Please try again.');
      } else {
        setBannerError(err?.message || 'Unable to create your vault right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout
      imageSrc={registerCampaignImg}
      imageAlt="Monochromatic editorial fashion campaign featuring three models in minimalist contemporary silhouettes"
      markerText="STYLEVAULT · NEW VAULT"
      captionText="Organize your archive. Compose looks without noise."
    >
      <section className="w-full max-w-md mx-auto py-section-sm flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
            PERSONAL ARCHIVE SETUP
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text text-balance">
            MAKE STYLE YOUR OWN.
          </h1>
          <p className="font-body text-body-lg text-secondary-text">
            Your personal wardrobe starts here.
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

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
          {/* Full Name */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="reg-name"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            >
              FULL NAME
            </label>
            <input
              id="reg-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              disabled={submitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Avery Mercer"
              className="w-full bg-white border border-border-subtle px-gutter-md py-gutter-md font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:ring-0 focus:outline-none transition-colors duration-state-change disabled:opacity-60"
            />
          </div>

          {/* Email Address */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="reg-email"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            >
              EMAIL ADDRESS
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="w-full bg-white border border-border-subtle px-gutter-md py-gutter-md font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:ring-0 focus:outline-none transition-colors duration-state-change disabled:opacity-60"
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="reg-password"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            >
              PASSWORD
            </label>
            <div className="relative flex items-center">
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full bg-white border border-border-subtle px-gutter-md py-gutter-md pr-12 font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:ring-0 focus:outline-none transition-colors duration-state-change disabled:opacity-60"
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
          </div>

          {/* Password Requirements Indicator */}
          <div className="flex flex-col gap-gutter-xs py-gutter-xs">
            <ul aria-label="Password requirements" className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <li
                className={`flex items-center gap-gutter-xs font-mono text-mono-sm uppercase tracking-widest ${
                  reqs.hasMinLength ? 'text-primary-text' : 'text-secondary-text'
                }`}
              >
                <span className="material-symbols-outlined icon-thin text-body-md" aria-hidden="true">
                  {reqs.hasMinLength ? 'check_box' : 'check_box_outline_blank'}
                </span>
                <span>8+ CHARS</span>
              </li>
              <li
                className={`flex items-center gap-gutter-xs font-mono text-mono-sm uppercase tracking-widest ${
                  reqs.hasUppercase || reqs.isPassphrase ? 'text-primary-text' : 'text-secondary-text'
                }`}
              >
                <span className="material-symbols-outlined icon-thin text-body-md" aria-hidden="true">
                  {reqs.hasUppercase || reqs.isPassphrase ? 'check_box' : 'check_box_outline_blank'}
                </span>
                <span>1 UPPERCASE</span>
              </li>
              <li
                className={`flex items-center gap-gutter-xs font-mono text-mono-sm uppercase tracking-widest ${
                  reqs.hasNumber || reqs.isPassphrase ? 'text-primary-text' : 'text-secondary-text'
                }`}
              >
                <span className="material-symbols-outlined icon-thin text-body-md" aria-hidden="true">
                  {reqs.hasNumber || reqs.isPassphrase ? 'check_box' : 'check_box_outline_blank'}
                </span>
                <span>1 NUMBER</span>
              </li>
            </ul>
            <p
              className={`font-mono text-mono-sm uppercase tracking-widest ${
                !reqs.withinByteLimit || reqs.isPassphrase ? 'text-primary-text' : 'text-secondary-text'
              }`}
            >
              {!reqs.withinByteLimit
                ? 'EXCEEDS 72-BYTE UTF-8 LIMIT'
                : reqs.isPassphrase
                  ? '12+ CHAR PASSPHRASE ACCEPTED (MAX 72 UTF-8 BYTES)'
                  : 'OR USE A 12+ CHAR PASSPHRASE (MAX 72 UTF-8 BYTES)'}
            </p>
          </div>

          {/* Confirm Password */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="reg-confirm"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            >
              CONFIRM PASSWORD
            </label>
            <div className="relative flex items-center">
              <input
                id="reg-confirm"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                required
                disabled={submitting}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full bg-white border border-border-subtle px-gutter-md py-gutter-md pr-12 font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:ring-0 focus:outline-none transition-colors duration-state-change disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirm}
                className="absolute right-0 top-0 bottom-0 px-gutter-md flex items-center justify-center text-secondary-text hover:text-primary-text transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined icon-thin text-body-lg" aria-hidden="true">
                  {showConfirm ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-85 mt-gutter-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{submitting ? 'CREATING VAULT...' : 'CREATE YOUR VAULT'}</span>
          </button>

          <p className="font-body text-body-md text-secondary-text text-pretty">
            By creating a vault, you agree to the STYLEVAULT{' '}
            <button
              type="button"
              onClick={() => setLegalNotice('StyleVault stores your wardrobe privately in your personal archive.')}
              className="text-primary-text underline"
            >
              Terms of Service
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={() => setLegalNotice('Your garment images are private and delivered via short-lived signed URLs.')}
              className="text-primary-text underline"
            >
              Privacy Policy
            </button>
            .
          </p>

          {legalNotice ? (
            <p className="font-mono text-mono-sm text-secondary-text border-l border-primary-text pl-gutter-sm">
              {legalNotice}
            </p>
          ) : null}
        </form>

        <div className="pt-gutter-lg border-t border-border-subtle flex flex-col gap-gutter-sm">
          <p className="font-body text-body-md text-secondary-text">
            Already have a vault?
            <Link
              to="/login"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs ml-gutter-xs hover:opacity-70 transition-opacity duration-state-change"
            >
              SIGN IN
            </Link>
          </p>
        </div>
      </section>
    </AuthSplitLayout>
  );
}
