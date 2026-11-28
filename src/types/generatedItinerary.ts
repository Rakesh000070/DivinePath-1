import type { ItineraryDayStop } from '@/src/types/itinerary';
import type {
  AccommodationTier,
  BudgetScope,
  TimingMode,
  TransportMode,
  TravelPace,
} from '@/src/types/tripPlanner';

export type ExpenseCategoryKey =
  | 'travel'
  | 'accommodation'
  | 'food'
  | 'localTransport'
  | 'sightseeing'
  | 'activities'
  | 'miscellaneous';

export type ExpensePricingBasis = 'per-person' | 'per-room' | 'per-night' | 'group';

export interface DeterministicExpenseItem {
  category: ExpenseCategoryKey;
  label: string;
  basis: ExpensePricingBasis;
  basisLabel: string;
  formula: string;
  unitRateInr: number;
  quantity: number;
  multiplier: number;
  subtotalInr: number;
  isEstimate: true;
  notes: string;
}

export interface LowerCostAlternative {
  id: string;
  title: string;
  description: string;
  estimatedSavingsInr: number;
  projectedTotalInr: number;
  affectsConstraint: string;
}

export interface DeterministicBudgetSummary {
  currency: 'INR';
  allAmountsAreEstimates: true;
  estimateDisclaimer: string;
  userBudgetInputInr: number;
  userBudgetScope: BudgetScope;
  includesTravelToOdisha: boolean;
  effectiveGroupBudgetInr: number;
  effectivePerPersonBudgetInr: number;
  travelers: {
    adults: number;
    children: number;
    total: number;
    estimatedRooms: number;
  };
  durationDays: number;
  nights: number;
  categories: DeterministicExpenseItem[];
  estimatedTotalInr: number;
  estimatedPerPersonInr: number;
  remainingBudgetInr: number;
  shortfallInr: number;
  budgetStatus: 'within-budget' | 'tight-fit' | 'over-budget';
  assumptions: string[];
  lowerCostAlternatives: LowerCostAlternative[];
}

export interface GeneratedDaySchedule {
  dayNumber: number;
  title: string;
  destinationSlug: string;
  destinationName: string;
  region: string;
  morning: string;
  afternoon: string;
  evening: string;
  activities: string[];
  transportSuggestion: string;
  foodSuggestion: string;
  notes: string;
}

export interface GeneratedItineraryContent {
  suggestedTitle: string;
  tripSummary: string;
  geographicalGroupingNote: string;
  days: GeneratedDaySchedule[];
  destinationHighlights: Array<{
    slug: string;
    name: string;
    region: string;
    whySelected: string;
  }>;
  transportSuggestions: string[];
  expenseCategoryNotes: Array<{
    category: ExpenseCategoryKey;
    guidance: string;
  }>;
  assumptions: string[];
  warnings: string[];
  costSavingAlternatives: string[];
}

export interface GeneratedItineraryResult {
  generationSource: 'gemini-ai' | 'sample-data-fallback';
  modelUsed: string | null;
  generatedAt: string;
  repairedOutput: boolean;
  liveDataDisclaimer: string;
  requestSummary: {
    startingCity: string;
    timingMode: TimingMode;
    startDate?: string;
    endDate?: string;
    durationDays: number;
    travelers: {
      adults: number;
      children: number;
    };
    transportMode: TransportMode;
    accommodationTier: AccommodationTier;
    travelPace: TravelPace;
  };
  eligibleDestinations: Array<{
    slug: string;
    name: string;
    region: string;
    categoryLabel: string;
    suggestedDuration: string;
  }>;
  geographicalClusters: Array<{
    id: string;
    label: string;
    destinationSlugs: string[];
  }>;
  itinerary: GeneratedItineraryContent;
  saveableDays: ItineraryDayStop[];
  budget: DeterministicBudgetSummary;
  warnings: string[];
}
