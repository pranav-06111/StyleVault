const REDACTION_PATTERNS = [
  [/postgres(?:ql)?:\/\/[^\s'"]+/gi, '[REDACTED_DATABASE_URL]'],
  [/cloudinary:\/\/[^\s'"]+/gi, '[REDACTED_CLOUDINARY_URL]'],
  [/(access_token|refresh_token|csrf_token)=[^;\s]+/gi, '$1=[REDACTED]'],
  [/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]'],
  [
    /("?(?:password|currentPassword|newPassword|jwtAccessSecret|secret|api_secret|api_key|CLOUDINARY_API_SECRET|CLOUDINARY_API_KEY)"?\s*[:=]\s*)"?[^"\s,}]+"?/gi,
    '$1"[REDACTED]"',
  ],
];

/**
 * Redacts connection strings, tokens, cookies, and passwords from log strings.
 */
export function redactSensitive(value) {
  if (typeof value !== 'string') {
    return '';
  }
  let output = value;
  for (const [pattern, replacement] of REDACTION_PATTERNS) {
    output = output.replace(pattern, replacement);
  }
  return output;
}
