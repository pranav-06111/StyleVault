import {
  getPasswordRequirements,
  isValidEmail,
} from '../auth/authValidation.js';

export function getInitials(name = '') {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'SV';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function formatMemberSince(createdAt) {
  if (!createdAt) return '—';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '—';
  return date
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    .toUpperCase();
}

export function validateProfileDetails({
  name,
  email,
  currentEmail = '',
  currentPassword = '',
}) {
  const errors = {};
  const trimmedName = (name || '').trim();
  const normalizedEmail = (email || '').trim().toLowerCase();
  const normalizedCurrentEmail = (currentEmail || '').trim().toLowerCase();

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    errors.name = 'Full name must be between 2 and 100 characters.';
  }

  if (!isValidEmail(normalizedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const isEmailChanging = Boolean(
    normalizedCurrentEmail && normalizedEmail !== normalizedCurrentEmail
  );
  if (isEmailChanging && !currentPassword) {
    errors.currentPassword =
      'Current password is required to change your email address.';
  }

  return errors;
}

export function validatePasswordChange({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const errors = {};

  if (!currentPassword) {
    errors.currentPassword = 'Current password is required.';
  }

  const reqs = getPasswordRequirements(newPassword || '');
  if (!reqs.withinByteLimit) {
    errors.newPassword = 'Password must not exceed 72 bytes.';
  } else if (
    !reqs.hasMinLength ||
    !(reqs.isPassphrase || (reqs.hasUppercase && reqs.hasNumber))
  ) {
    errors.newPassword =
      'Use at least 12 characters for a passphrase, or 8+ characters with an uppercase letter and a number.';
  } else if (currentPassword && newPassword === currentPassword) {
    errors.newPassword = 'New password must be different from current password.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Password confirmation is required.';
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function mapProfileApiError(err, fallback = 'Unable to update settings right now.') {
  const status = err?.statusCode ?? 0;
  const code = err?.code || '';
  const fieldErrors = {};

  if (Array.isArray(err?.details)) {
    for (const detail of err.details) {
      const path = detail?.field || detail?.path;
      const msg = detail?.message;
      if (path && msg) {
        fieldErrors[String(path).replace(/^body\./, '')] = msg;
      }
    }
  }

  if (status === 409 || code === 'EMAIL_EXISTS') {
    fieldErrors.email = 'An account with this email already exists.';
    return {
      message: 'An account with this email already exists.',
      fieldErrors,
    };
  }

  if (status === 401 && code === 'INVALID_CREDENTIALS') {
    fieldErrors.currentPassword = err.message || 'Current password is incorrect.';
    return {
      message: err.message || 'Current password is incorrect.',
      fieldErrors,
    };
  }

  if (status === 429 || code === 'TOO_MANY_REQUESTS') {
    return {
      message: 'Too many requests. Please wait a moment and try again.',
      fieldErrors,
    };
  }

  if (status === 503 || code === 'DATABASE_UNAVAILABLE') {
    return {
      message: 'Service is temporarily unavailable. Please try again shortly.',
      fieldErrors,
    };
  }

  if (status === 0 || code === 'NETWORK_ERROR' || code === 'REQUEST_TIMEOUT') {
    return {
      message: 'Network error. Please check your connection and try again.',
      fieldErrors,
    };
  }

  return {
    message: err?.message || fallback,
    fieldErrors,
  };
}
