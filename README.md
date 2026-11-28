# Odisha Explorer AI — Smart Odisha Travel Planner

A full-stack travel discovery, AI itinerary planning, deterministic INR budget estimation, and saved-trip management web application dedicated to Odisha, India.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, and `@vis.gl/react-google-maps`.
- **Backend (`server/` & `server.ts`)**: Node.js 22+, Express 4, MongoDB + Mongoose 9, Zod request validation, Helmet security headers, strict CORS allowlist, NoSQL operator rejection, bcryptjs password hashing, JWT authentication, and per-route rate limiting.
- **API Layer (`/api/v1/*`)**:
  - `GET /api/v1/health` & `GET /api/v1/ready` — liveness and MongoDB readiness checks.
  - `GET /api/v1/destinations` & `GET /api/v1/destinations/:slug` — public listing, search, region/category/budget filtering, sorting, pagination, alias resolution, and curated landmark coordinates.
  - `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me` — traveler authentication with bcrypt password hashing and server-signed JWTs.
  - `POST /api/v1/itineraries/generate` — server-side Gemini structured JSON itinerary generation with geographical clustering, schema validation/repair, deterministic INR budgeting, and explicit opt-in sample-data fallback.
  - `POST /api/v1/itineraries/estimate-budget` — stateless deterministic INR budget calculation (no AI calls).
  - `GET/POST /api/v1/itineraries`, `GET/PATCH/DELETE /api/v1/itineraries/:id`, `POST /api/v1/itineraries/:id/duplicate` — JWT-protected saved trips with strict server-side ownership verification.
  - `GET /api/v1/external/weather/:slug` — server-proxied live weather forecasts (Google Maps Platform Weather API primary, OpenWeather optional fallback) with 15-minute caching, timeouts, rate limiting, and weather-aware alternative activities.

---

## Implemented Features

1. **Curated Odisha Destination Discovery**: 12 destinations across coastal, central, northern, western, and highland Odisha with search, category/region/budget filtering, sorting, nearby stop recommendations, and detail guides.
2. **Smart Multi-Step Trip Planner (`/plan-trip`)**: 5-step validated planner covering starting city, destinations, dates or duration, travelers, INR budget scope, accommodation tier, transport mode, interests, pace, and dietary/accessibility notes.
3. **AI Itinerary Engine & Deterministic INR Budget Calculator (`/plan-trip`, `/budget`)**:
   - Server-only Gemini structured JSON generation grounded in eligible Odisha catalog destinations.
   - Independent server-side 7-category INR budget calculator distinguishing per-person, per-room, per-night, and group expenses, flagging shortfalls, and computing deterministic lower-cost alternatives without silently changing user constraints.
4. **Traveler Accounts & Saved Trips (`/login`, `/register`, `/my-trips`)**:
   - Public destination exploration without registration.
   - Authenticated private trip persistence (open, edit, duplicate, delete with confirmation, print brief, export `.txt` and `.json`).
   - JWT tokens kept in React memory only (never stored in `localStorage` or `sessionStorage`).
5. **Interactive Maps & Live Weather**:
   - Interactive Google Maps with Advanced Markers, InfoWindows, and multi-stop Google Maps directions links across Explore Destinations, Destination Detail, Generated Itineraries, and My Trips.
   - Graceful fallback to direct external Google Maps URLs when `VITE_GOOGLE_MAPS_API_KEY` is unconfigured or quota-limited.
   - Server-proxied live weather with observation/fetch timestamps, explicit forecast limitations, and indoor/timing alternatives; honestly discloses unavailability when no weather key is configured.

---

## Local Setup

### Prerequisites
- Node.js `22.x` or later
- Optional: MongoDB 7+ (local or Atlas) for persistent user accounts and saved itineraries

### Install & Run
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env with your local values (never commit .env)

# 3. (Optional) Seed the 12 Odisha destinations into MongoDB
npm run seed:destinations

