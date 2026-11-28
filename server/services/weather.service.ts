import type { AppConfig } from '../config/env.ts';
import {
  WEATHER_ALTERNATIVE_ACTIVITIES,
  type DestinationCoordinates,
} from '../data/destinationCoordinates.ts';
import { AppError } from '../utils/AppError.ts';
import type { DestinationService } from './destination.service.ts';

export interface WeatherCurrentSnapshot {
  observationTime: string;
  conditionText: string;
  conditionType: string;
  temperatureC: number;
  feelsLikeC: number;
  humidityPercent: number;
  windKmh: number;
  precipitationProbabilityPercent: number;
  uvIndex: number | null;
}

export interface WeatherDailySnapshot {
  date: string;
  conditionText: string;
  conditionType: string;
  minTempC: number;
  maxTempC: number;
  precipitationProbabilityPercent: number;
  humidityPercent: number | null;
  windKmh: number | null;
}

export interface ProviderWeatherSnapshot {
  provider: 'google-weather' | 'openweather';
  providerLabel: string;
  timeZone: string;
  current: WeatherCurrentSnapshot;
  daily: WeatherDailySnapshot[];
}

export interface WeatherActivityGuidance {
  severity: 'favorable' | 'advisory' | 'caution';
  headline: string;
  reasons: string[];
  suggestions: string[];
}

export interface DestinationWeatherForecast {
  destination: {
    slug: string;
    name: string;
    region: string;
    coordinates: DestinationCoordinates;
  };
  provider: 'google-weather' | 'openweather';
  providerLabel: string;
  fetchedAt: string;
  observationTime: string;
  timeZone: string;
  cached: boolean;
  current: WeatherCurrentSnapshot;
  daily: WeatherDailySnapshot[];
  activityGuidance: WeatherActivityGuidance;
  limitations: string[];
}

export interface WeatherProviderClient {
  readonly isConfigured: boolean;
  readonly providerName: 'google-weather' | 'openweather' | 'unconfigured';
  fetchForecast(params: {
    lat: number;
    lng: number;
    days: number;
    timeoutMs: number;
  }): Promise<ProviderWeatherSnapshot>;
}

const GMP_ATTRIBUTION_HEADER = 'gmp_mcp_codeassist_v1_aistudio';
const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
  fetchImpl: typeof fetch = fetch,
): Promise<{ status: number; ok: boolean; body: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });

    const text = await response.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return { status: response.status, ok: response.ok, body };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AppError(
        `Weather service request timed out after ${Math.round(timeoutMs / 1000)}s.`,
        504,
        'WEATHER_TIMEOUT',
      );
    }
    throw new AppError(
      'Unable to reach the external weather service right now.',
      503,
      'WEATHER_UPSTREAM_UNREACHABLE',
    );
  } finally {
    clearTimeout(timer);
  }
}

function classifyUpstreamFailure(status: number, body: unknown, providerLabel: string): AppError {
  const errObj =
    body && typeof body === 'object' && 'error' in body
      ? (body as { error?: { status?: string; message?: string } }).error
      : undefined;

  if (status === 429 || errObj?.status === 'RESOURCE_EXHAUSTED') {
    return new AppError(
      `${providerLabel} quota or rate limit was reached. Live weather is temporarily unavailable.`,
      429,
      'EXTERNAL_QUOTA_EXCEEDED',
    );
  }

  if (status === 401 || status === 403) {
    return new AppError(
      `${providerLabel} rejected the configured server credentials. Check API key restrictions and enabled APIs.`,
      503,
      'WEATHER_AUTH_ERROR',
    );
  }

  return new AppError(
    `${providerLabel} returned an unexpected error (HTTP ${status}). Live weather is temporarily unavailable.`,
    502,
    'WEATHER_UPSTREAM_ERROR',
  );
}

