import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../app.ts';
import { loadConfig } from '../config/env.ts';
import { EphemeralAuthItineraryStore } from '../repositories/memoryStore.ts';

function buildTestHarness() {
  const testConfig = loadConfig({
    NODE_ENV: 'test',
    PORT: '3000',
    LOG_LEVEL: 'silent',
    ALLOW_SEED_FALLBACK: 'true',
    RATE_LIMIT_MAX_REQUESTS: '500',
    AUTH_RATE_LIMIT_MAX_REQUESTS: '500',
    JWT_SECRET: 'test-only-signing-secret-for-odisha-explorer-phase-6-suite',
    JWT_EXPIRES_IN: '1h',
  });
  const store = new EphemeralAuthItineraryStore();
  const app = createApp({ config: testConfig, store });
  return { app, store, testConfig };
}

function sampleItineraryBody(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Golden Triangle & Chilika Autumn Escape',
    status: 'planned',
    startingCity: 'Bhubaneswar',
    destinationSlugs: ['puri', 'konark', 'chilika-lake'],
    customDestinationNotes: 'Morning boat ride from Satapada',
    timingMode: 'duration',
    durationDays: 5,
    travelers: {
      adults: 2,
      children: 1,
    },
    budget: {
      amountInr: 45000,
      scope: 'group',
      includesTravelToOdisha: false,
      flexibility: 'moderate',
      accommodationTier: 'standard',
      priorityBalance: 'balanced',
    },
    transportation: {
      mode: 'private-cab',
      costBasis: 'estimated',
      notes: 'Prefer daytime highway transfers',
    },
    style: {
      interests: ['temples-pilgrimage', 'beaches', 'local-food'],
      travelCompanion: 'family',
      travelPace: 'balanced',
      dietaryRequirements: 'Vegetarian meals preferred',
      accessibilityRequirements: 'Minimal steep climbs',
    },
    ...overrides,
  };
}

