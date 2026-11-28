import { parseApiResponse } from '@/src/services/authService';
import { ApiClientError } from '@/src/types/auth';
import type {
  DestinationCoordinates,
  DestinationWeatherForecast,
  ExternalTravelMode,
  MapStopPoint,
} from '@/src/types/externalData';
import type { TransportMode } from '@/src/types/tripPlanner';

/**
 * Separated External Data Service (Maps URL builders, Maps SDK config, & Weather API client).
 * Keeps all external API communication and URL construction cleanly decoupled from UI components.
 */

export class ExternalDataServiceError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'EXTERNAL_DATA_ERROR', status = 500) {
    super(message);
    this.name = 'ExternalDataServiceError';
    this.code = code;
    this.status = status;
  }
}

export const ODISHA_DEFAULT_MAP_CENTER: DestinationCoordinates = {
  lat: 20.2961,
  lng: 85.8245,
};

/**
 * Curated landmark / town-center coordinates for the 12 Odisha destinations.
 * Used as fallback orientation coordinates when offline or rendering saved trips by slug.
 */
export const ODISHA_DESTINATION_COORDINATES: Record<string, DestinationCoordinates> = {
  puri: { lat: 19.8135, lng: 85.8312 },
  konark: { lat: 19.8876, lng: 86.0945 },
  bhubaneswar: { lat: 20.2961, lng: 85.8245 },
  'chilika-lake': { lat: 19.6716, lng: 85.4414 },
  cuttack: { lat: 20.4625, lng: 85.883 },
  'similipal-national-park': { lat: 21.75, lng: 86.3333 },
  daringbadi: { lat: 19.9102, lng: 84.1328 },
  'gopalpur-beach': { lat: 19.2647, lng: 84.9061 },
  dhauli: { lat: 20.1924, lng: 85.8395 },
  'udayagiri-khandagiri-caves': { lat: 20.2633, lng: 85.7859 },
  'hirakud-dam': { lat: 21.5705, lng: 83.8712 },
  koraput: { lat: 18.8135, lng: 82.7123 },
};

export function resolveDestinationCoordinates(
  slug: string,
  explicit?: DestinationCoordinates,
): DestinationCoordinates {
  if (
    explicit &&
    Number.isFinite(explicit.lat) &&
    Number.isFinite(explicit.lng) &&
    explicit.lat >= -90 &&
    explicit.lat <= 90 &&
    explicit.lng >= -180 &&
    explicit.lng <= 180
  ) {
    return explicit;
  }
  return ODISHA_DESTINATION_COORDINATES[slug] ?? ODISHA_DEFAULT_MAP_CENTER;
}

export interface EmbeddedMapsConfig {
  apiKey: string;
  mapId: string;
  isConfigured: boolean;
}

/**
 * Reads the HTTP-referrer-restricted browser key for Google Maps JavaScript SDK.
 * Never hardcodes credentials or logs key values.
 */
