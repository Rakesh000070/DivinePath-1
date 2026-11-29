import crypto from 'node:crypto';

/**
 * Escapes special regular-expression characters before constructing a MongoDB
 * `$regex` query so untrusted user search strings cannot trigger regex injection
 * or catastrophic backtracking.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes an incoming X-Request-Id header or generates a fresh UUID so logs
 * and API responses have clean, safe correlation identifiers.
 */
export function normalizeRequestId(rawHeader: string | string[] | undefined): string {
  const value = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^[a-zA-Z0-9_-]{4,64}$/.test(trimmed)) {
      return trimmed;
    }
  }
  return crypto.randomUUID();
}

/**
 * Recursively strips keys starting with `$` or containing `.` from untrusted
 * objects as defense-in-depth against MongoDB operator injection.
 */
export function containsMongoOperatorKey(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsMongoOperatorKey(item));
  }
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.')) {
      return true;
    }
    if (containsMongoOperatorKey(nested)) {
      return true;
    }
  }
  return false;
}

/**
 * Redacts potential API keys, bearer tokens, and database credentials from
 * diagnostic log strings so backend logs never expose secrets.
 */
export function redactSecretsForLog(input: string, maxLength = 300): string {
  const sanitized = input
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_API_KEY]')
    .replace(/\bAQ\.[0-9A-Za-z._-]{15,}/g, '[REDACTED_API_KEY]')
    .replace(/(key|api[_-]?key|token|secret|password)=([^&\s"']+)/gi, '$1=[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"']+/gi, 'mongodb://[REDACTED]')
    .replace(/[\r\n]+/g, ' ')
    .trim();

  if (sanitized.length <= maxLength) {
    return sanitized;
  }
  return `${sanitized.slice(0, maxLength)}...`;
}

