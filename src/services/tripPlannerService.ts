import { buildTripPlanPayload } from '@/src/lib/tripPlannerValidation';
import type {
  TripPlanFormData,
  TripPlanSubmissionResult,
} from '@/src/types/tripPlanner';

/**
 * Smart Trip Planner Data-Flow Service (Phase 4)
 * ----------------------------------------------
 * Prepares and validates structured trip-plan requests for the upcoming AI
 * itinerary generation backend. Does NOT fabricate AI-generated itineraries or
 * real travel prices. If a backend endpoint (`VITE_TRIP_PLANNER_API_URL`) is
 * configured in the environment, it posts the normalized payload there; otherwise
 * it saves the prepared request locally and returns a transparent Phase 4 status.
 */

const LAST_REQUEST_STORAGE_KEY = 'odisha_explorer_last_prepared_trip_request_v1';

export class TripPlannerServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = 'TRIP_PLAN_SUBMIT_ERROR') {
    super(message);
    this.name = 'TripPlannerServiceError';
    this.code = code;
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

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Submission cancelled', 'AbortError'));
      return;
    }

    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      window.clearTimeout(timer);
      reject(new DOMException('Submission cancelled', 'AbortError'));
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function createLocalRequestId(): string {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ODI-PLAN-${suffix}`;
}

export async function submitTripPlanRequest(
  data: TripPlanFormData,
  options?: { signal?: AbortSignal },
): Promise<TripPlanSubmissionResult> {
  const payload = buildTripPlanPayload(data);
  const configuredEndpoint =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_TRIP_PLANNER_API_URL as string | undefined)
      : undefined;

  // Optional real backend integration when an API endpoint is explicitly configured
  if (configuredEndpoint && configuredEndpoint.trim().length > 0) {
    const response = await fetch(configuredEndpoint.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: options?.signal,
    });

    if (!response.ok) {
      throw new TripPlannerServiceError(
        `The trip planner service returned an error (${response.status}). Please review your inputs and try again.`,
        'BACKEND_HTTP_ERROR',
      );
    }

    const body = (await response.json().catch(() => ({}))) as {
      requestId?: string;
      message?: string;
    };

    return {
      requestId: body.requestId ?? createLocalRequestId(),
      submittedAt: new Date().toISOString(),
      status: 'submitted-to-backend',
      backendIntegrated: true,
      payload,
      message:
        body.message ??
        'Your Odisha trip preferences were submitted to the configured backend service.',
    };
  }

  // Phase 4 local preparation path (no backend server exists in this repository yet)
  await wait(380, options?.signal);

  const result: TripPlanSubmissionResult = {
    requestId: createLocalRequestId(),
    submittedAt: new Date().toISOString(),
    status: 'prepared-locally',
    backendIntegrated: false,
    payload,
    message:
      'Your Odisha trip plan request has been validated and structured for itinerary generation. Live AI itinerary generation and verified price estimates will connect to this exact payload in the next phase.',
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LAST_REQUEST_STORAGE_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage failures gracefully
    }
  }

  return result;
}
