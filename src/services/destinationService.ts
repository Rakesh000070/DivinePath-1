import {
  DESTINATION_SLUG_ALIASES,
  TEMPORARY_DESTINATIONS,
} from '@/src/data/temporaryDestinations';
import type {
  Destination,
  DestinationDetailResult,
  DestinationQueryParams,
  DestinationQueryResult,
} from '@/src/types/destination';

/**
 * Destination Data Service (Phase 3 Temporary Dataset Layer)
 * ----------------------------------------------------------
 * Isolates UI pages from the underlying data source so future MongoDB / Express
 * `/api/destinations` endpoints can replace this module without refactoring views.
 */

export class DestinationServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = 'DESTINATION_FETCH_ERROR') {
    super(message);
    this.name = 'DestinationServiceError';
    this.code = code;
  }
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
      return sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Request aborted', 'AbortError'));
      return;
    }

    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      window.clearTimeout(timer);
      reject(new DOMException('Request aborted', 'AbortError'));
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function fetchDestinations(
  params: DestinationQueryParams = {},
  options?: { signal?: AbortSignal; simulateError?: boolean },
): Promise<DestinationQueryResult> {
  await wait(120, options?.signal);

  if (options?.simulateError) {
    throw new DestinationServiceError(
      'Unable to load the destination directory right now. Please try again.',
      'TEMPORARY_SERVICE_UNAVAILABLE',
    );
  }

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

export async function fetchDestinationBySlug(
  rawSlug: string,
  options?: { signal?: AbortSignal },
): Promise<DestinationDetailResult> {
  await wait(90, options?.signal);

  const normalizedSlug = rawSlug.trim().toLowerCase();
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