# 4. Start the full-stack development server on http://localhost:3000
npm run dev
```

---

## Environment Variables

See `.env.example` for placeholders. **Never expose server-only secrets via `VITE_*` variables.**

| Variable | Scope | Required | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | Server | No (`development`) | `development`, `test`, or `production` |
| `PORT` | Server | No (`3000`) | HTTP port bound on `0.0.0.0` |
| `APP_URL` / `CORS_ORIGINS` | Server | Yes (prod) | Allowed origin(s) for API CORS |
| `MONGODB_URI` | Server | Yes (prod) | MongoDB connection string (falls back to read-only seed + ephemeral dev store in non-production when unset) |
| `MONGODB_DB_NAME` | Server | No (`odisha_explorer`) | MongoDB database name |
| `JWT_SECRET` | Server | Yes (prod) | Random 32+ character signing secret for traveler JWTs |
| `JWT_EXPIRES_IN` | Server | No (`7d`) | JWT token expiration window |
| `ALLOW_SEED_FALLBACK` | Server | No (`true` dev) | Set `false` in production to require live MongoDB |
| `GEMINI_API_KEY` | Server | Optional | Server-side Gemini API key for AI itinerary generation |
| `GEMINI_MODEL` | Server | No | Gemini model identifier |
| `AI_TIMEOUT_MS` / `AI_RATE_LIMIT_MAX_REQUESTS` | Server | No | Timeout (`25000`ms) & rate limit (`15`/window) for `/itineraries/generate` |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser | Optional | **HTTP-referrer-restricted** Google Maps JS API key for embedded maps |
| `VITE_GOOGLE_MAPS_MAP_ID` | Browser | No (`DEMO_MAP_ID`) | Google Maps Map ID for Advanced Markers |
| `WEATHER_API_KEY` / `GOOGLE_MAPS_API_KEY` | Server | Optional | **IP-restricted** server key for Google Maps Platform Weather API |
| `OPENWEATHER_API_KEY` | Server | Optional | Optional fallback weather provider key |
| `WEATHER_PROVIDER` | Server | No (`auto`) | `auto`, `google-weather`, or `openweather` |
| `EXTERNAL_API_TIMEOUT_MS` / `EXTERNAL_API_RATE_LIMIT_MAX_REQUESTS` | Server | No | Timeout (`8000`ms) & rate limit (`40`/window) for `/external/*` |

---

## Testing & Verification

```bash
# TypeScript type-check (lint)
npm run lint

# Run all backend + frontend unit and API integration tests
npm test

# Run backend or frontend suites individually
npm run test:backend
npm run test:frontend

# Production Vite build
npm run build
```

GitHub Actions (`.github/workflows/ci.yml`) automatically runs the `VITE_` secret-hygiene check, `npm run lint`, `npm test`, and `npm run build` on pushes and pull requests.

---

## Docker & Deployment

### Single Container Build
```bash
docker build \
  --build-arg VITE_GOOGLE_MAPS_API_KEY="YOUR_RESTRICTED_BROWSER_KEY" \
  -t odisha-explorer-ai .

docker run --rm -p 3000:3000 \
  --env-file .env \
  odisha-explorer-ai
```

### Local Full-Stack Compose (App + MongoDB 7)
```bash
# Ensure JWT_SECRET (>= 32 chars) is exported or set in .env
docker compose up --build
```

The production `Dockerfile` uses a multi-stage Node 22 Alpine build, runs as the non-root `node` user, exposes port `3000`, includes an HTTP `HEALTHCHECK` on `/api/v1/health`, and starts via `node server.ts`.

---

## Known Limitations & Pre-Production Notes

- **Non-live travel data**: Destination guides and deterministic INR budgets are planning estimates only—this app does **not** claim live hotel availability, ticket prices, rail/bus schedules, or monument opening hours.
- **Session persistence on reload**: For stronger XSS token hygiene, JWT tokens are intentionally held in React memory (not `localStorage`), meaning a full browser refresh signs the traveler out unless HttpOnly cookie refresh sessions are added later.
- **Contact form delivery**: `/contact` performs client-side validation only and does not transmit emails; wire an authenticated email provider (e.g., Postmark/SES/Resend) before enabling support intake.
- **External service provisioning**: Real persistence requires a reachable `MONGODB_URI`, live AI generation requires `GEMINI_API_KEY`, live weather requires `WEATHER_API_KEY` (or `OPENWEATHER_API_KEY`), and embedded maps require a referrer-restricted `VITE_GOOGLE_MAPS_API_KEY`.
- **Browser E2E testing**: Automated tests cover backend APIs, models, auth/ownership, AI/budget logic, weather/map fallbacks, and SSR route rendering; interactive real-browser E2E testing (e.g., Playwright across mobile/tablet/desktop viewports) is not yet configured in CI.
