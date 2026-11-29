import crypto from 'node:crypto';
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_URL: z.string().trim().optional().default(''),
  MONGODB_URI: z.string().trim().optional().default(''),
  MONGODB_DB_NAME: z.string().trim().optional().default('odisha_explorer'),
  CORS_ORIGINS: z.string().trim().optional().default(''),
  REQUEST_BODY_LIMIT: z.string().trim().default('100kb'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(120),
  AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(25),
  AI_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(15),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(45000),
  LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
  ALLOW_SEED_FALLBACK: z.enum(['true', 'false']).optional().default('true'),
  // Server-only auth settings (JWT secret falls back to ephemeral CSPRNG bytes in memory)
  JWT_SECRET: z.string().trim().optional().default(''),
  JWT_EXPIRES_IN: z.string().trim().default('7d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(14).optional(),
  // Kept strictly server-side; never serialized or exposed to browser clients
  GEMINI_API_KEY: z.string().trim().optional().default(''),
  GEMINI_MODEL: z.string().trim().optional().default('gemini-4-hydrogen'),
  // Phase 8: Server-side external weather & maps configuration
  GOOGLE_MAPS_API_KEY: z.string().trim().optional().default(''),
  WEATHER_API_KEY: z.string().trim().optional().default(''),
  OPENWEATHER_API_KEY: z.string().trim().optional().default(''),
  WEATHER_PROVIDER: z.enum(['auto', 'google-weather', 'openweather']).optional().default('auto'),
  EXTERNAL_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(8000),
  EXTERNAL_API_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).default(40),
});

// Ephemeral in-memory signing secret fallback when JWT_SECRET is not provided in env
const EPHEMERAL_RUNTIME_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export interface AppConfig {
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly isProduction: boolean;
  readonly isTest: boolean;
  readonly port: number;
  readonly appUrl: string;
  readonly mongodbUri: string;
  readonly mongodbDbName: string;
  readonly corsAllowedOrigins: string[];
  readonly requestBodyLimit: string;
  readonly rateLimitWindowMs: number;
  readonly rateLimitMaxRequests: number;
  readonly authRateLimitMaxRequests: number;
  readonly aiRateLimitMaxRequests: number;
  readonly aiTimeoutMs: number;
  readonly logLevel: 'silent' | 'error' | 'warn' | 'info' | 'debug';
  readonly allowSeedFallback: boolean;
  readonly jwtSecret: string;
  readonly jwtExpiresIn: string;
  readonly bcryptSaltRounds: number;
  readonly geminiApiKey: string;
  readonly geminiModel: string;
  readonly hasGeminiApiKey: boolean;
  readonly googleMapsServerApiKey: string;
  readonly weatherApiKey: string;
  readonly openWeatherApiKey: string;
  readonly weatherProvider: 'auto' | 'google-weather' | 'openweather';
  readonly externalApiTimeoutMs: number;
  readonly externalApiRateLimitMaxRequests: number;
}

function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeEnvSource(source: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const normalized: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(source)) {
    normalized[key] = typeof value === 'string' ? stripWrappingQuotes(value) : value;
  }
  return normalized;
}

function parseOriginList(rawCorsOrigins: string, appUrl: string, port: number): string[] {
  const origins = new Set<string>();

  if (appUrl) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed optional APP_URL placeholder values
    }
  }

  for (const entry of rawCorsOrigins.split(',')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed origin entries
    }
  }

  // Safe local development origins
  origins.add(`http://localhost:${port}`);
  origins.add(`http://127.0.0.1:${port}`);

  return Array.from(origins);
}

function cleanPlaceholderSecret(raw: string, placeholders: string[]): string {
  const trimmed = stripWrappingQuotes(raw);
  if (!trimmed) return '';
  for (const marker of placeholders) {
    if (trimmed === marker || trimmed.includes(marker)) {
      return '';
    }
  }
  return trimmed;
}

export function loadConfig(source: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(normalizeEnvSource(source));

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }

  const env = parsed.data;
  const mongodbUri = cleanPlaceholderSecret(env.MONGODB_URI, ['YOUR_MONGODB']);
  const geminiApiKey = cleanPlaceholderSecret(env.GEMINI_API_KEY, [
    'MY_GEMINI_API_KEY',
    'YOUR_GEMINI_API_KEY',
  ]);
  const hasGeminiApiKey = Boolean(geminiApiKey);
  const geminiModel = stripWrappingQuotes(env.GEMINI_MODEL) || 'gemini-4-hydrogen';

  const googleMapsServerApiKey = cleanPlaceholderSecret(env.GOOGLE_MAPS_API_KEY, [
    'YOUR_GOOGLE_MAPS_API_KEY',
    'REPLACE_WITH',
  ]);
  const weatherApiKey = cleanPlaceholderSecret(env.WEATHER_API_KEY, [
    'YOUR_WEATHER_API_KEY',
    'REPLACE_WITH',
  ]);
  const openWeatherApiKey = cleanPlaceholderSecret(env.OPENWEATHER_API_KEY, [
    'YOUR_OPENWEATHER_API_KEY',
    'REPLACE_WITH',
  ]);

  const configuredJwtSecret =
    env.JWT_SECRET && env.JWT_SECRET.length >= 16 && !env.JWT_SECRET.includes('YOUR_JWT')
      ? env.JWT_SECRET
      : EPHEMERAL_RUNTIME_JWT_SECRET;

  const bcryptSaltRounds = env.BCRYPT_SALT_ROUNDS ?? (env.NODE_ENV === 'test' ? 8 : 12);

  return Object.freeze({
    nodeEnv: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    port: env.PORT,
    appUrl: env.APP_URL,
    mongodbUri,
    mongodbDbName: env.MONGODB_DB_NAME,
    corsAllowedOrigins: parseOriginList(env.CORS_ORIGINS, env.APP_URL, env.PORT),
    requestBodyLimit: env.REQUEST_BODY_LIMIT,
    rateLimitWindowMs: env.RATE_LIMIT_WINDOW_MS,
    rateLimitMaxRequests: env.RATE_LIMIT_MAX_REQUESTS,
    authRateLimitMaxRequests: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
    aiRateLimitMaxRequests: env.AI_RATE_LIMIT_MAX_REQUESTS,
    aiTimeoutMs: env.AI_TIMEOUT_MS,
    logLevel: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    allowSeedFallback: env.ALLOW_SEED_FALLBACK === 'true',
    jwtSecret: configuredJwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    bcryptSaltRounds,
    geminiApiKey,
    geminiModel,
    hasGeminiApiKey,
    googleMapsServerApiKey,
    weatherApiKey,
    openWeatherApiKey,
    weatherProvider: env.WEATHER_PROVIDER,
    externalApiTimeoutMs: env.EXTERNAL_API_TIMEOUT_MS,
    externalApiRateLimitMaxRequests: env.EXTERNAL_API_RATE_LIMIT_MAX_REQUESTS,
  });
}

export const config: AppConfig = loadConfig();
