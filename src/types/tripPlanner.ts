export type TripPlannerStepId = 1 | 2 | 3 | 4 | 5;

export type TimingMode = 'dates' | 'duration';

export type BudgetScope = 'group' | 'per-person';

export type BudgetFlexibility = 'strict' | 'moderate' | 'flexible';

export type AccommodationTier = 'budget' | 'standard' | 'premium';

export type PriorityBalance = 'affordability' | 'balanced' | 'comfort' | 'sightseeing';

export type TransportMode =
  | 'train'
  | 'bus'
  | 'public-transport'
  | 'private-cab'
  | 'rental-vehicle'
  | 'personal-vehicle'
  | 'flexible';

export type TransportCostBasis = 'estimated' | 'verified-user-data';

export type TripInterestSlug =
  | 'temples-pilgrimage'
  | 'beaches'
  | 'nature-waterfalls'
  | 'wildlife'
  | 'historical-places'
  | 'local-food'
  | 'culture-festivals'
  | 'adventure'
  | 'shopping'
  | 'family-friendly'
  | 'lesser-known';

export type TravelCompanionType = 'solo' | 'couple' | 'family' | 'friends' | 'group';

export type TravelPace = 'relaxed' | 'balanced' | 'packed';

export interface TripPlanFormData {
  // Step 1 — Basic information
  startingCity: string;
  selectedDestinationSlugs: string[];
  customDestinationNotes: string;
  timingMode: TimingMode;
  startDate: string;
  endDate: string;
  durationDays: number;
  adults: number;
  children: number;
  budgetScope: BudgetScope;
  includesTravelToOdisha: boolean;

  // Step 2 — Budget & accommodation
  totalBudgetInr: string;
  budgetFlexibility: BudgetFlexibility;
  accommodationTier: AccommodationTier;
  priorityBalance: PriorityBalance;

  // Step 3 — Transportation
  transportMode: TransportMode;
  transportCostBasis: TransportCostBasis;
  transportNotes: string;

  // Step 4 — Interests & travel style
  interests: TripInterestSlug[];
  travelCompanion: TravelCompanionType;
  travelPace: TravelPace;
  dietaryRequirements: string;
  accessibilityRequirements: string;
}

export type TripPlanFieldKey = keyof TripPlanFormData | 'destinationPreferences';

export type TripPlanValidationErrors = Partial<Record<TripPlanFieldKey, string>>;

export interface NormalizedTripPlanPayload {
  schemaVersion: 'phase-4-trip-request-v1';
  preparedAt: string;
  basicInfo: {
    startingCity: string;
    selectedDestinations: Array<{ slug: string; name: string; region: string }>;
    customDestinationNotes: string;
    timing:
      | { mode: 'dates'; startDate: string; endDate: string; computedDays: number }
      | { mode: 'duration'; durationDays: number };
    travelers: {
      adults: number;
      children: number;
      total: number;
    };
    budgetScope: BudgetScope;
    includesTravelToOdisha: boolean;
  };
  budgetAndStay: {
    budgetAmountInr: number;
    budgetScope: BudgetScope;
    budgetFlexibility: BudgetFlexibility;
    accommodationTier: AccommodationTier;
    priorityBalance: PriorityBalance;
  };
  transportation: {
    mode: TransportMode;
    costBasis: TransportCostBasis;
    notes: string;
  };
  interestsAndStyle: {
    interests: TripInterestSlug[];
    travelCompanion: TravelCompanionType;
    travelPace: TravelPace;
    dietaryRequirements: string;
    accessibilityRequirements: string;
  };
}

export interface TripPlanSubmissionResult {
  requestId: string;
  submittedAt: string;
  status: 'prepared-locally' | 'submitted-to-backend';
  backendIntegrated: boolean;
  payload: NormalizedTripPlanPayload;
  message: string;
}
