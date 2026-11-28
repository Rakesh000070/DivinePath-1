import { getDestinationBySlugSync } from '@/src/services/destinationService';
import type {
  AccommodationTier,
  BudgetFlexibility,
  BudgetScope,
  NormalizedTripPlanPayload,
  PriorityBalance,
  TravelCompanionType,
  TravelPace,
  TransportCostBasis,
  TransportMode,
  TripInterestSlug,
  TripPlanFormData,
  TripPlanValidationErrors,
  TripPlannerStepId,
} from '@/src/types/tripPlanner';

export interface StepDefinition {
  id: TripPlannerStepId;
  shortTitle: string;
  title: string;
  description: string;
}

export const TRIP_PLANNER_STEPS: StepDefinition[] = [
  {
    id: 1,
    shortTitle: 'Basics',
    title: 'Basic information',
    description: 'Set your starting city, preferred Odisha stops, timing, travelers, and budget scope.',
  },
  {
    id: 2,
    shortTitle: 'Budget & Stay',
    title: 'Budget and accommodation',
    description: 'Define your INR planning budget, flexibility, stay category, and trip priorities.',
  },
  {
    id: 3,
    shortTitle: 'Transport',
    title: 'Transportation preferences',
    description: 'Choose how you plan to move around Odisha and clarify your transport cost basis.',
  },
  {
    id: 4,
    shortTitle: 'Interests',
    title: 'Interests and travel style',
    description: 'Pick themes, travel companions, daily pace, and any dietary or accessibility notes.',
  },
  {
    id: 5,
    shortTitle: 'Review',
    title: 'Review your trip plan',
    description: 'Verify every selection, jump back to edit any section, and prepare your itinerary request.',
  },
];

export const STARTING_CITY_SUGGESTIONS: string[] = [
  'Bhubaneswar',
  'Cuttack',
  'Puri',
  'Rourkela',
  'Sambalpur',
  'Berhampur',
  'Kolkata',
  'Visakhapatnam',
  'Hyderabad',
  'Bengaluru',
  'New Delhi',
  'Mumbai',
];

export const BUDGET_SCOPE_OPTIONS: Array<{
  value: BudgetScope;
  label: string;
  description: string;
}> = [
  {
    value: 'group',
    label: 'Total group budget',
    description: 'One combined INR budget covering everyone in your travel party.',
  },
  {
    value: 'per-person',
    label: 'Per-person budget',
    description: 'Target INR budget allocated individually for each traveler.',
  },
];

export const BUDGET_FLEXIBILITY_OPTIONS: Array<{
  value: BudgetFlexibility;
  label: string;
  description: string;
}> = [
  {
    value: 'strict',
    label: 'Strict ceiling',
    description: 'Stay firmly within the entered INR limit wherever practical.',
  },
  {
    value: 'moderate',
    label: 'Moderately flexible',
    description: 'Allow small adjustments for better convenience or key experiences.',
  },
  {
    value: 'flexible',
    label: 'Flexible',
    description: 'Prioritize route quality and comfort over a rigid spending cap.',
  },
];

export const ACCOMMODATION_OPTIONS: Array<{
  value: AccommodationTier;
  label: string;
  description: string;
}> = [
  {
    value: 'budget',
    label: 'Budget stays',
    description: 'Clean guesthouses, homestays, dharamshalas, or value lodges.',
  },
  {
    value: 'standard',
    label: 'Standard hotels',
    description: 'Comfortable mid-range hotels, OTDC Panthanivas, and boutique stays.',
  },
  {
    value: 'premium',
    label: 'Premium & resorts',
    description: 'Upscale coastal resorts, heritage properties, and full-service hotels.',
  },
];

export const PRIORITY_BALANCE_OPTIONS: Array<{
  value: PriorityBalance;
  label: string;
  description: string;
}> = [
  {
    value: 'affordability',
    label: 'Prioritize affordability',
    description: 'Favor cost-conscious stays, local meals, and shared transport options.',
  },
  {
    value: 'balanced',
    label: 'Balanced value',
    description: 'Keep costs steady while balancing comfortable rest and key sights.',
  },
  {
    value: 'comfort',
    label: 'Prioritize comfort',
    description: 'Favor smoother transfers, well-located stays, and unhurried mornings.',
  },
  {
    value: 'sightseeing',
    label: 'Maximize sightseeing',
    description: 'Focus time and spending on covering major landmarks and experiences.',
  },
];

