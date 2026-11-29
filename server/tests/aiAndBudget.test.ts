import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../app.ts';
import { loadConfig } from '../config/env.ts';
import { EphemeralAuthItineraryStore } from '../repositories/memoryStore.ts';
import { calculateDeterministicBudget } from '../services/budgetCalculator.service.ts';
import { DestinationService } from '../services/destination.service.ts';
import { selectEligibleDestinations } from '../services/destinationSelection.service.ts';
import { parseAndValidateAiItineraryOutput } from '../services/itineraryGenerator.service.ts';
import { AppError } from '../utils/AppError.ts';
import {
  mapGeminiError,
  type StructuredAiProvider,
  type StructuredAiRequest,
} from '../utils/geminiClient.ts';
import { redactSecretsForLog } from '../utils/sanitize.ts';
import {
  generateItineraryBodySchema,
  type GenerateItineraryBody,
} from '../validators/generateItinerary.validator.ts';

function buildBaseRequest(overrides: Partial<GenerateItineraryBody> = {}): GenerateItineraryBody {
  const raw = {
    startingCity: 'Kolkata',
    destinationSlugs: ['puri', 'konark', 'chilika-lake'],
    customDestinationNotes: 'Sunrise at Konark and dolphin spotting at Satapada',
    timingMode: 'duration',
    durationDays: 4,
    travelers: {
      adults: 2,
      children: 1,
    },
    budget: {
      amountInr: 45000,
      scope: 'group',
      includesTravelToOdisha: true,
      flexibility: 'moderate',
      accommodationTier: 'standard',
      priorityBalance: 'balanced',
    },
    transportation: {
      mode: 'train',
      costBasis: 'estimated',
      notes: 'Prefer morning trains',
    },
    style: {
      interests: ['temples-pilgrimage', 'beaches', 'nature-waterfalls'],
      travelCompanion: 'family',
      travelPace: 'balanced',
      dietaryRequirements: 'Vegetarian meals preferred',
      accessibilityRequirements: 'Minimal steep stairs',
    },
    fallbackMode: 'ai-only',
    ...overrides,
  };

  return generateItineraryBodySchema.parse(raw);
}

function createValidAiResponseJson(days = 4) {
  return JSON.stringify({
    suggestedTitle: 'Coastal Odisha Golden Triangle & Chilika Retreat',
    tripSummary:
      'A 4-day geographically grouped coastal Odisha itinerary covering Puri, Konark, and Chilika Lake at a family-friendly balanced pace.',
    geographicalGroupingNote:
      'All three stops lie along the Coastal Golden Triangle corridor, minimizing road transfer times.',
    days: Array.from({ length: days }, (_, idx) => {
      const slugs = ['puri', 'konark', 'chilika-lake', 'puri'];
      const names = ['Puri', 'Konark', 'Chilika Lake', 'Puri'];
      const slug = slugs[idx % slugs.length];
      const name = names[idx % names.length];
      return {
        dayNumber: idx + 1,
        title: `Day ${idx + 1}: Exploring ${name}`,
        destinationSlug: slug,
        destinationName: name,
        region: 'Coastal Odisha',
        morning: `Morning heritage and scenic visit around ${name}.`,
        afternoon: `Relaxed midday break and cultural exploration in ${name}.`,
        evening: `Evening coastal stroll and traditional Odia dining in ${name}.`,
        activities: [`Explore ${name} highlights`, 'Sample local Odia vegetarian cuisine'],
        transportSuggestion: 'Use pre-booked local auto or short highway transfer.',
        foodSuggestion: 'Try Dalma, Kanika, and Chhena Poda at local vegetarian restaurants.',
        notes: 'Verify temple and boat timings locally before departure.',
      };
    }),
    destinationHighlights: [
      {
        slug: 'puri',
        name: 'Puri',
        region: 'Coastal Odisha',
        whySelected: 'Matches pilgrimage and coastal beach preferences.',
      },
      {
        slug: 'konark',
        name: 'Konark',
        region: 'Coastal Odisha',
        whySelected: 'UNESCO Sun Temple architecture along the Marine Drive.',
      },
      {
        slug: 'chilika-lake',
        name: 'Chilika Lake',
        region: 'Coastal Odisha',
        whySelected: 'Asia’s largest brackish lagoon for gentle family boat excursions.',
      },
    ],
    transportSuggestions: [
      'Take an overnight or morning train from Kolkata to Puri/Bhubaneswar and use coastal local transport.',
    ],
    expenseCategoryNotes: [
      {
        category: 'accommodation',
        guidance: 'Book family rooms early around Puri Marine Drive or OTDC properties.',
      },
      {
        category: 'activities',
        guidance: 'Confirm official boat association rates at Satapada jetty on arrival.',
      },
    ],
    assumptions: [
      'Schedule assumes moderate travel pace and standard daytime monument opening hours.',
    ],
    warnings: ['Verify Shree Jagannath Temple entry customs and mobile restrictions ahead of time.'],
    costSavingAlternatives: [
      'Travel on non-festival weekdays for lower room tariffs in Puri.',
    ],
  });
}