function formatGoogleDisplayDate(
  displayDate?: { year?: number; month?: number; day?: number },
  fallbackIso?: string,
): string {
  if (
    displayDate &&
    typeof displayDate.year === 'number' &&
    typeof displayDate.month === 'number' &&
    typeof displayDate.day === 'number'
  ) {
    const mm = String(displayDate.month).padStart(2, '0');
    const dd = String(displayDate.day).padStart(2, '0');
    return `${displayDate.year}-${mm}-${dd}`;
  }
  if (fallbackIso) {
    return fallbackIso.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export class GoogleMapsWeatherClient implements WeatherProviderClient {
  readonly isConfigured: boolean;
  readonly providerName = 'google-weather' as const;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;

  constructor(apiKey: string, fetchImpl: typeof fetch = fetch) {
    this.apiKey = apiKey.trim();
    this.isConfigured = Boolean(this.apiKey);
    this.fetchImpl = fetchImpl;
  }

  async fetchForecast(params: {
    lat: number;
    lng: number;
    days: number;
    timeoutMs: number;
  }): Promise<ProviderWeatherSnapshot> {
    if (!this.isConfigured) {
      throw new AppError(
        'Live weather forecasting is not configured on this server.',
        503,
        'WEATHER_UNCONFIGURED',
      );
    }

    const currentUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
    currentUrl.searchParams.set('key', this.apiKey);
    currentUrl.searchParams.set('location.latitude', String(params.lat));
    currentUrl.searchParams.set('location.longitude', String(params.lng));
    currentUrl.searchParams.set('unitsSystem', 'METRIC');

    const dailyUrl = new URL('https://weather.googleapis.com/v1/forecast/days:lookup');
    dailyUrl.searchParams.set('key', this.apiKey);
    dailyUrl.searchParams.set('location.latitude', String(params.lat));
    dailyUrl.searchParams.set('location.longitude', String(params.lng));
    dailyUrl.searchParams.set('days', String(params.days));
    dailyUrl.searchParams.set('pageSize', String(params.days));
    dailyUrl.searchParams.set('unitsSystem', 'METRIC');

    const headers = {
      'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_HEADER,
    };

    const [currentRes, dailyRes] = await Promise.all([
      fetchJsonWithTimeout(currentUrl.toString(), headers, params.timeoutMs, this.fetchImpl),
      fetchJsonWithTimeout(dailyUrl.toString(), headers, params.timeoutMs, this.fetchImpl),
    ]);

    if (!currentRes.ok) {
      throw classifyUpstreamFailure(currentRes.status, currentRes.body, 'Google Weather API');
    }
    if (!dailyRes.ok) {
      throw classifyUpstreamFailure(dailyRes.status, dailyRes.body, 'Google Weather API');
    }

    const currentRaw = currentRes.body as Record<string, unknown> | null;
    const dailyRaw = dailyRes.body as Record<string, unknown> | null;

    if (!currentRaw || typeof currentRaw !== 'object' || !dailyRaw || typeof dailyRaw !== 'object') {
      throw new AppError(
        'Google Weather API returned an unreadable payload.',
        502,
        'WEATHER_UPSTREAM_ERROR',
      );
    }

    const tempObj = currentRaw.temperature as { degrees?: number } | undefined;
    const feelsObj = currentRaw.feelsLikeTemperature as { degrees?: number } | undefined;
    const condObj = currentRaw.weatherCondition as
      | { type?: string; description?: { text?: string } }
      | undefined;
    const precipObj = currentRaw.precipitation as
      | { probability?: { percent?: number } }
      | undefined;
    const windObj = currentRaw.wind as { speed?: { value?: number } } | undefined;
    const tzObj = currentRaw.timeZone as { id?: string } | undefined;

    if (typeof tempObj?.degrees !== 'number') {
      throw new AppError(
        'Google Weather API returned incomplete temperature measurements.',
        502,
        'WEATHER_UPSTREAM_ERROR',
      );
    }

    const current: WeatherCurrentSnapshot = {
      observationTime:
        typeof currentRaw.currentTime === 'string'
          ? currentRaw.currentTime
          : new Date().toISOString(),
      conditionText: condObj?.description?.text?.trim() || 'Observed conditions',
      conditionType: condObj?.type || 'UNKNOWN',
      temperatureC: Number(tempObj.degrees.toFixed(1)),
      feelsLikeC: Number((feelsObj?.degrees ?? tempObj.degrees).toFixed(1)),
      humidityPercent:
        typeof currentRaw.relativeHumidity === 'number'
          ? Math.round(currentRaw.relativeHumidity)
          : 0,
      windKmh: typeof windObj?.speed?.value === 'number' ? Math.round(windObj.speed.value) : 0,
      precipitationProbabilityPercent:
        typeof precipObj?.probability?.percent === 'number'
          ? Math.round(precipObj.probability.percent)
          : 0,
      uvIndex: typeof currentRaw.uvIndex === 'number' ? Math.round(currentRaw.uvIndex) : null,
    };

    const rawDays = Array.isArray(dailyRaw.forecastDays) ? dailyRaw.forecastDays : [];
    const daily: WeatherDailySnapshot[] = rawDays
      .slice(0, params.days)
      .map((entry) => {
        const dayObj = entry as Record<string, unknown>;
        const daytime = dayObj.daytimeForecast as
          | {
              weatherCondition?: { type?: string; description?: { text?: string } };
              precipitation?: { probability?: { percent?: number } };
              relativeHumidity?: number;
              wind?: { speed?: { value?: number } };
            }
          | undefined;
        const maxTemp = dayObj.maxTemperature as { degrees?: number } | undefined;
        const minTemp = dayObj.minTemperature as { degrees?: number } | undefined;
        const interval = dayObj.interval as { startTime?: string } | undefined;
        const displayDate = dayObj.displayDate as
          | { year?: number; month?: number; day?: number }
          | undefined;

        return {
          date: formatGoogleDisplayDate(displayDate, interval?.startTime),
          conditionText: daytime?.weatherCondition?.description?.text?.trim() || 'Forecast',
          conditionType: daytime?.weatherCondition?.type || 'UNKNOWN',
          minTempC: Number((minTemp?.degrees ?? current.temperatureC).toFixed(1)),
          maxTempC: Number((maxTemp?.degrees ?? current.temperatureC).toFixed(1)),
          precipitationProbabilityPercent:
            typeof daytime?.precipitation?.probability?.percent === 'number'
              ? Math.round(daytime.precipitation.probability.percent)
              : 0,
          humidityPercent:
            typeof daytime?.relativeHumidity === 'number'
              ? Math.round(daytime.relativeHumidity)
              : null,
          windKmh:
            typeof daytime?.wind?.speed?.value === 'number'
              ? Math.round(daytime.wind.speed.value)
              : null,
        };
      });

    return {
      provider: 'google-weather',
      providerLabel: 'Google Maps Platform Weather API',
      timeZone: tzObj?.id || 'Asia/Kolkata',
      current,
      daily,
    };
  }
}

export class OpenWeatherClient implements WeatherProviderClient {
  readonly isConfigured: boolean;
  readonly providerName = 'openweather' as const;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;

  constructor(apiKey: string, fetchImpl: typeof fetch = fetch) {
    this.apiKey = apiKey.trim();
    this.isConfigured = Boolean(this.apiKey);
    this.fetchImpl = fetchImpl;
  }

  async fetchForecast(params: {
    lat: number;
    lng: number;
    days: number;
    timeoutMs: number;
  }): Promise<ProviderWeatherSnapshot> {
    if (!this.isConfigured) {
      throw new AppError(
        'Live weather forecasting is not configured on this server.',
        503,
        'WEATHER_UNCONFIGURED',
      );
    }

    const url = new URL('https://api.openweathermap.org/data/2.5/forecast');
    url.searchParams.set('lat', String(params.lat));
    url.searchParams.set('lon', String(params.lng));
    url.searchParams.set('units', 'metric');
    url.searchParams.set('appid', this.apiKey);

    const res = await fetchJsonWithTimeout(url.toString(), {}, params.timeoutMs, this.fetchImpl);
    if (!res.ok) {
      throw classifyUpstreamFailure(res.status, res.body, 'OpenWeather API');
    }

    const payload = res.body as {
      list?: Array<{
        dt?: number;
        dt_txt?: string;
        pop?: number;
        main?: { temp?: number; feels_like?: number; temp_min?: number; temp_max?: number; humidity?: number };
        wind?: { speed?: number };
        weather?: Array<{ main?: string; description?: string }>;
      }>;
    } | null;

    if (!payload || !Array.isArray(payload.list) || payload.list.length === 0) {
      throw new AppError('OpenWeather API returned an empty forecast.', 502, 'WEATHER_UPSTREAM_ERROR');
    }

    const first = payload.list[0];
    const currentTemp = typeof first.main?.temp === 'number' ? first.main.temp : 0;
    const current: WeatherCurrentSnapshot = {
      observationTime: first.dt ? new Date(first.dt * 1000).toISOString() : new Date().toISOString(),
      conditionText: first.weather?.[0]?.description
        ? first.weather[0].description.replace(/^\w/, (c) => c.toUpperCase())
        : first.weather?.[0]?.main || 'Forecast',
      conditionType: (first.weather?.[0]?.main || 'UNKNOWN').toUpperCase(),
      temperatureC: Number(currentTemp.toFixed(1)),
      feelsLikeC: Number((first.main?.feels_like ?? currentTemp).toFixed(1)),
      humidityPercent: Math.round(first.main?.humidity ?? 0),
      windKmh: Math.round((first.wind?.speed ?? 0) * 3.6),
      precipitationProbabilityPercent: Math.round((first.pop ?? 0) * 100),
      uvIndex: null,
    };

    const groupedByDate = new Map<string, typeof payload.list>();
    for (const slot of payload.list) {
      const dateKey = slot.dt_txt
        ? slot.dt_txt.slice(0, 10)
        : slot.dt
          ? new Date(slot.dt * 1000).toISOString().slice(0, 10)
          : '';
      if (!dateKey) continue;
      const bucket = groupedByDate.get(dateKey) ?? [];
      bucket.push(slot);
      groupedByDate.set(dateKey, bucket);
    }

    const daily: WeatherDailySnapshot[] = Array.from(groupedByDate.entries())
      .slice(0, params.days)
      .map(([date, slots]) => {
        const tempsMin = slots
          .map((s) => s.main?.temp_min ?? s.main?.temp)
          .filter((v): v is number => typeof v === 'number');
        const tempsMax = slots
          .map((s) => s.main?.temp_max ?? s.main?.temp)
          .filter((v): v is number => typeof v === 'number');
        const maxPop = Math.max(...slots.map((s) => Math.round((s.pop ?? 0) * 100)), 0);
        const midSlot = slots[Math.floor(slots.length / 2)] ?? slots[0];
        return {
          date,
          conditionText: midSlot.weather?.[0]?.description
            ? midSlot.weather[0].description.replace(/^\w/, (c) => c.toUpperCase())
            : midSlot.weather?.[0]?.main || 'Forecast',
          conditionType: (midSlot.weather?.[0]?.main || 'UNKNOWN').toUpperCase(),
          minTempC: Number((tempsMin.length ? Math.min(...tempsMin) : current.temperatureC).toFixed(1)),
          maxTempC: Number((tempsMax.length ? Math.max(...tempsMax) : current.temperatureC).toFixed(1)),
          precipitationProbabilityPercent: maxPop,
          humidityPercent:
            typeof midSlot.main?.humidity === 'number' ? Math.round(midSlot.main.humidity) : null,
          windKmh:
            typeof midSlot.wind?.speed === 'number'
              ? Math.round(midSlot.wind.speed * 3.6)
              : null,
        };
      });

    return {
      provider: 'openweather',
      providerLabel: 'OpenWeather 5-Day Forecast API',
      timeZone: 'Asia/Kolkata',
      current,
      daily,
    };
  }
}

export class UnconfiguredWeatherClient implements WeatherProviderClient {
  readonly isConfigured = false;
  readonly providerName = 'unconfigured' as const;

  async fetchForecast(): Promise<ProviderWeatherSnapshot> {
    throw new AppError(
      'Live weather forecasting is unavailable because no server weather API key is configured. Please refer to the destination seasonal guidance instead.',
      503,
      'WEATHER_UNCONFIGURED',
    );
  }
}

export function createWeatherClientFromConfig(
  cfg: Pick<AppConfig, 'weatherProvider' | 'weatherApiKey' | 'googleMapsServerApiKey' | 'openWeatherApiKey'>,
  fetchImpl: typeof fetch = fetch,
): WeatherProviderClient {
  const googleKey = cfg.weatherApiKey || cfg.googleMapsServerApiKey;
  const openWeatherKey = cfg.openWeatherApiKey;

  if (cfg.weatherProvider === 'openweather') {
    return openWeatherKey ? new OpenWeatherClient(openWeatherKey, fetchImpl) : new UnconfiguredWeatherClient();
  }

  if (cfg.weatherProvider === 'google-weather') {
    return googleKey ? new GoogleMapsWeatherClient(googleKey, fetchImpl) : new UnconfiguredWeatherClient();
  }

  if (googleKey) {
    return new GoogleMapsWeatherClient(googleKey, fetchImpl);
  }
  if (openWeatherKey) {
    return new OpenWeatherClient(openWeatherKey, fetchImpl);
  }
  return new UnconfiguredWeatherClient();
}

export function buildWeatherActivityGuidance(
  slug: string,
  destinationName: string,
  snapshot: ProviderWeatherSnapshot,
): WeatherActivityGuidance {
  const altBank = WEATHER_ALTERNATIVE_ACTIVITIES[slug] ?? {
    rainOrStorm: [
      `Prioritize sheltered cultural stops, museums, and local Odia dining around ${destinationName} during rain spells.`,
    ],
    highHeat: [
      `Plan outdoor heritage walks around ${destinationName} for early morning or sunset hours and rest indoors midday.`,
    ],
    strongWind: [
      `Avoid exposed coastal or hilltop edges around ${destinationName} during gusty conditions.`,
    ],
  };

  const maxPrecip = Math.max(
    snapshot.current.precipitationProbabilityPercent,
    ...snapshot.daily.map((d) => d.precipitationProbabilityPercent),
  );
  const maxTemp = Math.max(
    snapshot.current.temperatureC,
    snapshot.current.feelsLikeC,
    ...snapshot.daily.map((d) => d.maxTempC),
  );
  const maxWind = Math.max(
    snapshot.current.windKmh,
    ...snapshot.daily.map((d) => d.windKmh ?? 0),
  );
  const rainKeywords = /RAIN|STORM|SHOWER|DRIZZLE|THUNDER/i;
  const hasRainCondition =
    rainKeywords.test(snapshot.current.conditionType) ||
    rainKeywords.test(snapshot.current.conditionText) ||
    snapshot.daily.some(
      (d) => rainKeywords.test(d.conditionType) || rainKeywords.test(d.conditionText),
    );

  const reasons: string[] = [];
  const suggestions: string[] = [];
  let severity: WeatherActivityGuidance['severity'] = 'favorable';

  if (maxPrecip >= 40 || hasRainCondition) {
    severity = maxPrecip >= 65 ? 'caution' : 'advisory';
    reasons.push(
      `Forecast indicates rain or storm potential (up to ${maxPrecip}% precipitation probability).`,
    );
    suggestions.push(...altBank.rainOrStorm);
  }

  if (maxTemp >= 35) {
    if (severity === 'favorable') severity = 'advisory';
    if (maxTemp >= 39) severity = 'caution';
    reasons.push(`Forecast daytime highs or feels-like reach ${Math.round(maxTemp)}°C.`);
    suggestions.push(...altBank.highHeat);
  }

  if (maxWind >= 35) {
    if (severity === 'favorable') severity = 'advisory';
    reasons.push(`Forecast winds may reach ${Math.round(maxWind)} km/h.`);
    suggestions.push(...altBank.strongWind);
  }

  if (reasons.length === 0) {
    return {
      severity: 'favorable',
      headline: `Conditions look comfortable for outdoor exploration in ${destinationName}`,
      reasons: ['No heavy rain, extreme heat, or high-wind triggers appear in the near-term forecast.'],
      suggestions: [
        `Start outdoor sightseeing in ${destinationName} early for softer light and lighter crowds.`,
        'Carry drinking water and check local conditions again on the morning of travel.',
      ],
    };
  }

  return {
    severity,
    headline:
      severity === 'caution'
        ? `Plan flexible indoor alternatives in ${destinationName}`
        : `Weather-aware timing recommended for ${destinationName}`,
    reasons,
    suggestions: Array.from(new Set(suggestions)).slice(0, 4),
  };
}

const FORECAST_LIMITATIONS: string[] = [
  'Weather forecasts are short-range meteorological estimates and can shift quickly—especially along Odisha’s Bay of Bengal coast and Eastern Ghats hills.',
  'Always check official India Meteorological Department (IMD) advisories before coastal boating, waterfall trails, or wildlife sanctuary visits.',
  'Forecast data does NOT indicate live monument opening hours, temple entry status, sanctuary permit availability, or transport schedules.',
];

interface CachedForecastEntry {
  expiresAt: number;
  payload: DestinationWeatherForecast;
}

export class WeatherService {
  private readonly destinationService: DestinationService;
  private readonly providerClient: WeatherProviderClient;
  private readonly timeoutMs: number;
  private readonly cache = new Map<string, CachedForecastEntry>();

  constructor(
    destinationService: DestinationService,
    providerClient: WeatherProviderClient,
    timeoutMs: number,
  ) {
    this.destinationService = destinationService;
    this.providerClient = providerClient;
    this.timeoutMs = timeoutMs;
  }

  async getDestinationForecast(slug: string, days = 3): Promise<DestinationWeatherForecast> {
    // Always resolve destination from our validated catalog first (prevents arbitrary coordinate/URL abuse)
    const detail = await this.destinationService.getBySlug(slug);
    const dest = detail.destination;

    if (!this.providerClient.isConfigured) {
      throw new AppError(
        `Live weather forecasting for ${dest.name} is unavailable because no server weather API key is configured. Please refer to the curated seasonal guidance instead.`,
        503,
        'WEATHER_UNCONFIGURED',
      );
    }

    const cacheKey = `${dest.slug}:${days}`;
    const existing = this.cache.get(cacheKey);
    if (existing && existing.expiresAt > Date.now()) {
      return {
        ...existing.payload,
        cached: true,
      };
    }

    const snapshot = await this.providerClient.fetchForecast({
      lat: dest.coordinates.lat,
      lng: dest.coordinates.lng,
      days,
      timeoutMs: this.timeoutMs,
    });

    const fetchedAt = new Date().toISOString();
    const result: DestinationWeatherForecast = {
      destination: {
        slug: dest.slug,
        name: dest.name,
        region: dest.region,
        coordinates: dest.coordinates,
      },
      provider: snapshot.provider,
      providerLabel: snapshot.providerLabel,
      fetchedAt,
      observationTime: snapshot.current.observationTime,
      timeZone: snapshot.timeZone,
      cached: false,
      current: snapshot.current,
      daily: snapshot.daily,
      activityGuidance: buildWeatherActivityGuidance(dest.slug, dest.name, snapshot),
      limitations: FORECAST_LIMITATIONS,
    };

    this.cache.set(cacheKey, {
      expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
      payload: result,
    });

    return result;
  }
}