export const TRANSPORT_MODE_OPTIONS: Array<{
  value: TransportMode;
  label: string;
  description: string;
}> = [
  {
    value: 'train',
    label: 'Train',
    description: 'Rail connections between hubs like Bhubaneswar, Puri, Cuttack, Sambalpur, or Koraput.',
  },
  {
    value: 'bus',
    label: 'Bus',
    description: 'Intercity state or private buses along coastal and highway corridors.',
  },
  {
    value: 'public-transport',
    label: 'Public transport',
    description: 'Mix of city buses, shared autos, local trains, and public ferries.',
  },
  {
    value: 'private-cab',
    label: 'Private cab',
    description: 'Dedicated chauffeur-driven car for flexible door-to-door district circuits.',
  },
  {
    value: 'rental-vehicle',
    label: 'Rental vehicle',
    description: 'Self-drive rental car or two-wheeler for independent highway pacing.',
  },
  {
    value: 'personal-vehicle',
    label: 'Personal vehicle',
    description: 'Travelling with your own car or motorcycle from your starting city.',
  },
  {
    value: 'flexible',
    label: 'Flexible mix',
    description: 'Open to combining rail, road, and local transfers based on each route.',
  },
];

export const TRANSPORT_COST_BASIS_OPTIONS: Array<{
  value: TransportCostBasis;
  label: string;
  description: string;
}> = [
  {
    value: 'estimated',
    label: 'Use estimated planning assumptions',
    description:
      'Treat future transport guidance as rough planning estimates to verify before booking.',
  },
  {
    value: 'verified-user-data',
    label: 'Based on verified travel data I have',
    description:
      'I already checked or booked fares/fuel figures and will rely on my verified numbers.',
  },
];

export const INTEREST_OPTIONS: Array<{ value: TripInterestSlug; label: string }> = [
  { value: 'temples-pilgrimage', label: 'Temples and pilgrimage' },
  { value: 'beaches', label: 'Beaches' },
  { value: 'nature-waterfalls', label: 'Nature and waterfalls' },
  { value: 'wildlife', label: 'Wildlife' },
  { value: 'historical-places', label: 'Historical places' },
  { value: 'local-food', label: 'Local food' },
  { value: 'culture-festivals', label: 'Culture and festivals' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'family-friendly', label: 'Family-friendly activities' },
  { value: 'lesser-known', label: 'Lesser-known destinations' },
];

export const COMPANION_OPTIONS: Array<{ value: TravelCompanionType; label: string }> = [
  { value: 'solo', label: 'Solo traveler' },
  { value: 'couple', label: 'Couple' },
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
  { value: 'group', label: 'Larger group' },
];

export const PACE_OPTIONS: Array<{
  value: TravelPace;
  label: string;
  description: string;
}> = [
  {
    value: 'relaxed',
    label: 'Relaxed',
    description: '1–2 key stops per day with generous unscheduled rest.',
  },
  {
    value: 'balanced',
    label: 'Balanced',
    description: 'Steady mix of morning sightseeing, local meals, and evening downtime.',
  },
  {
    value: 'packed',
    label: 'Packed',
    description: 'Early starts and full days to cover as many sights as feasible.',
  },
];

export const DEFAULT_TRIP_PLAN_FORM: TripPlanFormData = {
  startingCity: '',
  selectedDestinationSlugs: [],
  customDestinationNotes: '',
  timingMode: 'duration',
  startDate: '',
  endDate: '',
  durationDays: 4,
  adults: 2,
  children: 0,
  budgetScope: 'group',
  includesTravelToOdisha: false,
  totalBudgetInr: '25000',
  budgetFlexibility: 'moderate',
  accommodationTier: 'standard',
  priorityBalance: 'balanced',
  transportMode: 'flexible',
  transportCostBasis: 'estimated',
  transportNotes: '',
  interests: [],
  travelCompanion: 'family',
  travelPace: 'balanced',
  dietaryRequirements: '',
  accessibilityRequirements: '',
};

export const MIN_DURATION_DAYS = 1;
export const MAX_DURATION_DAYS = 30;
export const MIN_ADULTS = 1;
export const MAX_ADULTS = 20;
export const MIN_CHILDREN = 0;
export const MAX_CHILDREN = 15;
export const MAX_TOTAL_TRAVELERS = 30;
export const MIN_BUDGET_INR = 1000;
export const MAX_BUDGET_INR = 5000000;

export function getLocalTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateUtc(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const check = new Date(timestamp);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return timestamp;
}

