import { parseApiResponse } from '@/src/services/authService';
import { ApiClientError, type PersistenceMode } from '@/src/types/auth';
import type {
  CreateItineraryPayload,
  SavedItinerary,
  UpdateItineraryPayload,
} from '@/src/types/itinerary';

function authHeaders(token: string, hasJsonBody = false): HeadersInit {
  return {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
    ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
  };
}

async function runAuthorizedFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new ApiClientError(
      'Unable to reach the server right now. Check your connection and try again.',
      { status: 0, code: 'NETWORK_ERROR' },
    );
  }
}

export async function listMyItineraries(
  token: string,
  signal?: AbortSignal,
): Promise<{ items: SavedItinerary[]; persistenceMode: PersistenceMode }> {
  const response = await runAuthorizedFetch('/api/v1/itineraries', {
    method: 'GET',
    headers: authHeaders(token),
    signal,
  });

  const { data, meta } = await parseApiResponse<SavedItinerary[]>(
    response,
    'Could not load your saved itineraries.',
  );

  return {
    items: data,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function getMyItineraryById(
  token: string,
  id: string,
  signal?: AbortSignal,
): Promise<{ item: SavedItinerary; persistenceMode: PersistenceMode }> {
  const response = await runAuthorizedFetch(`/api/v1/itineraries/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: authHeaders(token),
    signal,
  });

  const { data, meta } = await parseApiResponse<SavedItinerary>(
    response,
    'Could not load the requested itinerary.',
  );

  return {
    item: data,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function createMyItinerary(
  token: string,
  payload: CreateItineraryPayload,
): Promise<{ item: SavedItinerary; persistenceMode: PersistenceMode }> {
  const response = await runAuthorizedFetch('/api/v1/itineraries', {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });

  const { data, meta } = await parseApiResponse<SavedItinerary>(
    response,
    'Could not save your itinerary. Please verify your trip details.',
  );

  return {
    item: data,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function updateMyItinerary(
  token: string,
  id: string,
  payload: UpdateItineraryPayload,
): Promise<{ item: SavedItinerary; persistenceMode: PersistenceMode }> {
  const response = await runAuthorizedFetch(`/api/v1/itineraries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });

  const { data, meta } = await parseApiResponse<SavedItinerary>(
    response,
    'Could not update this itinerary.',
  );

  return {
    item: data,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function duplicateMyItinerary(
  token: string,
  id: string,
): Promise<{ item: SavedItinerary; persistenceMode: PersistenceMode }> {
  const response = await runAuthorizedFetch(
    `/api/v1/itineraries/${encodeURIComponent(id)}/duplicate`,
    {
      method: 'POST',
      headers: authHeaders(token),
    },
  );

  const { data, meta } = await parseApiResponse<SavedItinerary>(
    response,
    'Could not duplicate this itinerary.',
  );

  return {
    item: data,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export async function deleteMyItinerary(
  token: string,
  id: string,
): Promise<{ deletedId: string; persistenceMode: PersistenceMode }> {
  const response = await runAuthorizedFetch(`/api/v1/itineraries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });

  const { data, meta } = await parseApiResponse<{ deletedId: string }>(
    response,
    'Could not delete this itinerary.',
  );

  return {
    deletedId: data.deletedId,
    persistenceMode: (meta?.persistenceMode as PersistenceMode) ?? 'mongodb',
  };
}

export interface BudgetEstimateResponse {
  budget: import('@/src/types/generatedItinerary').DeterministicBudgetSummary;
  eligibleDestinations: Array<{ slug: string; name: string; region: string }>;
  warnings: string[];
}

export async function estimateTripBudget(
  payload: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<BudgetEstimateResponse> {
  const response = await runAuthorizedFetch('/api/v1/itineraries/estimate-budget', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });

  const { data } = await parseApiResponse<BudgetEstimateResponse>(
    response,
    'Could not calculate budget estimate. Please check your trip inputs.',
  );

  return data;
}
