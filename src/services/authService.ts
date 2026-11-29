import {
  ApiClientError,
  type ApiFieldIssue,
  type AuthSessionData,
  type AuthUser,
  type LoginInput,
  type PersistenceMode,
  type RegisterInput,
} from '@/src/types/auth';

interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: {
    persistenceMode?: PersistenceMode;
    [key: string]: unknown;
  };
}

interface ApiErrorEnvelope {
  success: false;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

function extractFieldIssues(details: unknown): ApiFieldIssue[] {
  if (!Array.isArray(details)) return [];
  const issues: ApiFieldIssue[] = [];
  for (const item of details) {
    if (item && typeof item === 'object' && 'message' in item) {
      const record = item as { path?: unknown; field?: unknown; message?: unknown };
      if (typeof record.message === 'string') {
        const issuePath =
          typeof record.path === 'string'
            ? record.path
            : typeof record.field === 'string'
              ? record.field
              : undefined;
        issues.push({
          path: issuePath,
          message: record.message,
        });
      }
    }
  }
  return issues;
}

function buildNonJsonErrorMessage(status: number, fallbackErrorMessage: string): string {
  if (status === 504 || status === 408) {
    return 'The itinerary generation request timed out before the server responded. Please try again.';
  }
  if (status === 502 || status === 503) {
    return `The backend itinerary service is temporarily unavailable (HTTP ${status}). Please try again shortly.`;
  }
  if (status === 404) {
    return 'The backend API route was not found (HTTP 404). Make sure the full-stack Express server is running.';
  }
  if (status >= 400) {
    return `${fallbackErrorMessage} (HTTP ${status})`;
  }
  return 'The server returned an unexpected non-JSON response. Ensure the backend API server is running properly.';
}

export async function parseApiResponse<T>(
  response: Response,
  fallbackErrorMessage: string,
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new ApiClientError(buildNonJsonErrorMessage(response.status, fallbackErrorMessage), {
      status: response.status,
      code: response.status === 504 || response.status === 408 ? 'AI_TIMEOUT' : 'INVALID_RESPONSE',
    });
  }

  if (!response.ok) {
    const errBody = json as ApiErrorEnvelope;
    const message = errBody?.error?.message || fallbackErrorMessage;
    const code = errBody?.error?.code || 'REQUEST_FAILED';
    const details = extractFieldIssues(errBody?.error?.details);
    throw new ApiClientError(message, {
      status: response.status,
      code,
      details,
    });
  }

  const okBody = json as ApiSuccessEnvelope<T>;
  if (!okBody || okBody.success !== true || okBody.data === undefined) {
    throw new ApiClientError(fallbackErrorMessage, {
      status: response.status,
      code: 'INVALID_RESPONSE',
    });
  }
  return { data: okBody.data, meta: okBody.meta };
}

export async function registerAccount(input: RegisterInput): Promise<AuthSessionData> {
  let response: Response;
  try {
    response = await fetch('/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        password: input.password,
        ...(input.homeCity?.trim() ? { homeCity: input.homeCity.trim() } : {}),
      }),
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the server right now. Check your connection and try again.',
      { status: 0, code: 'NETWORK_ERROR' },
    );
  }

  const { data, meta } = await parseApiResponse<{
    user: AuthUser;
    token: string;
    expiresIn: string;
  }>(response, 'Registration failed. Please check your details and try again.');

  return {
    user: data.user,
    token: data.token,
    expiresIn: data.expiresIn,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function loginAccount(input: LoginInput): Promise<AuthSessionData> {
  let response: Response;
  try {
    response = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: input.email.trim(),
        password: input.password,
      }),
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the server right now. Check your connection and try again.',
      { status: 0, code: 'NETWORK_ERROR' },
    );
  }

  const { data, meta } = await parseApiResponse<{
    user: AuthUser;
    token: string;
    expiresIn: string;
  }>(response, 'Sign-in failed. Please verify your email and password.');

  return {
    user: data.user,
    token: data.token,
    expiresIn: data.expiresIn,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function fetchCurrentProfile(
  token: string,
): Promise<{ user: AuthUser; persistenceMode: PersistenceMode }> {
  let response: Response;
  try {
    response = await fetch('/api/v1/auth/me', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new ApiClientError('Unable to verify your session right now.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  const { data, meta } = await parseApiResponse<{ user: AuthUser }>(
    response,
    'Could not load your account profile.',
  );

  return {
    user: data.user,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function logoutAccount(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/v1/auth/logout', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Clearing client-side session memory always succeeds even if the network call fails.
  }
}
