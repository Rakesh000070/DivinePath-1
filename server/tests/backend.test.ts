import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.ts';
import { loadConfig, type AppConfig } from '../config/env.ts';
import { SEED_DESTINATIONS } from '../data/seedDestinationsData.ts';
import { DestinationModel, ItineraryModel, UserModel } from '../models/index.ts';
import { seedDestinations } from '../scripts/seedDestinations.ts';
import { containsMongoOperatorKey, escapeRegex, normalizeRequestId } from '../utils/sanitize.ts';

function buildTestConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  const base = loadConfig({
    NODE_ENV: 'test',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    CORS_ORIGINS: 'http://localhost:3000,https://allowed.odishaexplorer.test',
    REQUEST_BODY_LIMIT: '100kb',
    RATE_LIMIT_WINDOW_MS: '60000',
    RATE_LIMIT_MAX_REQUESTS: '100',
    ALLOW_SEED_FALLBACK: 'true',
  });
  return Object.freeze({ ...base, ...overrides });
}

describe('Configuration and security utilities', () => {
  it('loads validated defaults and ignores placeholder secrets', () => {
    const cfg = loadConfig({
      NODE_ENV: 'development',
      PORT: '3000',
      MONGODB_URI: 'mongodb+srv://YOUR_MONGODB_USERNAME:pass@cluster.mongodb.net/db',
      GEMINI_API_KEY: 'MY_GEMINI_API_KEY',
    });

    assert.equal(cfg.port, 3000);
    assert.equal(cfg.mongodbUri, '');
    assert.equal(cfg.hasGeminiApiKey, false);
    assert.ok(cfg.corsAllowedOrigins.includes('http://localhost:3000'));
  });

  it('rejects invalid environment values cleanly', () => {
    assert.throws(() => {
      loadConfig({ PORT: '999999' });
    }, /Invalid server environment configuration/);
  });

  it('escapes regex metacharacters and detects MongoDB operator keys', () => {
    assert.equal(escapeRegex('puri.*(beach)+?'), 'puri\\.\\*\\(beach\\)\\+\\?');
    assert.equal(containsMongoOperatorKey({ filter: { $gt: '' } }), true);
    assert.equal(containsMongoOperatorKey({ 'nested.path': 'x' }), true);
    assert.equal(containsMongoOperatorKey({ search: 'konark', page: 1 }), false);
  });

  it('normalizes safe X-Request-Id headers and regenerates unsafe values', () => {
    assert.equal(normalizeRequestId('req_abc-1234'), 'req_abc-1234');
    const regenerated = normalizeRequestId('bad header with spaces <script>');
    assert.notEqual(regenerated, 'bad header with spaces <script>');
    assert.match(regenerated, /^[0-9a-f-]{36}$/i);
  });
});

