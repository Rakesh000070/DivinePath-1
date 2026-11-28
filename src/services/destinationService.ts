import {
  DESTINATION_SLUG_ALIASES,
  TEMPORARY_DESTINATIONS,
} from '@/src/data/temporaryDestinations';
import type {
  Destination,
  DestinationDataSource,
  DestinationDetailResult,
  DestinationQueryParams,
  DestinationQueryResult,
} from '@/src/types/destination';

/**
 * Frontend Destination Data Service
 * ---------------------------------
 * Queries the Express `/api/v1/destinations` backend endpoints first and falls
 * back gracefully to the local dataset only if no backend server is reachable
 * (e.g., static preview or offline unit test).
 */

export class DestinationServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = 'DESTINATION_FETCH_ERROR') {
    super(message);
    this.name = 'DestinationServiceError';
    this.code = code;
  }
}

interface ApiListResponse {
  success: true;
  data: Destination[];
  meta?: {
    totalCount?: number;
    dataSource?: DestinationDataSource;
  };
}

interface ApiDetailResponse {
  success: true;
  data: {
    destination: Destination;
    nearbyDestinations: Destination[];
    resolvedFromAlias?: boolean;
  };
  meta?: {
    dataSource?: DestinationDataSource;
  };
}

function sortDestinations(
  items: Destination[],
  sort: DestinationQueryParams['sort'] = 'featured',
): Destination[] {
  const sorted = [...items];

  switch (sort) {
    case 'name-asc':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return sorted.sort((a, b) => b.name.localeCompare(a.name));
    case 'duration-short':
      return sorted.sort(
        (a, b) => a.suggestedDaysMin - b.suggestedDaysMin || a.name.localeCompare(b.name),
      );
    case 'duration-long':
      return sorted.sort(
        (a, b) => b.suggestedDaysMax - a.suggestedDaysMax || a.name.localeCompare(b.name),
      );
    case 'featured':
    default:
      return sorted.sort(
        (a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name),
      );
  }
}

function queryLocalFallback(params: DestinationQueryParams): DestinationQueryResult {
  const normalizedSearch = (params.search ?? '').trim().toLowerCase();

  const filtered = TEMPORARY_DESTINATIONS.filter((destination) => {
    if (params.category && params.category !== 'all' && destination.category !== params.category) {
      return false;
    }

    if (params.region && params.region !== 'all' && destination.regionSlug !== params.region) {
      return false;
    }

    if (params.budget && params.budget !== 'all' && destination.budgetTier !== params.budget) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const attractionText = destination.attractions
      .map((item) => `${item.name} ${item.summary}`)
      .join(' ')
      .toLowerCase();

    return (
      destination.name.toLowerCase().includes(normalizedSearch) ||
      destination.location.toLowerCase().includes(normalizedSearch) ||
      destination.district.toLowerCase().includes(normalizedSearch) ||
      destination.region.toLowerCase().includes(normalizedSearch) ||
      destination.categoryLabel.toLowerCase().includes(normalizedSearch) ||
      destination.budgetTierLabel.toLowerCase().includes(normalizedSearch) ||
      destination.shortDescription.toLowerCase().includes(normalizedSearch) ||
      attractionText.includes(normalizedSearch)
    );
  });

  return {
    destinations: sortDestinations(filtered, params.sort),
    totalCount: TEMPORARY_DESTINATIONS.length,
    dataSource: 'temporary-local-dataset',
  };
}

export async function fetchDestinations(
  params: DestinationQueryParams = {},
  options?: { signal?: AbortSignal; simulateError?: boolean },
): Promise<DestinationQueryResult> {
  if (options?.simulateError) {
    throw new DestinationServiceError(
      'Unable to load the destination directory right now. Please try again.',
      'TEMPORARY_SERVICE_UNAVAILABLE',
    );
  }

  if (typeof fetch === 'function' && typeof window !== 'undefined' && window.location?.origin) {
    const qs = new URLSearchParams();
    if (params.search?.trim()) qs.set('q', params.search.trim());
    if (params.category && params.category !== 'all') qs.set('category', params.category);
    if (params.region && params.region !== 'all') qs.set('region', params.region);
    if (params.budget && params.budget !== 'all') qs.set('budget', params.budget);
    if (params.sort) qs.set('sort', params.sort);

    const url = `/api/v1/destinations${qs.toString() ? `?${qs.toString()}` : ''}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: options?.signal,
      });

      if (response.ok) {
        const json = (await response.json()) as ApiListResponse;
        if (json.success && Array.isArray(json.data)) {
          return {
            destinations: json.data,
            totalCount: json.meta?.totalCount ?? json.data.length,
            dataSource: json.meta?.dataSource ?? 'seed-fallback',
          };
        }
      } else if (response.status >= 400 && response.status < 500) {
        const errJson = (await response.json().catch(() => null)) as {
          error?: { message?: string; code?: string };
        } | null;
        throw new DestinationServiceError(
          errJson?.error?.message ?? 'Invalid destination filter request.',
          errJson?.error?.code ?? 'BAD_REQUEST',
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      if (err instanceof DestinationServiceError) throw err;
      // Network/5xx fallback to local dataset keeps discovery responsive in static builds
    }
  }

  return queryLocalFallback(params);
}

export async function fetchDestinationBySlug(
  rawSlug: string,
  options?: { signal?: AbortSignal },
): Promise<DestinationDetailResult> {
  const normalizedSlug = rawSlug.trim().toLowerCase();

  if (
    normalizedSlug &&
    typeof fetch === 'function' &&
    typeof window !== 'undefined' &&
    window.location?.origin
  ) {
    try {
      const response = await fetch(`/api/v1/destinations/${encodeURIComponent(normalizedSlug)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: options?.signal,
      });

      if (response.status === 404 || response.status === 400) {
        return {
          destination: null,
          nearbyDestinations: [],
          dataSource: 'seed-fallback',
        };
      }

      if (response.ok) {
        const json = (await response.json()) as ApiDetailResponse;
        if (json.success && json.data?.destination) {
          return {
            destination: json.data.destination,
            nearbyDestinations: json.data.nearbyDestinations ?? [],
            resolvedFromAlias: json.data.resolvedFromAlias ?? false,
            dataSource: json.meta?.dataSource ?? 'seed-fallback',
          };
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      // Fallback below if backend is unreachable
    }
  }

  const canonicalSlug = DESTINATION_SLUG_ALIASES[normalizedSlug] ?? normalizedSlug;
  const resolvedFromAlias = canonicalSlug !== normalizedSlug;
  const destination =
    TEMPORARY_DESTINATIONS.find((item) => item.slug === canonicalSlug) ?? null;

  if (!destination) {
    return {
      destination: null,
      nearbyDestinations: [],
      dataSource: 'temporary-local-dataset',
    };
  }

  const nearbyDestinations = destination.nearbySlugs
    .map((slug) => TEMPORARY_DESTINATIONS.find((item) => item.slug === slug))
    .filter((item): item is Destination => Boolean(item));

  return {
    destination,
    nearbyDestinations,
    resolvedFromAlias,
    dataSource: 'temporary-local-dataset',
  };
}

export function getDestinationBySlugSync(rawSlug: string): Destination | undefined {
  const normalizedSlug = rawSlug.trim().toLowerCase();
  const canonicalSlug = DESTINATION_SLUG_ALIASES[normalizedSlug] ?? normalizedSlug;
  return TEMPORARY_DESTINATIONS.find((item) => item.slug === canonicalSlug);
}
