import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import type { AppConfig } from '../config/env.ts';
import type { UserRole } from '../models/User.model.ts';
import { UnauthorizedError } from './AppError.ts';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

const JWT_ISSUER = 'odisha-explorer-api';
const JWT_AUDIENCE = 'odisha-explorer-client';

export function signAccessToken(
  payload: AccessTokenPayload,
  cfg: Pick<AppConfig, 'jwtSecret' | 'jwtExpiresIn'>,
): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: cfg.jwtExpiresIn as SignOptions['expiresIn'],
  };

  return jwt.sign(
    {
      email: payload.email,
      role: payload.role,
    },
    cfg.jwtSecret,
    {
      ...options,
      subject: payload.sub,
    },
  );
}

export function verifyAccessToken(
  token: string,
  cfg: Pick<AppConfig, 'jwtSecret'>,
): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, cfg.jwtSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as JwtPayload;

    if (
      typeof decoded.sub !== 'string' ||
      !decoded.sub ||
      typeof decoded.email !== 'string' ||
      (decoded.role !== 'traveler' && decoded.role !== 'admin')
    ) {
      throw new UnauthorizedError('Authentication token payload is invalid.', 'INVALID_TOKEN');
    }

    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      throw err;
    }
    if (err instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError(
        'Your session has expired. Please sign in again.',
        'TOKEN_EXPIRED',
      );
    }
    throw new UnauthorizedError('Invalid or malformed authentication token.', 'INVALID_TOKEN');
  }
}