describe('Mongoose models, validation, and indexes', () => {
  it('validates UserModel, strips passwordHash in JSON, and defines indexes', async () => {
    const validUser = new UserModel({
      email: 'Traveler@Example.com',
      passwordHash: 'scrypt$salt$0123456789abcdef0123456789abcdef',
      fullName: 'Asha Mohanty',
      homeCity: 'Bhubaneswar',
    });
    await validUser.validate();
    assert.equal(validUser.email, 'traveler@example.com');

    const serialized = validUser.toJSON() as unknown as Record<string, unknown>;
    assert.equal(serialized.passwordHash, undefined);
    assert.equal(typeof serialized.id, 'string');

    const invalidUser = new UserModel({
      email: 'not-an-email',
      passwordHash: 'short',
      fullName: 'A',
    });
    await assert.rejects(() => invalidUser.validate(), mongoose.Error.ValidationError);

    const indexes = UserModel.schema.indexes();
    assert.ok(indexes.some(([fields]) => fields.email === 1));
    assert.ok(indexes.some(([fields]) => fields.role === 1 && fields.isActive === 1));
  });

  it('validates all 12 seed destinations and enforces DestinationModel constraints & indexes', async () => {
    const dryRunResult = await seedDestinations({ dryRun: true });
    assert.equal(dryRunResult.dryRun, true);
    assert.equal(dryRunResult.validatedCount, 12);

    const invalidDestination = new DestinationModel({
      ...SEED_DESTINATIONS[0],
      slug: 'Invalid Slug!',
      suggestedDaysMin: 4,
      suggestedDaysMax: 2,
      attractions: [],
    });
    await assert.rejects(() => invalidDestination.validate(), mongoose.Error.ValidationError);

    const indexes = DestinationModel.schema.indexes();
    assert.ok(indexes.some(([fields]) => fields.slug === 1));
    assert.ok(
      indexes.some(
        ([fields]) =>
          fields.category === 1 && fields.regionSlug === 1 && fields.budgetTier === 1,
      ),
    );
    assert.ok(indexes.some(([, options]) => options?.name === 'destination_text_search'));
  });

  it('validates ItineraryModel constraints and defines query indexes', async () => {
    const validItinerary = new ItineraryModel({
      title: 'Golden Triangle & Chilika Loop',
      startingCity: 'Bhubaneswar',
      destinationSlugs: ['puri', 'konark', 'chilika-lake'],
      timingMode: 'dates',
      startDate: new Date('2026-12-10T00:00:00Z'),
      endDate: new Date('2026-12-14T00:00:00Z'),
      durationDays: 5,
      travelers: { adults: 2, children: 1 },
      budget: {
        amountInr: 35000,
        scope: 'group',
        includesTravelToOdisha: false,
        flexibility: 'moderate',
        accommodationTier: 'standard',
        priorityBalance: 'balanced',
      },
      transportation: {
        mode: 'private-cab',
        costBasis: 'estimated',
      },
      style: {
        interests: ['temples-pilgrimage', 'beaches', 'local-food'],
        travelCompanion: 'family',
        travelPace: 'balanced',
      },
    });
    await validItinerary.validate();

    const invalidItinerary = new ItineraryModel({
      title: 'Hi',
      startingCity: 'B',
      timingMode: 'dates',
      startDate: new Date('2026-12-15T00:00:00Z'),
      endDate: new Date('2026-12-10T00:00:00Z'),
      durationDays: 45,
      travelers: { adults: 0, children: -1 },
      budget: {
        amountInr: 200,
        scope: 'group',
        includesTravelToOdisha: false,
        flexibility: 'moderate',
        accommodationTier: 'standard',
        priorityBalance: 'balanced',
      },
      transportation: {
        mode: 'private-cab',
        costBasis: 'estimated',
      },
      style: {
        interests: [],
        travelCompanion: 'family',
        travelPace: 'balanced',
      },
    });
    await assert.rejects(() => invalidItinerary.validate(), mongoose.Error.ValidationError);

    const indexes = ItineraryModel.schema.indexes();
    assert.ok(indexes.some(([fields]) => fields.userId === 1 && fields.createdAt === -1));
    assert.ok(indexes.some(([fields]) => fields.destinationSlugs === 1));
  });
});