export function computeTripDays(data: TripPlanFormData): number | null {
  if (data.timingMode === 'duration') {
    if (!Number.isInteger(data.durationDays) || data.durationDays < MIN_DURATION_DAYS) {
      return null;
    }
    return data.durationDays;
  }

  const startMs = parseIsoDateUtc(data.startDate);
  const endMs = parseIsoDateUtc(data.endDate);
  if (startMs === null || endMs === null || endMs < startMs) {
    return null;
  }
  return Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
}

export function parseBudgetInr(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? Math.round(value) : null;
}

export function formatInrAmount(amount: number | string): string {
  const numeric = typeof amount === 'number' ? amount : parseBudgetInr(amount);
  if (numeric === null) return '—';
  return `₹${new Intl.NumberFormat('en-IN').format(numeric)}`;
}

export function validateStep(
  step: TripPlannerStepId,
  data: TripPlanFormData,
  options?: { todayIso?: string },
): TripPlanValidationErrors {
  const errors: TripPlanValidationErrors = {};
  const todayIso = options?.todayIso ?? getLocalTodayIso();

  if (step === 1) {
    const city = data.startingCity.trim();
    if (!city) {
      errors.startingCity = 'Enter the city where your journey will begin.';
    } else if (city.length < 2) {
      errors.startingCity = 'Starting city should be at least 2 characters.';
    } else if (city.length > 80) {
      errors.startingCity = 'Starting city must be 80 characters or fewer.';
    }

    const hasDestinations =
      data.selectedDestinationSlugs.length > 0 || data.customDestinationNotes.trim().length >= 2;
    if (!hasDestinations) {
      errors.destinationPreferences =
        'Select at least one Odisha destination or enter a preferred place or region.';
    }

    if (data.timingMode === 'dates') {
      const startMs = parseIsoDateUtc(data.startDate);
      const endMs = parseIsoDateUtc(data.endDate);
      const todayMs = parseIsoDateUtc(todayIso);

      if (!data.startDate) {
        errors.startDate = 'Choose a trip start date.';
      } else if (startMs === null) {
        errors.startDate = 'Enter a valid start date.';
      } else if (todayMs !== null && startMs < todayMs) {
        errors.startDate = 'Start date cannot be in the past.';
      }

      if (!data.endDate) {
        errors.endDate = 'Choose a trip end date.';
      } else if (endMs === null) {
        errors.endDate = 'Enter a valid end date.';
      } else if (startMs !== null && endMs < startMs) {
        errors.endDate = 'End date must be on or after the start date.';
      } else if (startMs !== null) {
        const computedDays = Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
        if (computedDays > MAX_DURATION_DAYS) {
          errors.endDate = `Please plan between ${MIN_DURATION_DAYS} and ${MAX_DURATION_DAYS} days per itinerary.`;
        }
      }
    } else {
      if (
        !Number.isInteger(data.durationDays) ||
        data.durationDays < MIN_DURATION_DAYS ||
        data.durationDays > MAX_DURATION_DAYS
      ) {
        errors.durationDays = `Trip duration must be a whole number between ${MIN_DURATION_DAYS} and ${MAX_DURATION_DAYS} days.`;
      }
    }

    if (!Number.isInteger(data.adults) || data.adults < MIN_ADULTS || data.adults > MAX_ADULTS) {
      errors.adults = `Enter between ${MIN_ADULTS} and ${MAX_ADULTS} adults.`;
    }

    if (
      !Number.isInteger(data.children) ||
      data.children < MIN_CHILDREN ||
      data.children > MAX_CHILDREN
    ) {
      errors.children = `Enter between ${MIN_CHILDREN} and ${MAX_CHILDREN} children.`;
    } else if (
      Number.isInteger(data.adults) &&
      data.adults + data.children > MAX_TOTAL_TRAVELERS
    ) {
      errors.children = `Total party size cannot exceed ${MAX_TOTAL_TRAVELERS} travelers.`;
    }
  }

  if (step === 2) {
    const parsedBudget = parseBudgetInr(data.totalBudgetInr);
    if (!data.totalBudgetInr.trim()) {
      errors.totalBudgetInr = 'Enter your planning budget in INR.';
    } else if (parsedBudget === null) {
      errors.totalBudgetInr = 'Enter a valid numeric budget amount in INR.';
    } else if (parsedBudget < MIN_BUDGET_INR) {
      errors.totalBudgetInr = `Minimum planning budget is ${formatInrAmount(MIN_BUDGET_INR)}.`;
    } else if (parsedBudget > MAX_BUDGET_INR) {
      errors.totalBudgetInr = `Maximum planning budget is ${formatInrAmount(MAX_BUDGET_INR)}.`;
    }
  }

  if (step === 3) {
    if (!TRANSPORT_MODE_OPTIONS.some((option) => option.value === data.transportMode)) {
      errors.transportMode = 'Select a transportation preference.';
    }
    if (!TRANSPORT_COST_BASIS_OPTIONS.some((option) => option.value === data.transportCostBasis)) {
      errors.transportCostBasis = 'Indicate whether transport costs are estimated or verified.';
    }
    if (data.transportNotes.trim().length > 240) {
      errors.transportNotes = 'Transportation notes must be 240 characters or fewer.';
    }
  }

  if (step === 4) {
    if (data.interests.length === 0) {
      errors.interests = 'Select at least one interest to shape your Odisha itinerary.';
    }
    if (!COMPANION_OPTIONS.some((option) => option.value === data.travelCompanion)) {
      errors.travelCompanion = 'Select who you are travelling with.';
    }
    if (!PACE_OPTIONS.some((option) => option.value === data.travelPace)) {
      errors.travelPace = 'Select your preferred travel pace.';
    }
    if (data.dietaryRequirements.trim().length > 300) {
      errors.dietaryRequirements = 'Dietary notes must be 300 characters or fewer.';
    }
    if (data.accessibilityRequirements.trim().length > 300) {
      errors.accessibilityRequirements = 'Accessibility notes must be 300 characters or fewer.';
    }
  }

  return errors;
}

