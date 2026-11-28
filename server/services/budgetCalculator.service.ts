import type { GenerateItineraryBody } from '../validators/generateItinerary.validator.ts';
import {
  isOdishaOriginCity,
  type DestinationSelectionResult,
} from './destinationSelection.service.ts';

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
  userBudgetScope: GenerateItineraryBody['budget']['scope'];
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

// Conservative baseline planning rates in INR (clearly disclosed as non-live estimates)
const ROOM_NIGHT_RATES_INR: Record<GenerateItineraryBody['budget']['accommodationTier'], number> = {
  budget: 1400,
  standard: 2800,
  premium: 6200,
};

const DAILY_FOOD_ADULT_RATES_INR: Record<
  GenerateItineraryBody['budget']['accommodationTier'],
  number
> = {
  budget: 550,
  standard: 950,
  premium: 1850,
};

const CHILD_FOOD_FACTOR = 0.65;

const INTERCITY_RETURN_PER_PERSON_INR: Record<
  GenerateItineraryBody['transportation']['mode'],
  number
> = {
  train: 1600,
  bus: 1300,
  'public-transport': 1200,
  flexible: 1800,
  'private-cab': 0, // calculated at vehicle/group level below
  'rental-vehicle': 0,
  'personal-vehicle': 0,
};

const LOCAL_TRANSPORT_RATES_INR: Record<
  GenerateItineraryBody['transportation']['mode'],
  { basis: 'group' | 'per-person'; dailyRate: number; label: string }
> = {
  train: {
    basis: 'per-person',
    dailyRate: 420,
    label: 'Local trains, autos, and shared point-to-point rides',
  },
  bus: {
    basis: 'per-person',
    dailyRate: 360,
    label: 'Inter-town OSRTC/private buses and local autos',
  },
  'public-transport': {
    basis: 'per-person',
    dailyRate: 320,
    label: 'Public transit, Mo Bus / local buses, and shared autos',
  },
  flexible: {
    basis: 'per-person',
    dailyRate: 520,
    label: 'Mixed public transit and occasional cab transfers',
  },
  'private-cab': {
    basis: 'group',
    dailyRate: 3200,
    label: 'Dedicated AC cab with driver allowance and fuel estimate',
  },
  'rental-vehicle': {
    basis: 'group',
    dailyRate: 2400,
    label: 'Self-drive / rental vehicle daily hire plus fuel estimate',
  },
  'personal-vehicle': {
    basis: 'group',
    dailyRate: 1300,
    label: 'Estimated fuel, highway tolls, and parking for personal vehicle',
  },
};

function roundToNearestFifty(amount: number): number {
  return Math.round(amount / 50) * 50;
}

