import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import request from 'supertest';
import { createApp } from '../../server/app.ts';
import { loadConfig } from '../../server/config/env.ts';
import { EphemeralAuthItineraryStore } from '../../server/repositories/memoryStore.ts';
import { AppShell } from '../components/layout/AppShell.tsx';
import { OdishaDestinationsMap } from '../components/maps/OdishaDestinationsMap.tsx';
import { AuthProvider } from '../lib/authContext.tsx';
import {
  DEFAULT_TRIP_PLAN_FORM,
  buildTripPlanPayload,
  formatInrAmount,
  parseBudgetInr,
  validateAllSteps,
  validateStep,
} from '../lib/tripPlannerValidation.ts';
import { HERO_MEDIA, TRAVEL_INSPIRATION } from '../data/odishaData.ts';
import { TEMPORARY_DESTINATIONS } from '../data/temporaryDestinations.ts';
import { AboutPage } from '../pages/AboutPage.tsx';
import { BudgetPage } from '../pages/BudgetPage.tsx';
import { ContactPage } from '../pages/ContactPage.tsx';
import { DestinationDetailPage } from '../pages/DestinationDetailPage.tsx';
import { DestinationsPage } from '../pages/DestinationsPage.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import { LoginPage } from '../pages/LoginPage.tsx';
import { MyTripsPage } from '../pages/MyTripsPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import { PlanTripPage } from '../pages/PlanTripPage.tsx';
import { RegisterPage } from '../pages/RegisterPage.tsx';
import { parseApiResponse } from '../services/authService.ts';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsMultiStopRouteUrl,
  buildGoogleMapsPlaceUrl,
  mapPlannerTransportToDirectionsMode,
  resolveDestinationCoordinates,
} from '../services/externalDataService.ts';
import { ApiClientError } from '../types/auth.ts';