export function validateAllSteps(
  data: TripPlanFormData,
  options?: { todayIso?: string },
): {
  isValid: boolean;
  firstInvalidStep: TripPlannerStepId | null;
  errorsByStep: Record<TripPlannerStepId, TripPlanValidationErrors>;
} {
  const errorsByStep: Record<TripPlannerStepId, TripPlanValidationErrors> = {
    1: validateStep(1, data, options),
    2: validateStep(2, data, options),
    3: validateStep(3, data, options),
    4: validateStep(4, data, options),
    5: {},
  };

  const stepOrder: TripPlannerStepId[] = [1, 2, 3, 4];
  const firstInvalidStep =
    stepOrder.find((stepId) => Object.keys(errorsByStep[stepId]).length > 0) ?? null;

  return {
    isValid: firstInvalidStep === null,
    firstInvalidStep,
    errorsByStep,
  };
}

export function buildTripPlanPayload(data: TripPlanFormData): NormalizedTripPlanPayload {
  const budgetAmountInr = parseBudgetInr(data.totalBudgetInr) ?? 0;
  const selectedDestinations = data.selectedDestinationSlugs
    .map((slug) => getDestinationBySlugSync(slug))
    .filter((dest): dest is NonNullable<typeof dest> => Boolean(dest))
    .map((dest) => ({
      slug: dest.slug,
      name: dest.name,
      region: dest.region,
    }));

  const computedDays = computeTripDays(data) ?? data.durationDays;

  return {
    schemaVersion: 'phase-4-trip-request-v1',
    preparedAt: new Date().toISOString(),
    basicInfo: {
      startingCity: data.startingCity.trim(),
      selectedDestinations,
      customDestinationNotes: data.customDestinationNotes.trim(),
      timing:
        data.timingMode === 'dates'
          ? {
              mode: 'dates',
              startDate: data.startDate,
              endDate: data.endDate,
              computedDays,
            }
          : {
              mode: 'duration',
              durationDays: data.durationDays,
            },
      travelers: {
        adults: data.adults,
        children: data.children,
        total: data.adults + data.children,
      },
      budgetScope: data.budgetScope,
      includesTravelToOdisha: data.includesTravelToOdisha,
    },
    budgetAndStay: {
      budgetAmountInr,
      budgetScope: data.budgetScope,
      budgetFlexibility: data.budgetFlexibility,
      accommodationTier: data.accommodationTier,
      priorityBalance: data.priorityBalance,
    },
    transportation: {
      mode: data.transportMode,
      costBasis: data.transportCostBasis,
      notes: data.transportNotes.trim(),
    },
    interestsAndStyle: {
      interests: [...data.interests],
      travelCompanion: data.travelCompanion,
      travelPace: data.travelPace,
      dietaryRequirements: data.dietaryRequirements.trim(),
      accessibilityRequirements: data.accessibilityRequirements.trim(),
    },
  };
}

export function getOptionLabel<T extends string>(
  options: Array<{ value: T; label: string }>,
  value: T,
): string {
  return options.find((item) => item.value === value)?.label ?? value;
}
