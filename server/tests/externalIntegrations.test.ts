import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../app.ts';
import { loadConfig } from '../config/env.ts';
import { EphemeralAuthItineraryStore } from '../repositories/memoryStore.ts';
import {
  GoogleMapsWeatherClient,
  OpenWeatherClient,
  UnconfiguredWeatherClient,
  buildWeatherActivityGuidance,
  type ProviderWeatherSnapshot,
  type WeatherProviderClient,
} from '../services/weather.service.ts';
import { AppError } from '../utils/AppError.ts';

function buildTestConfig(overrides: Record<string, string | undefined> = {}) {
  return loadConfig({
    NODE_ENV: 'test',
    JWT_SECRET: 'test-jwt-secret-key-for-phase8-external-tests-min-32-chars',
    EXTERNAL_API_TIMEOUT_MS: '1500',
    EXTERNAL_API_RATE_LIMIT_MAX_REQUESTS: '40',
    WEATHER_API_KEY: '',
    GOOGLE_MAPS_API_KEY: '',
    OPENWEATHER_API_KEY: '',
    ...overrides,
  });
}

function createGoogleWeatherMockFetch(options?: {
  precipPercent?: number;
  conditionType?: string;
  conditionText?: string;
  temperatureC?: number;
  windKmh?: number;
  status?: number;
  body?: unknown;
  captureHeaders?: Array<Record<string, string>>;
  delayMs?: number;
  onCall?: () => void;
}) {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    options?.onCall?.();
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (options?.captureHeaders && init?.headers) {
      const normalized: Record<string, string> = {};
      if (init.headers instanceof Headers) {
        init.headers.forEach((v, k) => {
          normalized[k] = v;
        });
      } else if (!Array.isArray(init.headers)) {
        Object.assign(normalized, init.headers);
      }
      options.captureHeaders.push(normalized);
    }

    if (options?.delayMs) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, options.delayMs);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          const abortErr = new Error('The operation was aborted.');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    }

    if (options?.status && options.status >= 400) {
      return new Response(JSON.stringify(options.body ?? { error: { message: 'Upstream failure' } }), {
        status: options.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const temp = options?.temperatureC ?? 30.4;
    const precip = options?.precipPercent ?? 20;
    const conditionType = options?.conditionType ?? 'PARTLY_CLOUDY';
    const conditionText = options?.conditionText ?? 'Partly cloudy';
    const wind = options?.windKmh ?? 14;

    if (urlStr.includes('currentConditions:lookup')) {
      return new Response(
        JSON.stringify({
          currentTime: '2026-11-28T09:30:00Z',
          timeZone: { id: 'Asia/Kolkata' },
          weatherCondition: {
            type: conditionType,
            description: { text: conditionText },
          },
          temperature: { degrees: temp, unit: 'CELSIUS' },
          feelsLikeTemperature: { degrees: temp + 2.1, unit: 'CELSIUS' },
          relativeHumidity: 68,
          uvIndex: 6,
          precipitation: { probability: { percent: precip, type: 'RAIN' } },
          wind: { speed: { value: wind, unit: 'KILOMETERS_PER_HOUR' } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({
        forecastDays: [
          {
            displayDate: { year: 2026, month: 11, day: 28 },
            daytimeForecast: {
              weatherCondition: { type: conditionType, description: { text: conditionText } },
              precipitation: { probability: { percent: precip } },
              relativeHumidity: 70,
              wind: { speed: { value: wind } },
            },
            minTemperature: { degrees: temp - 5 },
            maxTemperature: { degrees: temp + 1 },
          },
          {
            displayDate: { year: 2026, month: 11, day: 29 },
            daytimeForecast: {
              weatherCondition: { type: 'CLEAR', description: { text: 'Clear skies' } },
              precipitation: { probability: { percent: 10 } },
              relativeHumidity: 62,
              wind: { speed: { value: 11 } },
            },
            minTemperature: { degrees: 23.5 },
            maxTemperature: { degrees: 31.2 },
          },
          {
            displayDate: { year: 2026, month: 11, day: 30 },
            daytimeForecast: {
              weatherCondition: { type: 'SCATTERED_SHOWERS', description: { text: 'Scattered showers' } },
              precipitation: { probability: { percent: 45 } },
              relativeHumidity: 76,
              wind: { speed: { value: 18 } },
            },
            minTemperature: { degrees: 24.0 },
            maxTemperature: { degrees: 30.0 },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;
}

describe('Phase 8: Maps Coordinates, Weather API Proxy & Resilience', () => {
  it('returns curated landmark coordinates on destination listing and detail endpoints', async () => {
    const app = createApp({ config: buildTestConfig(), store: new EphemeralAuthItineraryStore() });

    const listRes = await request(app).get('/api/v1/destinations');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.success, true);
    assert.equal(listRes.body.data.length, 12);

    for (const dest of listRes.body.data) {
      assert.equal(typeof dest.coordinates?.lat, 'number');
      assert.equal(typeof dest.coordinates?.lng, 'number');
      assert.ok(dest.coordinates.lat >= 17 && dest.coordinates.lat <= 23);
      assert.ok(dest.coordinates.lng >= 81 && dest.coordinates.lng <= 88);
    }

    const detailRes = await request(app).get('/api/v1/destinations/puri');
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.destination.slug, 'puri');
    assert.equal(detailRes.body.data.destination.coordinates.lat, 19.8135);
    assert.equal(detailRes.body.data.destination.coordinates.lng, 85.8312);
  });

  it('retrieves genuine Google Weather forecast, sends attribution header, and serves subsequent call from 15m cache', async () => {
    const capturedHeaders: Array<Record<string, string>> = [];
    let fetchCalls = 0;
    const mockFetch = createGoogleWeatherMockFetch({
      captureHeaders: capturedHeaders,
      onCall: () => {
        fetchCalls += 1;
      },
    });
    const client = new GoogleMapsWeatherClient('fake-server-google-weather-key', mockFetch);
    const app = createApp({
      config: buildTestConfig(),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: client,
    });

    const first = await request(app).get('/api/v1/external/weather/puri?days=3');
    assert.equal(first.status, 200);
    assert.equal(first.body.success, true);
    assert.equal(first.body.data.provider, 'google-weather');
    assert.equal(first.body.data.destination.slug, 'puri');
    assert.equal(first.body.data.cached, false);
    assert.equal(first.body.data.observationTime, '2026-11-28T09:30:00Z');
    assert.equal(typeof first.body.data.fetchedAt, 'string');
    assert.equal(first.body.data.daily.length, 3);
    assert.ok(first.body.data.limitations.length >= 2);
    assert.equal(fetchCalls, 2); // current + daily lookup

    // Verify mandatory AI Studio Google Maps attribution header is present
    assert.ok(capturedHeaders.length >= 2);
    assert.equal(capturedHeaders[0]['X-Goog-Maps-Solution-ID'], 'gmp_mcp_codeassist_v1_aistudio');

    // Second request hits 15-minute cache without hitting upstream again
    const second = await request(app).get('/api/v1/external/weather/puri?days=3');
    assert.equal(second.status, 200);
    assert.equal(second.body.data.cached, true);
    assert.equal(fetchCalls, 2);
  });

  it('parses OpenWeather 5-day forecast cleanly when OpenWeather provider is used', async () => {
    const openWeatherFetch = (async () =>
      new Response(
        JSON.stringify({
          list: [
            {
              dt: 1764322200,
              dt_txt: '2026-11-28 09:00:00',
              pop: 0.25,
              main: { temp: 29.2, feels_like: 31.0, temp_min: 25.0, temp_max: 30.5, humidity: 64 },
              wind: { speed: 4.0 },
              weather: [{ main: 'Clouds', description: 'scattered clouds' }],
            },
            {
              dt: 1764408600,
              dt_txt: '2026-11-29 09:00:00',
              pop: 0.1,
              main: { temp: 28.1, feels_like: 29.0, temp_min: 23.0, temp_max: 30.0, humidity: 58 },
              wind: { speed: 3.0 },
              weather: [{ main: 'Clear', description: 'clear sky' }],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const client = new OpenWeatherClient('fake-openweather-key', openWeatherFetch);
    const app = createApp({
      config: buildTestConfig(),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: client,
    });

    const res = await request(app).get('/api/v1/external/weather/konark?days=2');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.provider, 'openweather');
    assert.equal(res.body.data.current.temperatureC, 29.2);
    assert.equal(res.body.data.daily.length, 2);
  });

  it('suggests destination-specific alternative activities for thunderstorms and extreme heat', () => {
    const stormSnapshot: ProviderWeatherSnapshot = {
      provider: 'google-weather',
      providerLabel: 'Google Maps Platform Weather API',
      timeZone: 'Asia/Kolkata',
      current: {
        observationTime: '2026-07-15T08:00:00Z',
        conditionText: 'Heavy thunderstorm',
        conditionType: 'THUNDERSTORM',
        temperatureC: 30,
        feelsLikeC: 34,
        humidityPercent: 88,
        windKmh: 28,
        precipitationProbabilityPercent: 80,
        uvIndex: 3,
      },
      daily: [],
    };

    const stormGuidance = buildWeatherActivityGuidance('puri', 'Puri', stormSnapshot);
    assert.equal(stormGuidance.severity, 'caution');
    assert.ok(stormGuidance.suggestions.some((s) => s.includes('Raghurajpur')));

    const heatSnapshot: ProviderWeatherSnapshot = {
      provider: 'google-weather',
      providerLabel: 'Google Maps Platform Weather API',
      timeZone: 'Asia/Kolkata',
      current: {
        observationTime: '2026-05-12T08:00:00Z',
        conditionText: 'Sunny',
        conditionType: 'CLEAR',
        temperatureC: 39.5,
        feelsLikeC: 42.0,
        humidityPercent: 45,
        windKmh: 12,
        precipitationProbabilityPercent: 5,
        uvIndex: 10,
      },
      daily: [],
    };

    const heatGuidance = buildWeatherActivityGuidance('bhubaneswar', 'Bhubaneswar', heatSnapshot);
    assert.equal(heatGuidance.severity, 'caution');
    assert.ok(heatGuidance.reasons.some((r) => r.includes('°C')));
    assert.ok(heatGuidance.suggestions.some((s) => s.includes('Odisha State Museum') || s.includes('Kala Bhoomi')));
  });

  it('returns honest 503 WEATHER_UNCONFIGURED without inventing temperatures when no weather key is configured', async () => {
    const app = createApp({
      config: buildTestConfig(),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: new UnconfiguredWeatherClient(),
    });

    const res = await request(app).get('/api/v1/external/weather/puri');
    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'WEATHER_UNCONFIGURED');
    assert.match(res.body.error.message, /unavailable|not configured/i);
    assert.equal(res.body.data, undefined);
  });

  it('handles upstream timeout (504), server error (502), and quota exhaustion (429) cleanly', async () => {
    // 1. Timeout -> 504
    const slowFetch = createGoogleWeatherMockFetch({ delayMs: 400 });
    const timeoutApp = createApp({
      config: { ...buildTestConfig(), externalApiTimeoutMs: 80 },
      store: new EphemeralAuthItineraryStore(),
      weatherClient: new GoogleMapsWeatherClient('fake-key', slowFetch),
    });
    const timeoutRes = await request(timeoutApp).get('/api/v1/external/weather/puri');
    assert.equal(timeoutRes.status, 504);
    assert.equal(timeoutRes.body.error.code, 'WEATHER_TIMEOUT');

    // 2. Upstream 500 -> 502
    const errorFetch = createGoogleWeatherMockFetch({ status: 500 });
    const errorApp = createApp({
      config: buildTestConfig(),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: new GoogleMapsWeatherClient('fake-key', errorFetch),
    });
    const errorRes = await request(errorApp).get('/api/v1/external/weather/konark');
    assert.equal(errorRes.status, 502);
    assert.equal(errorRes.body.error.code, 'WEATHER_UPSTREAM_ERROR');

    // 3. Upstream quota 429 -> 429 EXTERNAL_QUOTA_EXCEEDED
    const quotaFetch = createGoogleWeatherMockFetch({
      status: 429,
      body: { error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } },
    });
    const quotaApp = createApp({
      config: buildTestConfig(),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: new GoogleMapsWeatherClient('fake-key', quotaFetch),
    });
    const quotaRes = await request(quotaApp).get('/api/v1/external/weather/chilika-lake');
    assert.equal(quotaRes.status, 429);
    assert.equal(quotaRes.body.error.code, 'EXTERNAL_QUOTA_EXCEEDED');
  });

  it('validates slug and query parameters and enforces rate limiting on external weather route', async () => {
    const client = new GoogleMapsWeatherClient('fake-key', createGoogleWeatherMockFetch());
    const app = createApp({
      config: buildTestConfig({ EXTERNAL_API_RATE_LIMIT_MAX_REQUESTS: '2' }),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: client,
    });

    // Invalid slug -> 400
    const badSlug = await request(app).get('/api/v1/external/weather/INVALID_SLUG!!');
    assert.equal(badSlug.status, 400);

    // Invalid days -> 400
    const badDays = await request(app).get('/api/v1/external/weather/puri?days=99');
    assert.equal(badDays.status, 400);

    // 3rd request hits route-specific rate limiter -> 429
    const limited = await request(app).get('/api/v1/external/weather/puri');
    assert.equal(limited.status, 429);
    assert.equal(limited.body.error.code, 'EXTERNAL_RATE_LIMIT_EXCEEDED');

    // Unknown valid-format slug -> 404 (fresh app so rate limiter is reset)
    const freshApp = createApp({
      config: buildTestConfig(),
      store: new EphemeralAuthItineraryStore(),
      weatherClient: client,
    });
    const notFound = await request(freshApp).get('/api/v1/external/weather/nonexistent-place');
    assert.equal(notFound.status, 404);
  });

  it('keeps trip planner generation and saved itineraries fully usable when weather service fails', async () => {
    const failingWeatherClient: WeatherProviderClient = {
      isConfigured: true,
      providerName: 'google-weather',
      async fetchForecast() {
        throw new AppError('Simulated weather outage', 503, 'WEATHER_UPSTREAM_UNREACHABLE');
      },
    };

    const store = new EphemeralAuthItineraryStore();
    const app = createApp({
      config: buildTestConfig(),
      store,
      weatherClient: failingWeatherClient,
    });

    // Weather fails
    const weatherRes = await request(app).get('/api/v1/external/weather/puri');
    assert.equal(weatherRes.status, 503);

    // Trip planner sample-template generation still succeeds
    const genRes = await request(app)
      .post('/api/v1/itineraries/generate')
      .send({
        startingCity: 'Bhubaneswar',
        destinationSlugs: ['puri', 'konark'],
        timingMode: 'duration',
        durationDays: 3,
        travelers: { adults: 2, children: 0 },
        budget: {
          amountInr: 25000,
          scope: 'group',
          includesTravelToOdisha: false,
          flexibility: 'moderate',
          accommodationTier: 'standard',
          priorityBalance: 'balanced',
        },
        transportation: { mode: 'private-cab', costBasis: 'estimated' },
        style: {
          interests: ['temples-pilgrimage', 'beaches'],
          travelCompanion: 'couple',
          travelPace: 'balanced',
        },
        fallbackMode: 'sample-template',
      });
    assert.equal(genRes.status, 200);
    assert.equal(genRes.body.success, true);
    assert.equal(genRes.body.data.itinerary.days.length, 3);

    // Register user and save/list itinerary — remains 100% functional
    const regRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Phase Eight Traveler',
      email: 'phase8.traveler@example.com',
      password: 'Password123!',
      homeCity: 'Bhubaneswar',
    });
    assert.equal(regRes.status, 201);
    const token = regRes.body.data.token as string;

    const saveRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Puri & Konark Resilient Trip',
        startingCity: 'Bhubaneswar',
        destinationSlugs: ['puri', 'konark'],
        timingMode: 'duration',
        durationDays: 3,
        travelers: { adults: 2, children: 0 },
        budget: {
          amountInr: 25000,
          scope: 'group',
          includesTravelToOdisha: false,
          flexibility: 'moderate',
          accommodationTier: 'standard',
          priorityBalance: 'balanced',
        },
        transportation: { mode: 'private-cab', costBasis: 'estimated' },
        style: {
          interests: ['temples-pilgrimage', 'beaches'],
          travelCompanion: 'couple',
          travelPace: 'balanced',
        },
        status: 'planned',
      });
    assert.equal(saveRes.status, 201);

    const listRes = await request(app)
      .get('/api/v1/itineraries')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);
  });
});