function formatInrPlain(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function computeEstimatedRooms(adults: number, children: number): number {
  // Standard double-occupancy assumption: up to 2 adults per room; children count as 0.5 bed-unit
  const weightedOccupants = adults + children * 0.5;
  return Math.max(1, Math.ceil(weightedOccupants / 2));
}

function calculateCoreCategories(
  input: GenerateItineraryBody,
  selection: Pick<
    DestinationSelectionResult,
    'effectiveDurationDays' | 'eligibleDestinations' | 'primaryRegionClusters'
  >,
): {
  categories: DeterministicExpenseItem[];
  estimatedTotalInr: number;
  rooms: number;
  nights: number;
} {
  const durationDays = selection.effectiveDurationDays;
  const nights = Math.max(0, durationDays - 1);
  const adults = input.travelers.adults;
  const children = input.travelers.children;
  const totalTravelers = adults + children;
  const rooms = computeEstimatedRooms(adults, children);
  const stopCount = Math.max(1, selection.eligibleDestinations.length);
  const clusterCount = Math.max(1, selection.primaryRegionClusters.length);
  const fromInsideOdisha = isOdishaOriginCity(input.startingCity);
  const mode = input.transportation.mode;
  const tier = input.budget.accommodationTier;

  // Priority balance gently adjusts discretionary stay/activity comfort without distorting hard tier bands
  const stayFactor =
    input.budget.priorityBalance === 'affordability'
      ? 0.9
      : input.budget.priorityBalance === 'comfort'
        ? 1.1
        : 1.0;

  // 1. Travel (to/from Odisha or inter-region arrival leg)
  let travelItem: DeterministicExpenseItem;
  const isVehicleMode =
    mode === 'private-cab' || mode === 'rental-vehicle' || mode === 'personal-vehicle';

  if (input.budget.includesTravelToOdisha) {
    if (isVehicleMode) {
      const vehiclesNeeded = Math.max(1, Math.ceil(totalTravelers / 5));
      const baseLegRate = fromInsideOdisha
        ? mode === 'personal-vehicle'
          ? 1600
          : 3400
        : mode === 'personal-vehicle'
          ? 4800
          : 9500;
      const subtotalInr = roundToNearestFifty(vehiclesNeeded * baseLegRate);
      travelItem = {
        category: 'travel',
        label: 'Travel to & from Odisha',
        basis: 'group',
        basisLabel: 'Group (per vehicle)',
        formula: `${vehiclesNeeded} vehicle${vehiclesNeeded === 1 ? '' : 's'} × ${formatInrPlain(baseLegRate)} round-trip estimate from ${input.startingCity}`,
        unitRateInr: baseLegRate,
        quantity: vehiclesNeeded,
        multiplier: 1,
        subtotalInr,
        isEstimate: true,
        notes: fromInsideOdisha
          ? 'Estimated intra-state road travel from starting city.'
          : 'Estimated interstate highway fuel/driver round-trip allowance; not a live operator quote.',
      };
    } else {
      const basePerPerson = INTERCITY_RETURN_PER_PERSON_INR[mode];
      const unitRate = fromInsideOdisha ? roundToNearestFifty(basePerPerson * 0.45) : basePerPerson;
      const subtotalInr = roundToNearestFifty(totalTravelers * unitRate);
      travelItem = {
        category: 'travel',
        label: 'Travel to & from Odisha',
        basis: 'per-person',
        basisLabel: 'Per-person (round-trip)',
        formula: `${totalTravelers} traveler${totalTravelers === 1 ? '' : 's'} × ${formatInrPlain(unitRate)} round-trip estimate (${mode})`,
        unitRateInr: unitRate,
        quantity: totalTravelers,
        multiplier: 1,
        subtotalInr,
        isEstimate: true,
        notes:
          input.transportation.costBasis === 'verified-user-data'
            ? 'Baseline planning placeholder—replace with your verified ticket fares before booking.'
            : 'Planning estimate for round-trip transit; not live IRCTC, bus, or airline pricing.',
      };
    }
  } else {
    // Budget covers expenses within Odisha only; include modest gateway arrival/departure transfer
    const transferUnit = isVehicleMode ? 1000 : 250;
    const quantity = isVehicleMode ? Math.max(1, Math.ceil(totalTravelers / 5)) : totalTravelers;
    const subtotalInr = roundToNearestFifty(transferUnit * quantity);
    travelItem = {
      category: 'travel',
      label: 'Odisha Arrival & Departure Transfers',
      basis: isVehicleMode ? 'group' : 'per-person',
      basisLabel: isVehicleMode ? 'Group (transfer)' : 'Per-person (transfer)',
      formula: `${quantity} ${isVehicleMode ? 'vehicle' : 'traveler'}${quantity === 1 ? '' : 's'} × ${formatInrPlain(transferUnit)} station/airport transfer estimate`,
      unitRateInr: transferUnit,
      quantity,
      multiplier: 1,
      subtotalInr,
      isEstimate: true,
      notes: 'Travel to and from Odisha is excluded per your Step 1 setting; covers local arrival/departure transfers only.',
    };
  }

  // 2. Accommodation (per-room × per-night)
  const roomNightRate = roundToNearestFifty(ROOM_NIGHT_RATES_INR[tier] * stayFactor);
  const accommodationSubtotal = nights === 0 ? 0 : roundToNearestFifty(rooms * nights * roomNightRate);
  const accommodationItem: DeterministicExpenseItem = {
    category: 'accommodation',
    label: `Accommodation (${tier} tier)`,
    basis: nights === 0 ? 'per-room' : 'per-night',
    basisLabel: 'Per-room × per-night',
    formula:
      nights === 0
        ? '0 nights (same-day trip — no overnight stay)'
        : `${rooms} room${rooms === 1 ? '' : 's'} × ${nights} night${nights === 1 ? '' : 's'} × ${formatInrPlain(roomNightRate)}/room-night`,
    unitRateInr: roomNightRate,
    quantity: rooms,
    multiplier: nights,
    subtotalInr: accommodationSubtotal,
    isEstimate: true,
    notes: 'Assumes double occupancy per room; seasonal festival peaks (e.g., Rath Yatra, winter holidays) may cost more.',
  };

  // 3. Food & Local Dining (per-person × per-day, children weighted at 65%)
  const adultFoodDaily = DAILY_FOOD_ADULT_RATES_INR[tier];
  const effectiveFoodPersons = Number((adults + children * CHILD_FOOD_FACTOR).toFixed(2));
  const foodSubtotal = roundToNearestFifty(effectiveFoodPersons * durationDays * adultFoodDaily);
  const foodItem: DeterministicExpenseItem = {
    category: 'food',
    label: 'Meals & Local Odia Dining',
    basis: 'per-person',
    basisLabel: 'Per-person × per-day',
    formula: `${adults} adult${adults === 1 ? '' : 's'}${children > 0 ? ` + ${children} child (0.65×)` : ''} × ${durationDays} day${durationDays === 1 ? '' : 's'} × ${formatInrPlain(adultFoodDaily)}/adult-day`,
    unitRateInr: adultFoodDaily,
    quantity: effectiveFoodPersons,
    multiplier: durationDays,
    subtotalInr: foodSubtotal,
    isEstimate: true,
    notes: 'Covers breakfast, lunch, evening snacks/tea, and dinner across typical local eateries or hotel dining.',
  };

  // 4. Local & Intra-Odisha Transport
  const localSpec = LOCAL_TRANSPORT_RATES_INR[mode];
  const interRegionMultiplier = clusterCount > 1 ? 1 + (clusterCount - 1) * 0.2 : 1;
  const adjustedDailyTransportRate = roundToNearestFifty(
    localSpec.dailyRate * interRegionMultiplier,
  );
  const localTransportQty =
    localSpec.basis === 'group' ? Math.max(1, Math.ceil(totalTravelers / 5)) : totalTravelers;
  const localTransportSubtotal = roundToNearestFifty(
    localTransportQty * durationDays * adjustedDailyTransportRate,
  );
  const localTransportItem: DeterministicExpenseItem = {
    category: 'localTransport',
    label: 'Local & Inter-City Odisha Transport',
    basis: localSpec.basis,
    basisLabel: localSpec.basis === 'group' ? 'Group (per vehicle × day)' : 'Per-person × per-day',
    formula:
      localSpec.basis === 'group'
        ? `${localTransportQty} vehicle${localTransportQty === 1 ? '' : 's'} × ${durationDays} day${durationDays === 1 ? '' : 's'} × ${formatInrPlain(adjustedDailyTransportRate)}/day`
        : `${localTransportQty} traveler${localTransportQty === 1 ? '' : 's'} × ${durationDays} day${durationDays === 1 ? '' : 's'} × ${formatInrPlain(adjustedDailyTransportRate)}/day`,
    unitRateInr: adjustedDailyTransportRate,
    quantity: localTransportQty,
    multiplier: durationDays,
    subtotalInr: localTransportSubtotal,
    isEstimate: true,
    notes:
      clusterCount > 1
        ? `${localSpec.label}. Includes a ${Math.round((interRegionMultiplier - 1) * 100)}% multi-region distance allowance across ${clusterCount} Odisha regions.`
        : localSpec.label,
  };

  // 5. Sightseeing (per-person × stops)
  const sightseeingUnitRate = input.budget.priorityBalance === 'sightseeing' ? 300 : 220;
  const sightseeingSubtotal = roundToNearestFifty(totalTravelers * stopCount * sightseeingUnitRate);
  const sightseeingItem: DeterministicExpenseItem = {
    category: 'sightseeing',
    label: 'Sightseeing, Monuments & Local Guides',
    basis: 'per-person',
    basisLabel: 'Per-person × destination stop',
    formula: `${totalTravelers} traveler${totalTravelers === 1 ? '' : 's'} × ${stopCount} stop${stopCount === 1 ? '' : 's'} × ${formatInrPlain(sightseeingUnitRate)}/stop estimate`,
    unitRateInr: sightseeingUnitRate,
    quantity: totalTravelers,
    multiplier: stopCount,
    subtotalInr: sightseeingSubtotal,
    isEstimate: true,
    notes: 'Estimated allowance for ASI monuments, museums, camera fees, and shared guides—verify official entry fees locally.',
  };

  // 6. Activities & Experiences (per-person × active interest excursions)
  const hasHighActivityInterest =
    input.style.interests.includes('wildlife') ||
    input.style.interests.includes('adventure') ||
    input.style.interests.includes('nature-waterfalls') ||
    selection.eligibleDestinations.some(
      (d) => d.slug === 'chilika-lake' || d.slug === 'similipal',
    );
  const activityUnitRate = hasHighActivityInterest ? 650 : 350;
  const activitySessions = Math.min(durationDays, Math.max(1, Math.min(stopCount, 4)));
  const activitiesSubtotal = roundToNearestFifty(
    totalTravelers * activitySessions * activityUnitRate,
  );
  const activitiesItem: DeterministicExpenseItem = {
    category: 'activities',
    label: 'Experiences, Boating & Excursions',
    basis: 'per-person',
    basisLabel: 'Per-person × excursion',
    formula: `${totalTravelers} traveler${totalTravelers === 1 ? '' : 's'} × ${activitySessions} session${activitySessions === 1 ? '' : 's'} × ${formatInrPlain(activityUnitRate)}/session estimate`,
    unitRateInr: activityUnitRate,
    quantity: totalTravelers,
    multiplier: activitySessions,
    subtotalInr: activitiesSubtotal,
    isEstimate: true,
    notes: hasHighActivityInterest
      ? 'Includes estimated buffer for Chilika boating, forest entry/safari permits, or guided nature outings.'
      : 'Covers craft village visits, cultural performances, or optional beach/heritage experiences.',
  };

  // 7. Miscellaneous Contingency (8% group buffer)
  const preMiscTotal =
    travelItem.subtotalInr +
    accommodationItem.subtotalInr +
    foodItem.subtotalInr +
    localTransportItem.subtotalInr +
    sightseeingItem.subtotalInr +
    activitiesItem.subtotalInr;
  const miscSubtotal = Math.max(200, roundToNearestFifty(preMiscTotal * 0.08));
  const miscItem: DeterministicExpenseItem = {
    category: 'miscellaneous',
    label: 'Miscellaneous & Contingency Buffer (8%)',
    basis: 'group',
    basisLabel: 'Group (8% buffer)',
    formula: `8% of ${formatInrPlain(preMiscTotal)} subtotal (water, tips, temple offerings, emergencies)`,
    unitRateInr: miscSubtotal,
    quantity: 1,
    multiplier: 1,
    subtotalInr: miscSubtotal,
    isEstimate: true,
    notes: 'Covers drinking water, locker fees, minor shopping, local tips, and unforeseen transit adjustments.',
  };

  const categories: DeterministicExpenseItem[] = [
    travelItem,
    accommodationItem,
    foodItem,
    localTransportItem,
    sightseeingItem,
    activitiesItem,
    miscItem,
  ];

  const estimatedTotalInr = categories.reduce((sum, item) => sum + item.subtotalInr, 0);

  return {
    categories,
    estimatedTotalInr,
    rooms,
    nights,
  };
}

function buildLowerCostAlternatives(
  input: GenerateItineraryBody,
  selection: Pick<
    DestinationSelectionResult,
    'effectiveDurationDays' | 'eligibleDestinations' | 'primaryRegionClusters'
  >,
  baselineTotalInr: number,
): LowerCostAlternative[] {
  const alternatives: LowerCostAlternative[] = [];

  // Alternative 1: Step down accommodation tier without altering the user's actual request
  if (input.budget.accommodationTier !== 'budget' && selection.effectiveDurationDays > 1) {
    const nextTier = input.budget.accommodationTier === 'premium' ? 'standard' : 'budget';
    const simulated = calculateCoreCategories(
      {
        ...input,
        budget: {
          ...input.budget,
          accommodationTier: nextTier,
        },
      },
      selection,
    );
    const savings = baselineTotalInr - simulated.estimatedTotalInr;
    if (savings > 0) {
      alternatives.push({
        id: `alt-stay-${nextTier}`,
        title: `Switch stay tier from ${input.budget.accommodationTier} to ${nextTier}`,
        description: `Choosing clean ${nextTier} hotels or OTDC Panthanivas properties lowers room-night and meal estimates while keeping your exact route and dates.`,
        estimatedSavingsInr: savings,
        projectedTotalInr: simulated.estimatedTotalInr,
        affectsConstraint: 'accommodationTier',
      });
    }
  }

  // Alternative 2: Switch private cab / rental vehicle to train or public transport
  if (
    input.transportation.mode === 'private-cab' ||
    input.transportation.mode === 'rental-vehicle'
  ) {
    const simulated = calculateCoreCategories(
      {
        ...input,
        transportation: {
          ...input.transportation,
          mode: 'train',
        },
      },
      selection,
    );
    const savings = baselineTotalInr - simulated.estimatedTotalInr;
    if (savings > 0) {
      alternatives.push({
        id: 'alt-transport-rail',
        title: 'Use rail & local buses instead of a dedicated vehicle',
        description:
          'Bhubaneswar, Puri, Cuttack, and Berhampur are well connected by trains and regular buses, cutting daily vehicle hire costs significantly.',
        estimatedSavingsInr: savings,
        projectedTotalInr: simulated.estimatedTotalInr,
        affectsConstraint: 'transportation.mode',
      });
    }
  }

  // Alternative 3: Focus on a single regional cluster if spanning multiple clusters
  if (selection.primaryRegionClusters.length > 1) {
    const singleClusterSelection = {
      ...selection,
      primaryRegionClusters: [selection.primaryRegionClusters[0]],
      eligibleDestinations: selection.eligibleDestinations.slice(
        0,
        Math.max(1, selection.primaryRegionClusters[0].destinationSlugs.length),
      ),
    };
    const simulated = calculateCoreCategories(input, singleClusterSelection);
    const savings = baselineTotalInr - simulated.estimatedTotalInr;
    if (savings > 0) {
      alternatives.push({
        id: 'alt-single-region',
        title: 'Focus on one Odisha region instead of multi-region hops',
        description: `Concentrating on ${selection.primaryRegionClusters[0].label} reduces long highway transfers and sightseeing overhead.`,
        estimatedSavingsInr: savings,
        projectedTotalInr: simulated.estimatedTotalInr,
        affectsConstraint: 'destinationSlugs',
      });
    }
  }

  // Alternative 4: Shorten trip by 1 day if trip is >= 3 days
  if (selection.effectiveDurationDays >= 3) {
    const shorterDuration = selection.effectiveDurationDays - 1;
    const simulated = calculateCoreCategories(
      {
        ...input,
        durationDays: shorterDuration,
      },
      {
        ...selection,
        effectiveDurationDays: shorterDuration,
      },
    );
    const savings = baselineTotalInr - simulated.estimatedTotalInr;
    if (savings > 0) {
      alternatives.push({
        id: 'alt-shorter-duration',
        title: `Trim trip length from ${selection.effectiveDurationDays} to ${shorterDuration} days`,
        description: `Removing 1 overnight stay and 1 day of local transit and meals reduces total estimated expenditure without changing hotel tier.`,
        estimatedSavingsInr: savings,
        projectedTotalInr: simulated.estimatedTotalInr,
        affectsConstraint: 'durationDays',
      });
    }
  }

  return alternatives.sort((a, b) => b.estimatedSavingsInr - a.estimatedSavingsInr);
}

export function calculateDeterministicBudget(
  input: GenerateItineraryBody,
  selection: Pick<
    DestinationSelectionResult,
    'effectiveDurationDays' | 'eligibleDestinations' | 'primaryRegionClusters'
  >,
): DeterministicBudgetSummary {
  const totalTravelers = input.travelers.adults + input.travelers.children;
  const effectiveGroupBudgetInr =
    input.budget.scope === 'per-person'
      ? Math.round(input.budget.amountInr * totalTravelers)
      : Math.round(input.budget.amountInr);
  const effectivePerPersonBudgetInr = Math.round(effectiveGroupBudgetInr / totalTravelers);

  const { categories, estimatedTotalInr, rooms, nights } = calculateCoreCategories(
    input,
    selection,
  );

  const estimatedPerPersonInr = Math.round(estimatedTotalInr / totalTravelers);
  const remainingBudgetInr = effectiveGroupBudgetInr - estimatedTotalInr;
  const shortfallInr = Math.max(0, estimatedTotalInr - effectiveGroupBudgetInr);

  let budgetStatus: DeterministicBudgetSummary['budgetStatus'] = 'within-budget';
  if (shortfallInr > 0) {
    budgetStatus = 'over-budget';
  } else if (remainingBudgetInr < Math.round(effectiveGroupBudgetInr * 0.1)) {
    budgetStatus = 'tight-fit';
  }

  const lowerCostAlternatives = buildLowerCostAlternatives(input, selection, estimatedTotalInr);

  const assumptions: string[] = [
    'All monetary figures are deterministic INR planning estimates computed by application rules—not live hotel rates, IRCTC/airline fares, or verified booking availability.',
    `Accommodation assumes ${rooms} double-occupancy room${rooms === 1 ? '' : 's'} for ${nights} night${nights === 1 ? '' : 's'} at the ${input.budget.accommodationTier} tier.`,
    input.travelers.children > 0
      ? `Meal budgets weight ${input.travelers.children} child traveler${input.travelers.children === 1 ? '' : 's'} at 65% of the adult daily dining estimate.`
      : 'Meal estimates cover standard local Odia dining and hotel meals per adult per day.',
    input.budget.includesTravelToOdisha
      ? `Round-trip travel from ${input.startingCity} is included as a planning allowance inside the total.`
      : 'Travel to and from Odisha is excluded per your selection; only local arrival/departure transfers inside Odisha are estimated.',
    input.transportation.costBasis === 'verified-user-data'
      ? 'You marked transportation costs as verified user data; treat the transport lines above as baseline placeholders to compare against your own quotes.'
      : 'Local and inter-city transport figures are baseline estimates and vary by season, vehicle type, and fuel rates.',
  ];

  return {
    currency: 'INR',
    allAmountsAreEstimates: true,
    estimateDisclaimer:
      'All costs shown are deterministic planning estimates in INR, not live prices, confirmed schedules, or real-time booking availability. Verify fares, monument entry fees, and stay tariffs before booking.',
    userBudgetInputInr: input.budget.amountInr,
    userBudgetScope: input.budget.scope,
    includesTravelToOdisha: input.budget.includesTravelToOdisha,
    effectiveGroupBudgetInr,
    effectivePerPersonBudgetInr,
    travelers: {
      adults: input.travelers.adults,
      children: input.travelers.children,
      total: totalTravelers,
      estimatedRooms: rooms,
    },
    durationDays: selection.effectiveDurationDays,
    nights,
    categories,
    estimatedTotalInr,
    estimatedPerPersonInr,
    remainingBudgetInr,
    shortfallInr,
    budgetStatus,
    assumptions,
    lowerCostAlternatives,
  };
}
