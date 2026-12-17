const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

export function isValidEmail(email) {
  const trimmed = (email || '').trim();
  return Boolean(trimmed && trimmed.length <= 255 && EMAIL_PATTERN.test(trimmed));
}

export function validateLoginFields({ email, password }) {
  const fieldErrors = {};
  const trimmedEmail = (email || '').trim();

  if (!isValidEmail(trimmedEmail)) {
    fieldErrors.email = 'ENTER A VALID EMAIL ADDRESS.';
  }

  if (!password) {
    fieldErrors.password = 'ENTER YOUR PASSWORD.';
  } else if (getUtf8ByteLength(password) > 72) {
    fieldErrors.password = 'PASSWORD MUST NOT EXCEED 72 BYTES.';
  }

  return fieldErrors;
}

export function getPasswordRequirements(password = '') {
  return {
    hasMinLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    isPassphrase: password.length >= 12,
    withinByteLimit: getUtf8ByteLength(password) <= 72,
  };
}

export function validateRegisterFields({ name, email, password, confirmPassword }) {
  const trimmedName = (name || '').trim();
  const trimmedEmail = (email || '').trim();

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    return 'Full name must be between 2 and 100 characters.';
  }

  if (!isValidEmail(trimmedEmail)) {
    return 'Please enter a valid email address.';
  }

  const reqs = getPasswordRequirements(password);
  if (!reqs.withinByteLimit) {
    return 'Password must not exceed 72 bytes.';
  }

  const meetsStrength =
    reqs.isPassphrase || (reqs.hasMinLength && reqs.hasUppercase && reqs.hasNumber);

  if (!reqs.hasMinLength || !meetsStrength) {
    return 'Use at least 12 characters for a passphrase, or 8+ characters with an uppercase letter and a number.';
  }

  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }

  return null;
}

export function getSafeRedirectPath(from, fallback = '/dashboard') {
  const pathname = typeof from === 'string' ? from : from?.pathname;
  if (!pathname || typeof pathname !== 'string') {
    return fallback;
  }
  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    return fallback;
  }
  if (pathname === '/login' || pathname === '/register') {
    return fallback;
  }
  const search = typeof from?.search === 'string' ? from.search : '';
  return `${pathname}${search}`;
}