describe('Phase 6 — Authentication, JWT Protection, and Saved Itineraries', () => {
  it('allows public destination exploration without any authentication token', async () => {
    const { app } = buildTestHarness();

    const listRes = await request(app).get('/api/v1/destinations');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.success, true);
    assert.ok(Array.isArray(listRes.body.data));
    assert.ok(listRes.body.data.length >= 12);

    const detailRes = await request(app).get('/api/v1/destinations/puri');
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.destination.slug, 'puri');
  });

  it('validates registration inputs and rejects weak passwords or invalid emails', async () => {
    const { app } = buildTestHarness();

    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.error.details));
    assert.ok(res.body.error.details.length >= 2);
  });

  it('registers a user with bcrypt password hashing, never exposes passwordHash, and rejects duplicate emails', async () => {
    const { app, store } = buildTestHarness();
    const rawPassword = 'OdishaTrip2026!';

    const regRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Ananya Mohanty',
      email: 'Ananya@Example.com',
      password: rawPassword,
      homeCity: 'Bhubaneswar',
    });

    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.success, true);
    assert.equal(regRes.body.data.user.email, 'ananya@example.com');
    assert.equal(regRes.body.data.user.fullName, 'Ananya Mohanty');
    assert.equal(regRes.body.data.user.homeCity, 'Bhubaneswar');
    assert.ok(typeof regRes.body.data.token === 'string' && regRes.body.data.token.length > 20);

    // Ensure password hash is never returned in API payload
    assert.equal('passwordHash' in regRes.body.data.user, false);
    assert.equal('password' in regRes.body.data.user, false);

    // Verify stored record contains a real bcrypt hash, never plaintext
    const storedUser = store.users.get(regRes.body.data.user.id);
    assert.ok(storedUser);
    assert.notEqual(storedUser.passwordHash, rawPassword);
    assert.match(storedUser.passwordHash, /^\$2[aby]\$/);
    assert.equal(await bcrypt.compare(rawPassword, storedUser.passwordHash), true);

    // Duplicate email must fail with 409 Conflict
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate User',
      email: 'ananya@example.com',
      password: 'AnotherPassword1!',
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.error.code, 'CONFLICT');
  });

  it('authenticates valid logins and rejects invalid password or unknown email cleanly', async () => {
    const { app } = buildTestHarness();

    await request(app).post('/api/v1/auth/register').send({
      fullName: 'Rohan Patnaik',
      email: 'rohan@example.com',
      password: 'KonarkSun99',
    });

    const loginOk = await request(app).post('/api/v1/auth/login').send({
      email: 'rohan@example.com',
      password: 'KonarkSun99',
    });
    assert.equal(loginOk.status, 200);
    assert.equal(loginOk.body.success, true);
    assert.equal(loginOk.body.data.user.email, 'rohan@example.com');
    assert.equal('passwordHash' in loginOk.body.data.user, false);
    assert.ok(typeof loginOk.body.data.token === 'string');

    const badPass = await request(app).post('/api/v1/auth/login').send({
      email: 'rohan@example.com',
      password: 'WrongPassword99',
    });
    assert.equal(badPass.status, 401);
    assert.equal(badPass.body.error.code, 'INVALID_CREDENTIALS');

    const unknownEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'KonarkSun99',
    });
    assert.equal(unknownEmail.status, 401);
    assert.equal(unknownEmail.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('protects /auth/me and /itineraries against missing, tampered, and expired JWTs', async () => {
    const { app, testConfig } = buildTestHarness();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Meera Das',
      email: 'meera@example.com',
      password: 'ChilikaLake77',
    });
    const validToken = regRes.body.data.token as string;
    const userId = regRes.body.data.user.id as string;

    // Missing token
    const noTokenMe = await request(app).get('/api/v1/auth/me');
    assert.equal(noTokenMe.status, 401);
    assert.equal(noTokenMe.body.error.code, 'MISSING_TOKEN');

    const noTokenTrips = await request(app).get('/api/v1/itineraries');
    assert.equal(noTokenTrips.status, 401);

    // Tampered token
    const tamperedToken = `${validToken.slice(0, -4)}XXXX`;
    const tamperedRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tamperedToken}`);
    assert.equal(tamperedRes.status, 401);
    assert.equal(tamperedRes.body.error.code, 'INVALID_TOKEN');

    // Expired token
    const expiredToken = jwt.sign(
      { sub: userId, email: 'meera@example.com', role: 'traveler' },
      testConfig.jwtSecret,
      {
        algorithm: 'HS256',
        expiresIn: -10,
        issuer: 'odisha-explorer-ai',
        audience: 'odisha-explorer-web',
      },
    );
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.body.error.code, 'TOKEN_EXPIRED');

    // Valid token returns current user without passwordHash
    const okMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${validToken}`);
    assert.equal(okMe.status, 200);
    assert.equal(okMe.body.data.user.id, userId);
    assert.equal(okMe.body.data.user.email, 'meera@example.com');
    assert.equal('passwordHash' in okMe.body.data.user, false);
  });

  it('supports create, list, open, edit, duplicate, and delete for the authenticated owner and rejects spoofed userId fields', async () => {
    const { app } = buildTestHarness();

    const regA = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Traveler Alpha',
      email: 'alpha@example.com',
      password: 'AlphaPassword1',
    });
    const tokenA = regA.body.data.token as string;
    const userAId = regA.body.data.user.id as string;

    // Client-supplied userId must be rejected by strict schema validation
    const spoofedRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleItineraryBody({ userId: '507f1f77bcf86cd799439011' }));
    assert.equal(spoofedRes.status, 400);
    assert.equal(spoofedRes.body.error.code, 'VALIDATION_ERROR');

    // Create itinerary
    const createRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleItineraryBody());
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.userId, userAId);
    const tripId = createRes.body.data.id as string;

    // List itineraries
    const listRes = await request(app)
      .get('/api/v1/itineraries')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);
    assert.equal(listRes.body.data[0].id, tripId);

    // Get single itinerary
    const getRes = await request(app)
      .get(`/api/v1/itineraries/${tripId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.title, 'Golden Triangle & Chilika Autumn Escape');

    // Update itinerary
    const patchRes = await request(app)
      .patch(`/api/v1/itineraries/${tripId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Updated Coastal Odisha Plan',
        durationDays: 6,
      });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.title, 'Updated Coastal Odisha Plan');
    assert.equal(patchRes.body.data.durationDays, 6);

    // Duplicate itinerary
    const dupRes = await request(app)
      .post(`/api/v1/itineraries/${tripId}/duplicate`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(dupRes.status, 201);
    assert.notEqual(dupRes.body.data.id, tripId);
    assert.equal(dupRes.body.data.title, 'Updated Coastal Odisha Plan (Copy)');
    assert.equal(dupRes.body.data.userId, userAId);
    const duplicatedId = dupRes.body.data.id as string;

    // Delete duplicated itinerary
    const delRes = await request(app)
      .delete(`/api/v1/itineraries/${duplicatedId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.data.deletedId, duplicatedId);

    // Deleted item must return 404
    const afterDelRes = await request(app)
      .get(`/api/v1/itineraries/${duplicatedId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(afterDelRes.status, 404);
  });

  it('blocks cross-user read, update, duplicate, and delete attempts with 403 Forbidden', async () => {
    const { app } = buildTestHarness();

    const regA = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Owner User',
      email: 'owner@example.com',
      password: 'OwnerPassword1',
    });
    const tokenA = regA.body.data.token as string;

    const regB = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Other User',
      email: 'other@example.com',
      password: 'OtherPassword2',
    });
    const tokenB = regB.body.data.token as string;

    const createRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleItineraryBody({ title: 'Private Koraput Expedition' }));
    assert.equal(createRes.status, 201);
    const ownerTripId = createRes.body.data.id as string;

    // User B's list must not include User A's trip
    const listB = await request(app)
      .get('/api/v1/itineraries')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.data.length, 0);

    // Cross-user GET -> 403 Forbidden
    const getCross = await request(app)
      .get(`/api/v1/itineraries/${ownerTripId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(getCross.status, 403);
    assert.equal(getCross.body.error.code, 'FORBIDDEN');

    // Cross-user PATCH -> 403 Forbidden
    const patchCross = await request(app)
      .patch(`/api/v1/itineraries/${ownerTripId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Tampered Title' });
    assert.equal(patchCross.status, 403);
    assert.equal(patchCross.body.error.code, 'FORBIDDEN');

    // Cross-user DUPLICATE -> 403 Forbidden
    const dupCross = await request(app)
      .post(`/api/v1/itineraries/${ownerTripId}/duplicate`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(dupCross.status, 403);
    assert.equal(dupCross.body.error.code, 'FORBIDDEN');

    // Cross-user DELETE -> 403 Forbidden
    const delCross = await request(app)
      .delete(`/api/v1/itineraries/${ownerTripId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(delCross.status, 403);
    assert.equal(delCross.body.error.code, 'FORBIDDEN');

    // Confirm User A's trip is still intact and unaltered
    const ownerStillHas = await request(app)
      .get(`/api/v1/itineraries/${ownerTripId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(ownerStillHas.status, 200);
    assert.equal(ownerStillHas.body.data.title, 'Private Koraput Expedition');
  });
});