describe('Express /api/v1 endpoints and middleware', () => {
  const app = createApp({ config: buildTestConfig() });

  it('serves API root metadata and liveness health check with security headers', async () => {
    const rootRes = await request(app).get('/api/v1');
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.body.success, true);
    assert.equal(rootRes.body.data.version, 'v1');

    const healthRes = await request(app)
      .get('/api/v1/health')
      .set('X-Request-Id', 'test-health-001');

    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.success, true);
    assert.equal(healthRes.body.data.status, 'ok');
    assert.equal(healthRes.headers['x-request-id'], 'test-health-001');
    assert.equal(healthRes.headers['x-content-type-options'], 'nosniff');
    assert.equal(healthRes.headers['x-powered-by'], undefined);
  });

  it('reports truthful degraded readiness (503) when MongoDB is not configured', async () => {
    const res = await request(app).get('/api/v1/ready');
    assert.equal(res.status, 503);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'degraded');
    assert.equal(res.body.data.database.status, 'not_configured');
  });

  it('lists, searches, filters, sorts, and paginates destinations', async () => {
    const allRes = await request(app).get('/api/v1/destinations');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.success, true);
    assert.equal(allRes.body.data.length, 12);
    assert.equal(allRes.body.meta.totalCount, 12);
    assert.equal(allRes.body.meta.dataSource, 'seed-fallback');
    assert.equal(allRes.body.meta.databaseConnected, false);

    const searchRes = await request(app).get('/api/v1/destinations?q=filigree');
    assert.equal(searchRes.status, 200);
    assert.deepEqual(
      searchRes.body.data.map((d: { slug: string }) => d.slug),
      ['cuttack'],
    );

    const filterRes = await request(app).get(
      '/api/v1/destinations?category=heritage-architecture&region=central-odisha',
    );
    assert.equal(filterRes.status, 200);
    assert.equal(filterRes.body.data.length, 3);

    const budgetRes = await request(app).get('/api/v1/destinations?budget=comfort-resort');
    assert.equal(budgetRes.status, 200);
    assert.deepEqual(
      budgetRes.body.data.map((d: { slug: string }) => d.slug),
      ['gopalpur-beach'],
    );

    const pagedRes = await request(app).get('/api/v1/destinations?sort=name-asc&page=1&limit=3');
    assert.equal(pagedRes.status, 200);
    assert.equal(pagedRes.body.data.length, 3);
    assert.equal(pagedRes.body.data[0].name, 'Bhubaneswar');
    assert.equal(pagedRes.body.meta.totalPages, 4);
  });

  it('retrieves single destination by slug, resolves legacy aliases, and handles 404/400', async () => {
    const detailRes = await request(app).get('/api/v1/destinations/konark');
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.destination.slug, 'konark');
    assert.equal(detailRes.body.data.resolvedFromAlias, false);
    assert.ok(detailRes.body.data.nearbyDestinations.length > 0);

    const aliasRes = await request(app).get('/api/v1/destinations/puri-jagannath-temple');
    assert.equal(aliasRes.status, 200);
    assert.equal(aliasRes.body.data.destination.slug, 'puri');
    assert.equal(aliasRes.body.data.resolvedFromAlias, true);

    const notFoundRes = await request(app).get('/api/v1/destinations/unknown-town');
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.success, false);
    assert.equal(notFoundRes.body.error.code, 'NOT_FOUND');

    const badSlugRes = await request(app).get('/api/v1/destinations/INVALID_SLUG!');
    assert.equal(badSlugRes.status, 400);
    assert.equal(badSlugRes.body.error.code, 'VALIDATION_ERROR');
  });

  it('validates query parameters strictly and returns structured 404 for unknown API paths', async () => {
    const invalidCategory = await request(app).get('/api/v1/destinations?category=not-real');
    assert.equal(invalidCategory.status, 400);
    assert.equal(invalidCategory.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(invalidCategory.body.error.details));

    const extraParam = await request(app).get('/api/v1/destinations?unexpected=1');
    assert.equal(extraParam.status, 400);
    assert.equal(extraParam.body.error.code, 'VALIDATION_ERROR');

    const unknownPath = await request(app).get('/api/v1/does-not-exist');
    assert.equal(unknownPath.status, 404);
    assert.equal(unknownPath.body.error.code, 'API_ROUTE_NOT_FOUND');
  });

  it('returns 503 when strict DB mode is enabled and MongoDB is not connected', async () => {
    const strictApp = createApp({ config: buildTestConfig({ allowSeedFallback: false }) });
    const res = await request(strictApp).get('/api/v1/destinations');
    assert.equal(res.status, 503);
    assert.equal(res.body.error.code, 'SERVICE_UNAVAILABLE');
  });

  it('enforces CORS allowlist, rate limiting, body size limits, JSON errors, and NoSQL operator rejection', async () => {
    // Allowed CORS origin
    const allowedCors = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://allowed.odishaexplorer.test');
    assert.equal(allowedCors.status, 200);
    assert.equal(
      allowedCors.headers['access-control-allow-origin'],
      'https://allowed.odishaexplorer.test',
    );

    // Disallowed CORS origin
    const blockedCors = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://untrusted.example.com');
    assert.equal(blockedCors.status, 403);
    assert.equal(blockedCors.body.error.code, 'CORS_ORIGIN_DENIED');

    // Rate limiting
    const limitedApp = createApp({
      config: buildTestConfig({ rateLimitMaxRequests: 2, rateLimitWindowMs: 60000 }),
    });
    assert.equal((await request(limitedApp).get('/api/v1/health')).status, 200);
    assert.equal((await request(limitedApp).get('/api/v1/health')).status, 200);
    const thirdRes = await request(limitedApp).get('/api/v1/health');
    assert.equal(thirdRes.status, 429);
    assert.equal(thirdRes.body.error.code, 'RATE_LIMIT_EXCEEDED');

    // Body size limit & malformed JSON & NoSQL operator filtering
    const tinyBodyCfg = buildTestConfig({ requestBodyLimit: '1kb' });
    const bodyTestApp = createApp({
      config: tinyBodyCfg,
      attachApiNotFound: false,
      attachErrorHandler: false,
    });
    bodyTestApp.post('/api/v1/echo', (req, res) => {
      res.json({ success: true, data: req.body });
    });
    // Mount final error handler
    const { createErrorHandler } = await import('../middleware/errorHandler.ts');
    bodyTestApp.use(createErrorHandler(tinyBodyCfg));

    const oversized = await request(bodyTestApp)
      .post('/api/v1/echo')
      .send({ note: 'x'.repeat(2048) });
    assert.equal(oversized.status, 413);
    assert.equal(oversized.body.error.code, 'PAYLOAD_TOO_LARGE');

    const badJson = await request(bodyTestApp)
      .post('/api/v1/echo')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.error.code, 'INVALID_JSON');

    const noSqlInjection = await request(bodyTestApp)
      .post('/api/v1/echo')
      .send({ filter: { $gt: '' } });
    assert.equal(noSqlInjection.status, 400);
    assert.equal(noSqlInjection.body.error.code, 'BAD_REQUEST');

    // Ensure express import used cleanly
    assert.ok(typeof express === 'function');
  });
});
