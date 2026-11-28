export type UserRole = 'traveler' | 'admin';

export type PersistenceMode = 'mongodb' | 'ephemeral-dev-fallback';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  homeCity: string;
  preferredCurrency: 'INR';
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthSessionData {
  user: AuthUser;
  token: string;
  expiresIn: string;
  persistenceMode: PersistenceMode;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  homeCity?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ApiFieldIssue {
  path?: string;
  message: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiFieldIssue[];

  constructor(
    message: string,
    options: { status?: number; code?: string; details?: ApiFieldIssue[] } = {},
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = options.status ?? 500;
    this.code = options.code ?? 'API_ERROR';
    this.details = options.details ?? [];
  }
}