function buildTestHarness(options?: {
  aiProvider?: StructuredAiProvider;
  envOverrides?: Record<string, string>;
}) {
  const testConfig = loadConfig({
    NODE_ENV: 'test',
    PORT: '3000',
    LOG_LEVEL: 'silent',
    ALLOW_SEED_FALLBACK: 'true',
    RATE_LIMIT_MAX_REQUESTS: '500',
    AUTH_RATE_LIMIT_MAX_REQUESTS: '500',
    AI_RATE_LIMIT_MAX_REQUESTS: '50',
    JWT_SECRET: 'test-only-signing-secret-for-odisha-explorer-phase-7-suite',
    JWT_EXPIRES_IN: '1h',
    GEMINI_API_KEY: '',
    ...options?.envOverrides,
  });
  const store = new EphemeralAuthItineraryStore();
  const app = createApp({
    config: testConfig,
    store,
    aiProvider: options?.aiProvider,
  });
  return { app, store, testConfig };
}

describe('Phase 7 — Deterministic Budget Engine & AI Itinerary Generation', () => {
  it('computes exact deterministic INR arithmetic across all 7 categories and distinguishes pricing bases', async () => {
    const destinationService = new DestinationService({ allowSeedFallback: true });
    const input = buildBaseRequest();
    const selection = await selectEligibleDestinations(input, destinationService);
    const budget = calculateDeterministicBudget(input, selection);

    // Verify all 7 required categories are present
    const categoryKeys = budget.categories.map((c) => c.category);
    assert.deepEqual(categoryKeys, [
      'travel',
      'accommodation',
      'food',
      'localTransport',
      'sightseeing',
      'activities',
      'miscellaneous',
    ]);

    // Verify explicit basis distinctions (per-person, per-night/per-room, group)
    const bases = new Set(budget.categories.map((c) => c.basis));
    assert.ok(bases.has('per-person'));
    assert.ok(bases.has('per-night'));
    assert.ok(bases.has('group'));

    // Verify exact arithmetic: sum of 7 categories equals estimatedTotalInr
    const summed = budget.categories.reduce((acc, item) => acc + item.subtotalInr, 0);
    assert.equal(summed, budget.estimatedTotalInr);

    // Verify room calculation: 2 adults + 1 child (0.5) = 2.5 weighted -> ceil(2.5 / 2) = 2 rooms, 3 nights
    assert.equal(budget.travelers.total, 3);
    assert.equal(budget.travelers.estimatedRooms, 2);
    assert.equal(budget.nights, 3);

    // Accommodation: 2 rooms * 3 nights * ₹2,800 (standard balanced) = ₹16,800
    const stay = budget.categories.find((c) => c.category === 'accommodation');
    assert.ok(stay);
    assert.equal(stay.subtotalInr, 16800);

    // Travel from Kolkata (interstate train): 3 travelers * ₹1,600 = ₹4,800
    const travel = budget.categories.find((c) => c.category === 'travel');
    assert.ok(travel);
    assert.equal(travel.subtotalInr, 4800);

    // Verify independent total, per-person, remaining, shortfall, and estimate disclaimer
    assert.equal(budget.estimatedPerPersonInr, Math.round(budget.estimatedTotalInr / 3));
    assert.equal(budget.remainingBudgetInr, budget.effectiveGroupBudgetInr - budget.estimatedTotalInr);
    assert.equal(budget.shortfallInr, Math.max(0, budget.estimatedTotalInr - budget.effectiveGroupBudgetInr));
    assert.equal(budget.allAmountsAreEstimates, true);
    assert.match(budget.estimateDisclaimer, /not live prices/i);

    // Verify per-person budget scope scales cleanly by traveler count
    const perPersonInput = buildBaseRequest({
      budget: {
        ...input.budget,
        scope: 'per-person',
        amountInr: 12000,
      },
    });
    const perPersonBudget = calculateDeterministicBudget(perPersonInput, selection);
    assert.equal(perPersonBudget.effectiveGroupBudgetInr, 36000);
    assert.equal(perPersonBudget.effectivePerPersonBudgetInr, 12000);

    // Verify excluding travel to/from Odisha lowers the travel category to local transfers only
    const withinOdishaOnly = buildBaseRequest({
      budget: {
        ...input.budget,
        includesTravelToOdisha: false,
      },
    });
    const localOnlyBudget = calculateDeterministicBudget(withinOdishaOnly, selection);
    const localTravel = localOnlyBudget.categories.find((c) => c.category === 'travel');
    assert.ok(localTravel);
    assert.ok(localTravel.subtotalInr < travel.subtotalInr);
  });

  it('detects budget shortfall accurately and suggests lower-cost alternatives without mutating user constraints', async () => {
    const destinationService = new DestinationService({ allowSeedFallback: true });
    const tightInput = buildBaseRequest({
      durationDays: 5,
      travelers: { adults: 4, children: 0 },
      budget: {
        amountInr: 8000,
        scope: 'group',
        includesTravelToOdisha: true,
        flexibility: 'strict',
        accommodationTier: 'premium',
        priorityBalance: 'comfort',
      },
      transportation: {
        mode: 'private-cab',
        costBasis: 'estimated',
        notes: '',
      },
    });

    const selection = await selectEligibleDestinations(tightInput, destinationService);
    const budget = calculateDeterministicBudget(tightInput, selection);

    assert.equal(budget.budgetStatus, 'over-budget');
    assert.ok(budget.shortfallInr > 0);
    assert.equal(budget.shortfallInr, budget.estimatedTotalInr - budget.effectiveGroupBudgetInr);
    assert.ok(budget.remainingBudgetInr < 0);

    // Original constraints must remain intact (never silently downgraded)
    assert.equal(tightInput.budget.accommodationTier, 'premium');
    assert.equal(tightInput.transportation.mode, 'private-cab');
    assert.equal(tightInput.durationDays, 5);

    // Deterministic lower-cost alternatives must show positive savings and accurate projected totals
    assert.ok(budget.lowerCostAlternatives.length >= 2);
    for (const alt of budget.lowerCostAlternatives) {
      assert.ok(alt.estimatedSavingsInr > 0);
      assert.equal(alt.projectedTotalInr, budget.estimatedTotalInr - alt.estimatedSavingsInr);
    }
  });

  it('rejects invalid planner inputs on POST /api/v1/itineraries/generate with 400 VALIDATION_ERROR', async () => {
    const { app } = buildTestHarness();

    // Invalid duration (0), empty destinations & notes, low budget, and reversed dates
    const res = await request(app)
      .post('/api/v1/itineraries/generate')
      .send({
        startingCity: 'B',
        destinationSlugs: [],
        customDestinationNotes: '',
        timingMode: 'dates',
        startDate: '2026-12-10',
        endDate: '2026-12-05',
        durationDays: 0,
        travelers: { adults: 0, children: 0 },
        budget: {
          amountInr: 500,
          scope: 'group',
          includesTravelToOdisha: false,
          flexibility: 'moderate',
          accommodationTier: 'standard',
          priorityBalance: 'balanced',
        },
        transportation: { mode: 'train', costBasis: 'estimated', notes: '' },
        style: {
          interests: [],
          travelCompanion: 'family',
          travelPace: 'balanced',
        },
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.error.details));
    assert.ok(res.body.error.details.length >= 4);
  });

  it('generates structured AI itinerary with geographical grouping and independent deterministic budget', async () => {
    let capturedPrompt = '';
    const stubProvider: StructuredAiProvider = {
      modelName: 'gemini-4-hydrogen-test-stub',
      async generateStructuredJson(req: StructuredAiRequest) {
        capturedPrompt = req.prompt;
        return createValidAiResponseJson(4);
      },
    };

    const { app, store } = buildTestHarness({ aiProvider: stubProvider });
    const payload = buildBaseRequest();

    const res = await request(app).post('/api/v1/itineraries/generate').send(payload);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.generationSource, 'gemini-ai');
    assert.equal(res.body.data.modelUsed, 'gemini-4-hydrogen-test-stub');
    assert.equal(res.body.data.repairedOutput, false);
    assert.equal(res.body.data.itinerary.days.length, 4);
    assert.equal(res.body.data.saveableDays.length, 4);
    assert.ok(res.body.data.geographicalClusters.length >= 1);
    assert.equal(res.body.data.budget.allAmountsAreEstimates, true);
    assert.equal(
      res.body.data.budget.categories.reduce(
        (acc: number, item: { subtotalInr: number }) => acc + item.subtotalInr,
        0,
      ),
      res.body.data.budget.estimatedTotalInr,
    );

    // Ensure eligible destinations from dataset were passed to the AI prompt
    assert.match(capturedPrompt, /"slug": "puri"/);
    assert.match(capturedPrompt, /"slug": "konark"/);
    assert.match(capturedPrompt, /"slug": "chilika-lake"/);

    // Stateless generation must NOT write directly to persisted itineraries
    assert.equal(store.itineraries.size, 0);
  });

  it('safely repairs minor AI formatting/slug anomalies and rejects fundamentally malformed output', async () => {
    const destinationService = new DestinationService({ allowSeedFallback: true });
    const selection = await selectEligibleDestinations(buildBaseRequest({ durationDays: 3 }), destinationService);

    // 1. Safe repair: markdown fences + alias slug + non-sequential dayNumber
    const repairableRaw = [
      '```json',
      JSON.stringify({
        suggestedTitle: 'Puri & Konark Express',
        tripSummary: 'Three days along the coastal Golden Triangle of Odisha.',
        days: [
          {
            dayNumber: 9,
            title: 'Temple & Beach Arrival',
            destinationSlug: 'puri-jagannath-temple',
            morning: 'Arrive in Puri and visit Shree Jagannath Temple.',
            afternoon: 'Lunch and check-in.',
            evening: 'Puri Beach sunset.',
            activities: ['Darshan at Jagannath Temple'],
            transportSuggestion: 'Local auto-rickshaw.',
          },
          {
            dayNumber: 10,
            title: 'Sun Temple Drive',
            destinationSlug: 'konark-sun-temple',
            morning: 'Drive along Marine Drive to Konark.',
            afternoon: 'Explore Konark Sun Temple.',
            evening: 'Chandrabhaga Beach breeze.',
            activities: ['Konark Sun Temple tour'],
            transportSuggestion: 'Coastal cab.',
          },
          {
            dayNumber: 11,
            title: 'Chilika Lagoon',
            destinationSlug: 'chilika',
            morning: 'Head to Satapada jetty.',
            afternoon: 'Lagoon boat ride.',
            evening: 'Return to Puri.',
            activities: ['Chilika boat excursion'],
            transportSuggestion: 'Day cab.',
          },
        ],
      }),
      '```',
    ].join('\n');

    const repaired = parseAndValidateAiItineraryOutput(
      repairableRaw,
      3,
      selection.eligibleDestinations,
    );
    assert.equal(repaired.repaired, true);
    assert.equal(repaired.output.days.length, 3);
    assert.deepEqual(
      repaired.output.days.map((d) => d.dayNumber),
      [1, 2, 3],
    );
    assert.deepEqual(
      repaired.output.days.map((d) => d.destinationSlug),
      ['puri', 'konark', 'chilika-lake'],
    );

    // 2. Reject unparseable non-JSON AI output cleanly with 502 MALFORMED_AI_OUTPUT
    const malformedProvider: StructuredAiProvider = {
      modelName: 'malformed-stub',
      async generateStructuredJson() {
        return 'Sorry, I cannot provide JSON right now.';
      },
    };
    const { app: badJsonApp } = buildTestHarness({ aiProvider: malformedProvider });
    const badJsonRes = await request(badJsonApp)
      .post('/api/v1/itineraries/generate')
      .send(buildBaseRequest());

    assert.equal(badJsonRes.status, 502);
    assert.equal(badJsonRes.body.success, false);
    assert.equal(badJsonRes.body.error.code, 'MALFORMED_AI_OUTPUT');

    // 3. Reject JSON with empty days array
    const emptyDaysProvider: StructuredAiProvider = {
      modelName: 'empty-days-stub',
      async generateStructuredJson() {
        return JSON.stringify({ suggestedTitle: 'Empty', days: [] });
      },
    };
    const { app: emptyDaysApp } = buildTestHarness({ aiProvider: emptyDaysProvider });
    const emptyDaysRes = await request(emptyDaysApp)
      .post('/api/v1/itineraries/generate')
      .send(buildBaseRequest());

    assert.equal(emptyDaysRes.status, 502);
    assert.equal(emptyDaysRes.body.error.code, 'MALFORMED_AI_OUTPUT');
  });

  it('returns honest errors on missing API key or AI timeout, and supports explicit sample-data fallback', async () => {
    // 1. Default provider with empty GEMINI_API_KEY must return honest 503 AI_UNAVAILABLE (never silent fake AI)
    const { app: noKeyApp } = buildTestHarness();
    const noKeyRes = await request(noKeyApp)
      .post('/api/v1/itineraries/generate')
      .send(buildBaseRequest({ fallbackMode: 'ai-only' }));

    assert.equal(noKeyRes.status, 503);
    assert.equal(noKeyRes.body.success, false);
    assert.equal(noKeyRes.body.error.code, 'AI_UNAVAILABLE');

    // 2. Explicit sample-data fallback works transparently without pretending to be AI
    const fallbackRes = await request(noKeyApp)
      .post('/api/v1/itineraries/generate')
      .send(buildBaseRequest({ fallbackMode: 'sample-template' }));

    assert.equal(fallbackRes.status, 200);
    assert.equal(fallbackRes.body.success, true);
    assert.equal(fallbackRes.body.data.generationSource, 'sample-data-fallback');
    assert.equal(fallbackRes.body.data.modelUsed, null);
    assert.equal(fallbackRes.body.data.itinerary.days.length, 4);
    assert.ok(
      fallbackRes.body.data.warnings.some((w: string) => /sample-data fallback/i.test(w)),
    );

    // 3. Upstream AI timeout surfaces cleanly as 504 AI_TIMEOUT
    const timeoutProvider: StructuredAiProvider = {
      modelName: 'timeout-stub',
      async generateStructuredJson() {
        throw new AppError('The AI itinerary service timed out after 25s.', 504, 'AI_TIMEOUT');
      },
    };
    const { app: timeoutApp } = buildTestHarness({ aiProvider: timeoutProvider });
    const timeoutRes = await request(timeoutApp)
      .post('/api/v1/itineraries/generate')
      .send(buildBaseRequest());

    assert.equal(timeoutRes.status, 504);
    assert.equal(timeoutRes.body.error.code, 'AI_TIMEOUT');
  });

  it('enforces AI generation rate limiting and requires authenticated workflow to persist generated schedules', async () => {
    const stubProvider: StructuredAiProvider = {
      modelName: 'rate-limit-stub',
      async generateStructuredJson() {
        return createValidAiResponseJson(4);
      },
    };
    const { app } = buildTestHarness({
      aiProvider: stubProvider,
      envOverrides: { AI_RATE_LIMIT_MAX_REQUESTS: '2' },
    });

    const body = buildBaseRequest();
    const first = await request(app).post('/api/v1/itineraries/generate').send(body);
    assert.equal(first.status, 200);

    const second = await request(app).post('/api/v1/itineraries/generate').send(body);
    assert.equal(second.status, 200);

    const third = await request(app).post('/api/v1/itineraries/generate').send(body);
    assert.equal(third.status, 429);
    assert.equal(third.body.error.code, 'AI_RATE_LIMIT_EXCEEDED');

    // Persisting the generated saveableDays requires authentication
    const savePayload = {
      title: first.body.data.itinerary.suggestedTitle,
      status: 'planned',
      startingCity: body.startingCity,
      destinationSlugs: body.destinationSlugs,
      customDestinationNotes: body.customDestinationNotes,
      timingMode: body.timingMode,
      durationDays: body.durationDays,
      travelers: body.travelers,
      budget: body.budget,
      transportation: body.transportation,
      style: body.style,
      days: first.body.data.saveableDays,
    };

    const unauthSave = await request(app).post('/api/v1/itineraries').send(savePayload);
    assert.equal(unauthSave.status, 401);

    const regRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Subham Panda',
      email: 'subham@example.com',
      password: 'OdishaTrip2026!',
    });
    assert.equal(regRes.status, 201);
    const token = regRes.body.data.token as string;

    const authSave = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${token}`)
      .send(savePayload);
    assert.equal(authSave.status, 201);
    assert.equal(authSave.body.data.days.length, 4);
    assert.equal(authSave.body.data.days[0].destinationSlug, 'puri');
  });

  it('maps Gemini upstream auth, revoked-key, restriction, quota, model, and bad-request errors accurately', () => {
    const revoked = mapGeminiError(
      Object.assign(new Error('Your API key was reported as leaked. Please use another API key.'), {
        status: 403,
      }),
    );
    assert.equal(revoked.statusCode, 503);
    assert.equal(revoked.code, 'AI_KEY_REVOKED');

    const serviceDisabled = mapGeminiError(
      Object.assign(
        new Error('Requests to this API generativelanguage.googleapis.com are blocked (API_KEY_SERVICE_BLOCKED).'),
        { status: 403 },
      ),
    );
    assert.equal(serviceDisabled.statusCode, 503);
    assert.equal(serviceDisabled.code, 'AI_API_NOT_ENABLED');

    const referrerBlocked = mapGeminiError(
      Object.assign(new Error('API_KEY_HTTP_REFERRER_BLOCKED: Requests from referer are blocked.'), {
        status: 403,
      }),
    );
    assert.equal(referrerBlocked.statusCode, 503);
    assert.equal(referrerBlocked.code, 'AI_KEY_RESTRICTED');

    const invalidKey = mapGeminiError(
      Object.assign(new Error('API_KEY_INVALID: API key not valid.'), { status: 400 }),
    );
    assert.equal(invalidKey.statusCode, 503);
    assert.equal(invalidKey.code, 'AI_INVALID_API_KEY');

    const quota = mapGeminiError(
      Object.assign(new Error('RESOURCE_EXHAUSTED: Quota exceeded'), { status: 429 }),
    );
    assert.equal(quota.statusCode, 429);
    assert.equal(quota.code, 'AI_QUOTA_EXCEEDED');

    const missingModel = mapGeminiError(
      Object.assign(new Error('Model not_found'), { status: 404 }),
    );
    assert.equal(missingModel.statusCode, 503);
    assert.equal(missingModel.code, 'AI_MODEL_NOT_FOUND');

    const badArg = mapGeminiError(
      Object.assign(new Error('INVALID_ARGUMENT: schema mismatch'), { status: 400 }),
    );
    assert.equal(badArg.statusCode, 502);
    assert.equal(badArg.code, 'AI_INVALID_REQUEST');
  });

  it('strips accidental wrapping quotes in env config, redacts secrets in logs, and permits same-origin CORS while blocking untrusted origins', async () => {
    const quotedCfg = loadConfig({
      NODE_ENV: '"test"',
      PORT: '"3000"',
      GEMINI_API_KEY: '"test-key-without-quotes-123456"',
      GEMINI_MODEL: '"gemini-4-hydrogen"',
      APP_URL: '"https://preview.example.com"',
    });
    assert.equal(quotedCfg.geminiApiKey, 'test-key-without-quotes-123456');
    assert.equal(quotedCfg.geminiModel, 'gemini-4-hydrogen');
    assert.ok(quotedCfg.corsAllowedOrigins.includes('https://preview.example.com'));

    const scrubbed = redactSecretsForLog(
      'Failed key=supersecret123 AIzaSyTestFakeKeyValue1234567890 AQ.FakeVertexKeyValue1234567890 Bearer eyJhbGciOiJIUzI1NiJ9 mongodb+srv://user:pass@cluster.mongodb.net/db',
    );
    assert.equal(scrubbed.includes('supersecret123'), false);
    assert.equal(scrubbed.includes('AIzaSyTestFakeKeyValue1234567890'), false);
    assert.equal(scrubbed.includes('AQ.FakeVertexKeyValue1234567890'), false);
    assert.equal(scrubbed.includes('eyJhbGciOiJIUzI1NiJ9'), false);
    assert.equal(scrubbed.includes('user:pass'), false);

    const stubProvider: StructuredAiProvider = {
      modelName: 'cors-test-stub',
      async generateStructuredJson() {
        return createValidAiResponseJson(4);
      },
    };
    const { app } = buildTestHarness({ aiProvider: stubProvider });

    // Same-host reverse-proxied Origin must be allowed even if not listed in APP_URL
    const sameOriginRes = await request(app)
      .post('/api/v1/itineraries/generate')
      .set('X-Forwarded-Proto', 'https')
      .set('X-Forwarded-Host', 'shared-preview.example.run.app')
      .set('Origin', 'https://shared-preview.example.run.app')
      .send(buildBaseRequest());
    assert.equal(sameOriginRes.status, 200);
    assert.equal(sameOriginRes.body.success, true);

    // Untrusted cross-origin must still be rejected with 403 CORS_ORIGIN_DENIED
    const blockedRes = await request(app)
      .post('/api/v1/itineraries/generate')
      .set('Origin', 'https://untrusted-attacker.example.com')
      .send(buildBaseRequest());
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.body.error.code, 'CORS_ORIGIN_DENIED');
  });
});
