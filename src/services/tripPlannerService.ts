import { computeTripDays, parseBudgetInr } from '@/src/lib/tripPlannerValidation';
import { parseApiResponse } from '@/src/services/authService';
import { ApiClientError } from '@/src/types/auth';
import type { GeneratedItineraryResult } from '@/src/types/generatedItinerary';
import type { TripPlanFormData } from '@/src/types/tripPlanner';

export class TripPlannerServiceError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'TRIP_PLAN_SUBMIT_ERROR', status = 500) {
    super(message);
    this.name = 'TripPlannerServiceError';
    this.code = code;
    this.status = status;
  }
}

export function computeTripPlanFingerprint(data: TripPlanFormData): string {
  return JSON.stringify({
    ...data,
    startingCity: data.startingCity.trim().toLowerCase(),
    customDestinationNotes: data.customDestinationNotes.trim().toLowerCase(),
    transportNotes: data.transportNotes.trim().toLowerCase(),
    dietaryRequirements: data.dietaryRequirements.trim().toLowerCase(),
    accessibilityRequirements: data.accessibilityRequirements.trim().toLowerCase(),
    selectedDestinationSlugs: [...data.selectedDestinationSlugs].sort(),
    interests: [...data.interests].sort(),
  });
}

export interface GenerateTripOptions {
  signal?: AbortSignal;
  fallbackMode?: 'ai-only' | 'sample-template';
}

export async function generateTripItinerary(
  data: TripPlanFormData,
  options?: GenerateTripOptions,
): Promise<GeneratedItineraryResult> {
  const budgetAmount = parseBudgetInr(data.totalBudgetInr) ?? 15000;
  const durationDays = computeTripDays(data) ?? data.durationDays;

  const requestBody = {
    startingCity: data.startingCity.trim(),
    destinationSlugs: [...data.selectedDestinationSlugs],
    customDestinationNotes: data.customDestinationNotes.trim(),
    timingMode: data.timingMode,
    ...(data.timingMode === 'dates' && data.startDate ? { startDate: data.startDate } : {}),
    ...(data.timingMode === 'dates' && data.endDate ? { endDate: data.endDate } : {}),
    durationDays,
    travelers: {
      adults: data.adults,
      children: data.children,
    },
    budget: {
      amountInr: budgetAmount,
      scope: data.budgetScope,
      includesTravelToOdisha: data.includesTravelToOdisha,
      flexibility: data.budgetFlexibility,
      accommodationTier: data.accommodationTier,
      priorityBalance: data.priorityBalance,
    },
    transportation: {
      mode: data.transportMode,
      costBasis: data.transportCostBasis,
      notes: data.transportNotes.trim(),
    },
    style: {
      interests: [...data.interests],
      travelCompanion: data.travelCompanion,
      travelPace: data.travelPace,
      dietaryRequirements: data.dietaryRequirements.trim(),
      accessibilityRequirements: data.accessibilityRequirements.trim(),
    },
    fallbackMode: options?.fallbackMode ?? 'ai-only',
  };

  let response: Response;
  try {
    response = await fetch('/api/v1/itineraries/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new TripPlannerServiceError(
      'Unable to reach the itinerary generation server. Check your connection and try again.',
      'NETWORK_ERROR',
      0,
    );
  }

  try {
    const parsed = await parseApiResponse<GeneratedItineraryResult>(
      response,
      'Unable to generate your itinerary right now. Please try again.',
    );
    return parsed.data;
  } catch (err) {
    if (err instanceof ApiClientError) {
      const detailMessage = err.details[0]?.message;
      const combined = detailMessage ? `${err.message} ${detailMessage}` : err.message;
      throw new TripPlannerServiceError(combined, err.code, err.status);
    }
    throw new TripPlannerServiceError(
      'Unexpected response while generating your itinerary.',
      'UNKNOWN_ERROR',
      response.status,
    );
  }
}
