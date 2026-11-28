import type {
  AccommodationTier,
  BudgetFlexibility,
  BudgetScope,
  PriorityBalance,
  TimingMode,
  TransportCostBasis,
  TransportMode,
  TravelCompanionType,
  TravelPace,
  TripInterestSlug,
  TripPlanFormData,
} from '@/src/types/tripPlanner';

export type ItineraryStatus = 'draft' | 'planned' | 'archived';

export interface ItineraryDayStop {
  dayNumber: number;
  title: string;
  destinationSlug?: string;
  activities: string[];
  notes?: string;
}

export interface SavedItinerary {
  id: string;
  userId: string;
  title: string;
  status: ItineraryStatus;
  startingCity: string;
  destinationSlugs: string[];
  customDestinationNotes: string;
  timingMode: TimingMode;
  startDate?: string;
  endDate?: string;
  durationDays: number;
  travelers: {
    adults: number;
    children: number;
  };
  budget: {
    amountInr: number;
    scope: BudgetScope;
    includesTravelToOdisha: boolean;
    flexibility: BudgetFlexibility;
    accommodationTier: AccommodationTier;
    priorityBalance: PriorityBalance;
  };
  transportation: {
    mode: TransportMode;
    costBasis: TransportCostBasis;
    notes: string;
  };
  style: {
    interests: TripInterestSlug[];
    travelCompanion: TravelCompanionType;
    travelPace: TravelPace;
    dietaryRequirements: string;
    accessibilityRequirements: string;
  };
  days: ItineraryDayStop[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateItineraryPayload {
  title: string;
  status?: ItineraryStatus;
  startingCity: string;
  destinationSlugs: string[];
  customDestinationNotes?: string;
  timingMode: TimingMode;
  startDate?: string;
  endDate?: string;
  durationDays: number;
  travelers: {
    adults: number;
    children: number;
  };
  budget: {
    amountInr: number;
    scope: BudgetScope;
    includesTravelToOdisha: boolean;
    flexibility: BudgetFlexibility;
    accommodationTier: AccommodationTier;
    priorityBalance: PriorityBalance;
  };
  transportation: {
    mode: TransportMode;
    costBasis: TransportCostBasis;
    notes?: string;
  };
  style: {
    interests: TripInterestSlug[];
    travelCompanion: TravelCompanionType;
    travelPace: TravelPace;
    dietaryRequirements?: string;
    accessibilityRequirements?: string;
  };
  days?: ItineraryDayStop[];
}

export type UpdateItineraryPayload = Partial<CreateItineraryPayload>;

export function itineraryToFormData(itinerary: SavedItinerary): TripPlanFormData {
  return {
    startingCity: itinerary.startingCity,
    selectedDestinationSlugs: [...itinerary.destinationSlugs],
    customDestinationNotes: itinerary.customDestinationNotes ?? '',
    timingMode: itinerary.timingMode,
    startDate: itinerary.startDate ?? '',
    endDate: itinerary.endDate ?? '',
    durationDays: itinerary.durationDays,
    adults: itinerary.travelers.adults,
    children: itinerary.travelers.children,
    budgetScope: itinerary.budget.scope,
    includesTravelToOdisha: itinerary.budget.includesTravelToOdisha,
    totalBudgetInr: String(itinerary.budget.amountInr),
    budgetFlexibility: itinerary.budget.flexibility,
    accommodationTier: itinerary.budget.accommodationTier,
    priorityBalance: itinerary.budget.priorityBalance,
    transportMode: itinerary.transportation.mode,
    transportCostBasis: itinerary.transportation.costBasis,
    transportNotes: itinerary.transportation.notes ?? '',
    interests: [...itinerary.style.interests],
    travelCompanion: itinerary.style.travelCompanion,
    travelPace: itinerary.style.travelPace,
    dietaryRequirements: itinerary.style.dietaryRequirements ?? '',
    accessibilityRequirements: itinerary.style.accessibilityRequirements ?? '',
  };
}
