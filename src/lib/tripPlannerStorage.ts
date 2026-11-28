import {
  DEFAULT_TRIP_PLAN_FORM,
  INTEREST_OPTIONS,
} from '@/src/lib/tripPlannerValidation';
import { getDestinationBySlugSync } from '@/src/services/destinationService';
import type {
  TripInterestSlug,
  TripPlanFormData,
  TripPlannerStepId,
} from '@/src/types/tripPlanner';

const FORM_STORAGE_KEY = 'odisha_explorer_trip_planner_form_v1';

export interface StoredTripPlannerState {
  formData: TripPlanFormData;
  currentStep: TripPlannerStepId;
  highestVisitedStep: TripPlannerStepId;
  updatedAt: string;
}

const VALID_INTERESTS = new Set<string>(INTEREST_OPTIONS.map((item) => item.value));

function isValidStep(value: unknown): value is TripPlannerStepId {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function sanitizeFormData(candidate: unknown): TripPlanFormData {
  if (!candidate || typeof candidate !== 'object') {
    return { ...DEFAULT_TRIP_PLAN_FORM };
  }

  const raw = candidate as Partial<TripPlanFormData>;

  const selectedDestinationSlugs = Array.isArray(raw.selectedDestinationSlugs)
    ? Array.from(
        new Set(
          raw.selectedDestinationSlugs
            .filter((slug): slug is string => typeof slug === 'string')
            .map((slug) => getDestinationBySlugSync(slug)?.slug)
            .filter((slug): slug is string => Boolean(slug)),
        ),
      )
    : DEFAULT_TRIP_PLAN_FORM.selectedDestinationSlugs;

  const interests = Array.isArray(raw.interests)
    ? Array.from(
        new Set(
          raw.interests.filter(
            (item): item is TripInterestSlug =>
              typeof item === 'string' && VALID_INTERESTS.has(item),
          ),
        ),
      )
    : DEFAULT_TRIP_PLAN_FORM.interests;

  return {
    startingCity:
      typeof raw.startingCity === 'string' ? raw.startingCity : DEFAULT_TRIP_PLAN_FORM.startingCity,
    selectedDestinationSlugs,
    customDestinationNotes:
      typeof raw.customDestinationNotes === 'string'
        ? raw.customDestinationNotes
        : DEFAULT_TRIP_PLAN_FORM.customDestinationNotes,
    timingMode: raw.timingMode === 'dates' || raw.timingMode === 'duration' ? raw.timingMode : 'duration',
    startDate: typeof raw.startDate === 'string' ? raw.startDate : '',
    endDate: typeof raw.endDate === 'string' ? raw.endDate : '',
    durationDays:
      typeof raw.durationDays === 'number' && Number.isFinite(raw.durationDays)
        ? raw.durationDays
        : DEFAULT_TRIP_PLAN_FORM.durationDays,
    adults:
      typeof raw.adults === 'number' && Number.isFinite(raw.adults)
        ? raw.adults
        : DEFAULT_TRIP_PLAN_FORM.adults,
    children:
      typeof raw.children === 'number' && Number.isFinite(raw.children)
        ? raw.children
        : DEFAULT_TRIP_PLAN_FORM.children,
    budgetScope:
      raw.budgetScope === 'group' || raw.budgetScope === 'per-person' ? raw.budgetScope : 'group',
    includesTravelToOdisha:
      typeof raw.includesTravelToOdisha === 'boolean'
        ? raw.includesTravelToOdisha
        : DEFAULT_TRIP_PLAN_FORM.includesTravelToOdisha,
    totalBudgetInr:
      typeof raw.totalBudgetInr === 'string'
        ? raw.totalBudgetInr
        : DEFAULT_TRIP_PLAN_FORM.totalBudgetInr,
    budgetFlexibility:
      raw.budgetFlexibility === 'strict' ||
      raw.budgetFlexibility === 'moderate' ||
      raw.budgetFlexibility === 'flexible'
        ? raw.budgetFlexibility
        : DEFAULT_TRIP_PLAN_FORM.budgetFlexibility,
    accommodationTier:
      raw.accommodationTier === 'budget' ||
      raw.accommodationTier === 'standard' ||
      raw.accommodationTier === 'premium'
        ? raw.accommodationTier
        : DEFAULT_TRIP_PLAN_FORM.accommodationTier,
    priorityBalance:
      raw.priorityBalance === 'affordability' ||
      raw.priorityBalance === 'balanced' ||
      raw.priorityBalance === 'comfort' ||
      raw.priorityBalance === 'sightseeing'
        ? raw.priorityBalance
        : DEFAULT_TRIP_PLAN_FORM.priorityBalance,
    transportMode:
      raw.transportMode === 'train' ||
      raw.transportMode === 'bus' ||
      raw.transportMode === 'public-transport' ||
      raw.transportMode === 'private-cab' ||
      raw.transportMode === 'rental-vehicle' ||
      raw.transportMode === 'personal-vehicle' ||
      raw.transportMode === 'flexible'
        ? raw.transportMode
        : DEFAULT_TRIP_PLAN_FORM.transportMode,
    transportCostBasis:
      raw.transportCostBasis === 'estimated' || raw.transportCostBasis === 'verified-user-data'
        ? raw.transportCostBasis
        : DEFAULT_TRIP_PLAN_FORM.transportCostBasis,
    transportNotes:
      typeof raw.transportNotes === 'string'
        ? raw.transportNotes
        : DEFAULT_TRIP_PLAN_FORM.transportNotes,
    interests,
    travelCompanion:
      raw.travelCompanion === 'solo' ||
      raw.travelCompanion === 'couple' ||
      raw.travelCompanion === 'family' ||
      raw.travelCompanion === 'friends' ||
      raw.travelCompanion === 'group'
        ? raw.travelCompanion
        : DEFAULT_TRIP_PLAN_FORM.travelCompanion,
    travelPace:
      raw.travelPace === 'relaxed' || raw.travelPace === 'balanced' || raw.travelPace === 'packed'
        ? raw.travelPace
        : DEFAULT_TRIP_PLAN_FORM.travelPace,
    dietaryRequirements:
      typeof raw.dietaryRequirements === 'string'
        ? raw.dietaryRequirements
        : DEFAULT_TRIP_PLAN_FORM.dietaryRequirements,
    accessibilityRequirements:
      typeof raw.accessibilityRequirements === 'string'
        ? raw.accessibilityRequirements
        : DEFAULT_TRIP_PLAN_FORM.accessibilityRequirements,
  };
}

export function loadStoredTripPlannerState(
  initialDraftSlugs: string[] = [],
): StoredTripPlannerState {
  const fallback: StoredTripPlannerState = {
    formData: {
      ...DEFAULT_TRIP_PLAN_FORM,
      selectedDestinationSlugs: Array.from(new Set(initialDraftSlugs)),
    },
    currentStep: 1,
    highestVisitedStep: 1,
    updatedAt: '',
  };

  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(FORM_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredTripPlannerState>;
    const sanitized = sanitizeFormData(parsed.formData);
    const mergedSlugs = Array.from(
      new Set([...sanitized.selectedDestinationSlugs, ...initialDraftSlugs]),
    );
    const currentStep = isValidStep(parsed.currentStep) ? parsed.currentStep : 1;
    const highestVisitedStep = isValidStep(parsed.highestVisitedStep)
      ? (Math.max(parsed.highestVisitedStep, currentStep) as TripPlannerStepId)
      : currentStep;

    return {
      formData: {
        ...sanitized,
        selectedDestinationSlugs: mergedSlugs,
      },
      currentStep,
      highestVisitedStep,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return fallback;
  }
}

export function saveStoredTripPlannerState(state: Omit<StoredTripPlannerState, 'updatedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredTripPlannerState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function clearStoredTripPlannerState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(FORM_STORAGE_KEY);
  } catch {
    // Ignore gracefully
  }
}