function renderRouteHtml(initialEntry: string): string {
  return renderToStaticMarkup(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="destinations" element={<DestinationsPage />} />
            <Route path="destinations/:slug" element={<DestinationDetailPage />} />
            <Route path="plan-trip" element={<PlanTripPage />} />
            <Route path="budget" element={<BudgetPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="my-trips" element={<MyTripsPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('Phase 9: Frontend Routes, Accessibility, Assets, Validation & Fallbacks', () => {
  it('renders every application route cleanly with accessible landmarks and zero dead href="#" links', () => {
    const routesToCheck = [
      { path: '/', expectedHeading: 'Discover Odisha' },
      { path: '/destinations', expectedHeading: 'Explore Odisha destinations' },
      { path: '/destinations/puri', expectedHeading: 'Loading destination guide' },
      { path: '/plan-trip', expectedHeading: 'Plan your Odisha journey' },
      { path: '/budget', expectedHeading: 'Odisha trip budget calculator' },
      { path: '/login', expectedHeading: 'Sign in' },
      { path: '/register', expectedHeading: 'Create an account' },
      { path: '/my-trips', expectedHeading: 'My Trips' },
      { path: '/about', expectedHeading: 'Thoughtful travel planning for Odisha' },
      { path: '/contact', expectedHeading: 'Contact Odisha Explorer AI' },
      { path: '/unknown-route-404', expectedHeading: 'This trail leads off the map' },
    ];

    for (const entry of routesToCheck) {
      const html = renderRouteHtml(entry.path);
      assert.ok(html.includes('href="#main-content"'), `Missing skip link on ${entry.path}`);
      assert.ok(html.includes('<header>'), `Missing <header> landmark on ${entry.path}`);
      assert.ok(html.includes('<main'), `Missing <main> landmark on ${entry.path}`);
      assert.ok(html.includes('<footer'), `Missing <footer> landmark on ${entry.path}`);
      assert.ok(
        html.includes(entry.expectedHeading),
        `Expected "${entry.expectedHeading}" in rendered markup for ${entry.path}`,
      );
      assert.equal(
        html.includes('href="#"'),
        false,
        `Found dead placeholder link href="#" on route ${entry.path}`,
      );
    }
  });

  it('verifies all curated destination, hero, editorial, and auth image assets exist on disk', () => {
    const imagePaths = new Set<string>([
      HERO_MEDIA.image,
      '/src/assets/images/dest_chilika_lake_1795890489423.jpg',
      '/src/assets/images/hero_konark_odisha_1795890487400.jpg',
    ]);

    for (const dest of TEMPORARY_DESTINATIONS) {
      assert.ok(dest.image, `Missing image path for destination ${dest.slug}`);
      assert.ok(dest.imageAlt.trim().length > 10, `Missing descriptive alt text for ${dest.slug}`);
      imagePaths.add(dest.image);
    }

    for (const story of TRAVEL_INSPIRATION) {
      if (story.image) {
        imagePaths.add(story.image);
      }
    }

    for (const relPath of imagePaths) {
      const diskPath = path.resolve(process.cwd(), relPath.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(diskPath), `Referenced image file does not exist: ${relPath}`);
      const stats = fs.statSync(diskPath);
      assert.ok(stats.size > 1024, `Referenced image file appears empty/corrupted: ${relPath}`);
    }
  });

  it('validates multi-step trip planner inputs, dates, traveler bounds, and budget formatting', () => {
    assert.equal(parseBudgetInr('25,000'), 25000);
    assert.equal(parseBudgetInr('abc'), null);
    assert.equal(formatInrAmount(45000), '₹45,000');

    // Invalid Step 1: empty city, no destination, past dates, reversed dates
    const badStep1 = validateStep(
      1,
      {
        ...DEFAULT_TRIP_PLAN_FORM,
        startingCity: '',
        selectedDestinationSlugs: [],
        customDestinationNotes: '',
        timingMode: 'dates',
        startDate: '2026-01-01',
        endDate: '2025-12-30',
        adults: 0,
      },
      { todayIso: '2026-11-28' },
    );
    assert.ok(badStep1.startingCity);
    assert.ok(badStep1.destinationPreferences);
    assert.ok(badStep1.startDate);
    assert.ok(badStep1.endDate);
    assert.ok(badStep1.adults);

    // Invalid Step 2: budget below minimum
    const badStep2 = validateStep(2, {
      ...DEFAULT_TRIP_PLAN_FORM,
      totalBudgetInr: '500',
    });
    assert.ok(badStep2.totalBudgetInr);

    // Valid complete form produces normalized payload
    const validForm = {
      ...DEFAULT_TRIP_PLAN_FORM,
      startingCity: 'Bhubaneswar',
      selectedDestinationSlugs: ['puri', 'konark'],
      timingMode: 'duration' as const,
      durationDays: 4,
      adults: 2,
      children: 1,
      totalBudgetInr: '36000',
      budgetScope: 'group' as const,
      interests: ['temples-pilgrimage' as const, 'beaches' as const],
    };

    const validation = validateAllSteps(validForm, { todayIso: '2026-11-28' });
    assert.equal(validation.isValid, true);
    assert.equal(validation.firstInvalidStep, null);

    const payload = buildTripPlanPayload(validForm);
    assert.equal(payload.basicInfo.travelers.total, 3);
    assert.equal(payload.budgetAndStay.budgetAmountInr, 36000);
    assert.equal(payload.basicInfo.selectedDestinations.length, 2);
  });

  it('builds safe HTTPS Google Maps URLs and renders non-blocking map fallback when Maps API key is unset', () => {
    const puriCoords = resolveDestinationCoordinates('puri');
    const konarkCoords = resolveDestinationCoordinates('konark');
    const chilikaCoords = resolveDestinationCoordinates('chilika-lake');

    const placeUrl = buildGoogleMapsPlaceUrl('Puri', puriCoords);
    assert.ok(placeUrl.startsWith('https://www.google.com/maps/search/'));
    assert.ok(placeUrl.includes('19.8135'));

    const dirUrl = buildGoogleMapsDirectionsUrl({
      origin: 'Bhubaneswar',
      destinationName: 'Konark',
      destinationCoordinates: konarkCoords,
      travelMode: mapPlannerTransportToDirectionsMode('train'),
    });
    assert.ok(dirUrl.startsWith('https://www.google.com/maps/dir/'));
    assert.ok(dirUrl.includes('travelmode=transit'));

    const multiStopUrl = buildGoogleMapsMultiStopRouteUrl({
      origin: 'Bhubaneswar',
      stops: [
        { name: 'Puri', coordinates: puriCoords },
        { name: 'Konark', coordinates: konarkCoords },
        { name: 'Chilika Lake', coordinates: chilikaCoords },
      ],
      travelMode: 'driving',
    });
    assert.ok(multiStopUrl?.startsWith('https://www.google.com/maps/dir/'));
    assert.ok(multiStopUrl?.includes('waypoints='));

    // When VITE_GOOGLE_MAPS_API_KEY is unset, map renders graceful external fallback links
    const fallbackHtml = renderToStaticMarkup(
      <MemoryRouter>
        <OdishaDestinationsMap
          stops={[
            {
              slug: 'puri',
              name: 'Puri',
              region: 'Coastal Odisha',
              coordinates: puriCoords,
              detailHref: '/destinations/puri',
            },
          ]}
          originLabel="Bhubaneswar"
        />
      </MemoryRouter>,
    );
    assert.ok(fallbackHtml.includes('https://www.google.com/maps/'));
    assert.ok(fallbackHtml.includes('Directions'));
    assert.ok(fallbackHtml.includes('Puri'));
  });

  it('computes deterministic per-person vs group INR budgets cleanly via POST /api/v1/itineraries/estimate-budget', async () => {
    const app = createApp({
      config: loadConfig({
        NODE_ENV: 'test',
        JWT_SECRET: 'test-jwt-secret-key-for-phase9-budget-tests-min-32-chars',
      }),
      store: new EphemeralAuthItineraryStore(),
    });

    const basePayload = {
      startingCity: 'Kolkata',
      destinationSlugs: ['puri', 'konark'],
      timingMode: 'duration',
      durationDays: 4,
      travelers: { adults: 3, children: 1 },
      budget: {
        amountInr: 12000,
        scope: 'per-person',
        includesTravelToOdisha: true,
        flexibility: 'moderate',
        accommodationTier: 'standard',
        priorityBalance: 'balanced',
      },
      transportation: { mode: 'train', costBasis: 'estimated' },
      style: {
        interests: ['temples-pilgrimage', 'beaches'],
        travelCompanion: 'family',
        travelPace: 'balanced',
      },
    };

    const perPersonRes = await request(app)
      .post('/api/v1/itineraries/estimate-budget')
      .send(basePayload);
    assert.equal(perPersonRes.status, 200);
    assert.equal(perPersonRes.body.success, true);
    assert.equal(perPersonRes.body.data.budget.travelers.total, 4);
    assert.equal(perPersonRes.body.data.budget.effectiveGroupBudgetInr, 48000);
    assert.equal(perPersonRes.body.data.budget.categories.length, 7);

    // Same INR figure (12000) as a GROUP budget for 4 people must flag a clear shortfall
    const groupRes = await request(app)
      .post('/api/v1/itineraries/estimate-budget')
      .send({
        ...basePayload,
        budget: { ...basePayload.budget, scope: 'group' },
      });
    assert.equal(groupRes.status, 200);
    assert.equal(groupRes.body.data.budget.effectiveGroupBudgetInr, 12000);
    assert.ok(groupRes.body.data.budget.shortfallInr > 0);
    assert.equal(groupRes.body.data.budget.budgetStatus, 'over-budget');
    assert.ok(groupRes.body.data.budget.lowerCostAlternatives.length > 0);
  });

  it('preserves specific API error details and status-aware non-JSON error diagnostics in parseApiResponse', async () => {
    const validationResponse = new Response(
      JSON.stringify({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request input.',
          details: [{ field: 'body.durationDays', message: 'AI generation supports trips up to 21 days.' }],
        },
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );

    await assert.rejects(
      () => parseApiResponse(validationResponse, 'Fallback message'),
      (err: unknown) => {
        assert.ok(err instanceof ApiClientError);
        assert.equal(err.code, 'VALIDATION_ERROR');
        assert.equal(err.details[0]?.path, 'body.durationDays');
        assert.match(err.details[0]?.message ?? '', /21 days/);
        return true;
      },
    );

    const gatewayTimeoutResponse = new Response('<html>504 Gateway Timeout</html>', {
      status: 504,
      headers: { 'Content-Type': 'text/html' },
    });

    await assert.rejects(
      () => parseApiResponse(gatewayTimeoutResponse, 'Unable to generate your itinerary right now.'),
      (err: unknown) => {
        assert.ok(err instanceof ApiClientError);
        assert.equal(err.code, 'AI_TIMEOUT');
        assert.match(err.message, /timed out/i);
        return true;
      },
    );
  });
});