export function getEmbeddedMapsConfig(): EmbeddedMapsConfig {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const rawKey = (env?.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
  const isPlaceholder =
    !rawKey ||
    rawKey.includes('YOUR_GOOGLE_MAPS') ||
    rawKey.includes('REPLACE_WITH');
  const apiKey = isPlaceholder ? '' : rawKey;
  const rawMapId = (env?.VITE_GOOGLE_MAPS_MAP_ID ?? '').trim();

  return {
    apiKey,
    mapId: rawMapId || 'DEMO_MAP_ID',
    isConfigured: Boolean(apiKey),
  };
}

export function mapPlannerTransportToDirectionsMode(mode?: TransportMode): ExternalTravelMode {
  if (mode === 'train' || mode === 'bus' || mode === 'public-transport') {
    return 'transit';
  }
  return 'driving';
}

function formatCoordinatePair(coords: DestinationCoordinates): string {
  return `${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}`;
}

/**
 * Generates a safe HTTPS Google Maps URL for viewing a single destination location.
 */
export function buildGoogleMapsPlaceUrl(
  name: string,
  coordinates?: DestinationCoordinates,
): string {
  const url = new URL('https://www.google.com/maps/search/');
  url.searchParams.set('api', '1');
  if (coordinates) {
    url.searchParams.set('query', formatCoordinatePair(coordinates));
  } else {
    url.searchParams.set('query', `${name.trim()}, Odisha, India`);
  }
  return url.toString();
}

/**
 * Generates a safe HTTPS Google Maps directions link between an optional origin and a destination.
 */
export function buildGoogleMapsDirectionsUrl(options: {
  origin?: string;
  destinationName: string;
  destinationCoordinates?: DestinationCoordinates;
  travelMode?: ExternalTravelMode;
}): string {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  if (options.origin?.trim()) {
    url.searchParams.set('origin', options.origin.trim());
  }
  url.searchParams.set(
    'destination',
    options.destinationCoordinates
      ? formatCoordinatePair(options.destinationCoordinates)
      : `${options.destinationName.trim()}, Odisha, India`,
  );
  if (options.travelMode) {
    url.searchParams.set('travelmode', options.travelMode);
  }
  return url.toString();
}

/**
 * Generates a safe HTTPS Google Maps multi-stop route link for an Odisha itinerary.
 * Google Maps URLs support up to 9 intermediate waypoints.
 */
export function buildGoogleMapsMultiStopRouteUrl(options: {
  origin?: string;
  stops: Array<Pick<MapStopPoint, 'name' | 'coordinates'>>;
  travelMode?: ExternalTravelMode;
}): string | null {
  if (options.stops.length === 0) return null;

  if (options.stops.length === 1) {
    return buildGoogleMapsDirectionsUrl({
      origin: options.origin,
      destinationName: options.stops[0].name,
      destinationCoordinates: options.stops[0].coordinates,
      travelMode: options.travelMode,
    });
  }

  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');

  const trimmedOrigin = options.origin?.trim();
  const lastStop = options.stops[options.stops.length - 1];

  if (trimmedOrigin) {
    url.searchParams.set('origin', trimmedOrigin);
    const intermediates = options.stops.slice(0, -1).slice(0, 9);
    if (intermediates.length > 0) {
      url.searchParams.set(
        'waypoints',
        intermediates.map((s) => formatCoordinatePair(s.coordinates)).join('|'),
      );
    }
  } else {
    url.searchParams.set('origin', formatCoordinatePair(options.stops[0].coordinates));
    const intermediates = options.stops.slice(1, -1).slice(0, 9);
    if (intermediates.length > 0) {
      url.searchParams.set(
        'waypoints',
        intermediates.map((s) => formatCoordinatePair(s.coordinates)).join('|'),
      );
    }
  }

  url.searchParams.set('destination', formatCoordinatePair(lastStop.coordinates));
  if (options.travelMode) {
    url.searchParams.set('travelmode', options.travelMode);
  }

  return url.toString();
}

/**
 * Fetches live weather forecast for a curated Odisha destination via the backend proxy.
 * Never invokes third-party weather APIs directly from the browser.
 */
export async function fetchDestinationWeather(
  slug: string,
  options?: { days?: number; signal?: AbortSignal },
): Promise<DestinationWeatherForecast> {
  const cleanSlug = slug.trim().toLowerCase();
  const days = Math.min(5, Math.max(1, Math.round(options?.days ?? 3)));
  const url = `/api/v1/external/weather/${encodeURIComponent(cleanSlug)}?days=${days}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ExternalDataServiceError(
      'Unable to reach the weather service right now. Check your network connection and try again.',
      'NETWORK_ERROR',
      0,
    );
  }

  try {
    const parsed = await parseApiResponse<DestinationWeatherForecast>(
      response,
      'Live weather data is currently unavailable.',
    );
    return parsed.data;
  } catch (err) {
    if (err instanceof ApiClientError) {
      if (
        err.status === 429 &&
        (err.code === 'EXTERNAL_QUOTA_EXCEEDED' || err.code === 'RESOURCE_EXHAUSTED')
      ) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
      throw new ExternalDataServiceError(err.message, err.code, err.status);
    }
    throw new ExternalDataServiceError(
      'Unexpected response while loading weather data.',
      'UNKNOWN_WEATHER_ERROR',
      response.status,
    );
  }
}
