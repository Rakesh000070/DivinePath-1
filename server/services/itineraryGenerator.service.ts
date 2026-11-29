import { DESTINATION_SLUG_ALIASES } from '../data/seedDestinationsData.ts';
import type { IItineraryDayStop } from '../models/Itinerary.model.ts';
import { AppError } from '../utils/AppError.ts';
import {
  getItineraryResponseSchema,
  type StructuredAiProvider,
} from '../utils/geminiClient.ts';
import {
  aiItineraryOutputSchema,
  type AiItineraryOutput,
  type GenerateItineraryBody,
} from '../validators/generateItinerary.validator.ts';
import {
  calculateDeterministicBudget,
  type DeterministicBudgetSummary,
} from './budgetCalculator.service.ts';
import {
  selectEligibleDestinations,
  type DestinationSelectionResult,
} from './destinationSelection.service.ts';
import type { DestinationService, PublicDestination } from './destination.service.ts';

export type GenerationSource = 'gemini-ai' | 'sample-data-fallback';

export interface GeneratedItineraryResult {
  generationSource: GenerationSource;
  modelUsed: string | null;
  generatedAt: string;
  repairedOutput: boolean;
  liveDataDisclaimer: string;
  requestSummary: {
    startingCity: string;
    timingMode: GenerateItineraryBody['timingMode'];
    startDate?: string;
    endDate?: string;
    durationDays: number;
    travelers: GenerateItineraryBody['travelers'];
    transportMode: GenerateItineraryBody['transportation']['mode'];
    accommodationTier: GenerateItineraryBody['budget']['accommodationTier'];
    travelPace: GenerateItineraryBody['style']['travelPace'];
  };
  eligibleDestinations: Array<{
    slug: string;
    name: string;
    region: string;
    categoryLabel: string;
    suggestedDuration: string;
  }>;
  geographicalClusters: DestinationSelectionResult['primaryRegionClusters'];
  itinerary: AiItineraryOutput;
  /** Ready-to-save day outline matching ItineraryModel.days schema */
  saveableDays: IItineraryDayStop[];
  budget: DeterministicBudgetSummary;
  warnings: string[];
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function dedupeTrimmed(items: string[], maxCount: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of items) {
    const clean = entry.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxCount) break;
  }
  return out;
}

function resolveToEligibleDestination(
  rawSlug: unknown,
  rawName: unknown,
  eligible: PublicDestination[],
  fallbackIndex: number,
): { dest: PublicDestination; repaired: boolean } {
  const normalizedSlug = typeof rawSlug === 'string' ? rawSlug.trim().toLowerCase() : '';
  const canonicalSlug = DESTINATION_SLUG_ALIASES[normalizedSlug] ?? normalizedSlug;

  const exact = eligible.find((d) => d.slug === canonicalSlug);
  if (exact) return { dest: exact, repaired: canonicalSlug !== normalizedSlug };

  const normalizedName = typeof rawName === 'string' ? rawName.trim().toLowerCase() : '';
  if (normalizedName) {
    const byName = eligible.find((d) => d.name.toLowerCase() === normalizedName);
    if (byName) return { dest: byName, repaired: true };
  }

  return {
    dest: eligible[fallbackIndex % eligible.length],
    repaired: true,
  };
}

/**
 * Validates and safely repairs minor structural inconsistencies in AI JSON output
 * (e.g., fenced JSON, non-sequential day numbers, uncatalogued slugs, missing optional notes).
 * Rejects unparseable or fundamentally malformed output with 502 MALFORMED_AI_OUTPUT.
 */
export function parseAndValidateAiItineraryOutput(
  rawText: string,
  expectedDays: number,
  eligibleDestinations: PublicDestination[],
): { output: AiItineraryOutput; repaired: boolean } {
  const cleaned = stripMarkdownFences(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AppError(
      'The AI service returned malformed non-JSON itinerary output that could not be parsed safely.',
      502,
      'MALFORMED_AI_OUTPUT',
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AppError(
      'The AI service returned an invalid itinerary structure (expected a JSON object).',
      502,
      'MALFORMED_AI_OUTPUT',
    );
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.days) || obj.days.length === 0) {
    throw new AppError(
      'The AI itinerary response did not include a usable day-by-day schedule.',
      502,
      'MALFORMED_AI_OUTPUT',
    );
  }

  let repaired = cleaned !== rawText.trim();

  // Safely normalize day entries so dayNumber is strictly 1..expectedDays and slugs exist in catalog
  const slicedDays = obj.days.slice(0, expectedDays);
  if (obj.days.length !== expectedDays) {
    repaired = true;
  }

  const normalizedDays = slicedDays.map((entry, idx) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new AppError(
        `AI itinerary day ${idx + 1} was malformed.`,
        502,
        'MALFORMED_AI_OUTPUT',
      );
    }
    const dayObj = entry as Record<string, unknown>;
    const { dest, repaired: slugRepaired } = resolveToEligibleDestination(
      dayObj.destinationSlug,
      dayObj.destinationName,
      eligibleDestinations,
      idx,
    );
    if (slugRepaired || dayObj.dayNumber !== idx + 1) {
      repaired = true;
    }

    const rawActivities = Array.isArray(dayObj.activities)
      ? dayObj.activities.filter((a): a is string => typeof a === 'string' && a.trim().length >= 2)
      : [];
    const fallbackActivities =
      rawActivities.length > 0
        ? dedupeTrimmed(rawActivities, 10)
        : dest.attractions.slice(0, 3).map((a) => `Visit ${a.name}`);
    if (rawActivities.length === 0) {
      repaired = true;
    }

    return {
      dayNumber: idx + 1,
      title:
        typeof dayObj.title === 'string' && dayObj.title.trim().length >= 3
          ? dayObj.title.trim().slice(0, 160)
          : `Explore ${dest.name}`,
      destinationSlug: dest.slug,
      destinationName: dest.name,
      region: dest.region,
      morning:
        typeof dayObj.morning === 'string' && dayObj.morning.trim().length >= 3
          ? dayObj.morning.trim().slice(0, 320)
          : `Begin the morning exploring ${dest.attractions[0]?.name ?? dest.name}.`,
      afternoon:
        typeof dayObj.afternoon === 'string' && dayObj.afternoon.trim().length >= 3
          ? dayObj.afternoon.trim().slice(0, 320)
          : `Continue sightseeing around ${dest.attractions[1]?.name ?? dest.name} at a comfortable pace.`,
      evening:
        typeof dayObj.evening === 'string' && dayObj.evening.trim().length >= 3
          ? dayObj.evening.trim().slice(0, 320)
          : `Unwind in the evening with local Odia cuisine near ${dest.name}.`,
      activities: fallbackActivities,
      transportSuggestion:
        typeof dayObj.transportSuggestion === 'string' && dayObj.transportSuggestion.trim().length >= 3
          ? dayObj.transportSuggestion.trim().slice(0, 260)
          : `Use local transport or pre-arranged transfers around ${dest.name}.`,
      foodSuggestion:
        typeof dayObj.foodSuggestion === 'string' ? dayObj.foodSuggestion.trim().slice(0, 260) : '',
      notes: typeof dayObj.notes === 'string' ? dayObj.notes.trim().slice(0, 400) : '',
    };
  });

  // Pad missing trailing days only if AI returned at least half the requested days; otherwise reject as malformed
  if (normalizedDays.length < expectedDays) {
    if (normalizedDays.length < Math.ceil(expectedDays / 2)) {
      throw new AppError(
        `AI itinerary returned only ${normalizedDays.length} of ${expectedDays} requested days.`,
        502,
        'MALFORMED_AI_OUTPUT',
      );
    }
    repaired = true;
    for (let dayNum = normalizedDays.length + 1; dayNum <= expectedDays; dayNum++) {
      const dest = eligibleDestinations[(dayNum - 1) % eligibleDestinations.length];
      normalizedDays.push({
        dayNumber: dayNum,
        title: `Leisure & Local Discovery in ${dest.name}`,
        destinationSlug: dest.slug,
        destinationName: dest.name,
        region: dest.region,
        morning: `Morning visit to ${dest.attractions[0]?.name ?? dest.name}.`,
        afternoon: `Flexible afternoon for local crafts, food, or return transfers from ${dest.name}.`,
        evening: `Relaxed evening or onward departure preparation.`,
        activities: dest.attractions.slice(0, 2).map((a) => a.name),
        transportSuggestion: `Confirm return transfer timing from ${dest.name} in advance.`,
        foodSuggestion: 'Sample regional Odia thali or coastal specialties.',
        notes: 'Added to complete the requested trip duration.',
      });
    }
  }

  const rawHighlights = Array.isArray(obj.destinationHighlights) ? obj.destinationHighlights : [];
  const normalizedHighlights =
    rawHighlights.length > 0
      ? rawHighlights
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(0, 12)
          .map((item, idx) => {
            const { dest } = resolveToEligibleDestination(
              item.slug,
              item.name,
              eligibleDestinations,
              idx,
            );
            return {
              slug: dest.slug,
              name: dest.name,
              region: dest.region,
              whySelected:
                typeof item.whySelected === 'string' && item.whySelected.trim().length >= 4
                  ? item.whySelected.trim().slice(0, 300)
                  : dest.shortDescription.slice(0, 300),
            };
          })
      : eligibleDestinations.map((dest) => ({
          slug: dest.slug,
          name: dest.name,
          region: dest.region,
          whySelected: dest.shortDescription.slice(0, 300),
        }));

  if (rawHighlights.length === 0) repaired = true;

  const allowedCategories = new Set([
    'travel',
    'accommodation',
    'food',
    'localTransport',
    'sightseeing',
    'activities',
    'miscellaneous',
  ]);
  const rawExpenseNotes = Array.isArray(obj.expenseCategoryNotes) ? obj.expenseCategoryNotes : [];
  const normalizedExpenseNotes = rawExpenseNotes
    .filter(
      (item): item is { category: string; guidance: string } =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as Record<string, unknown>).category === 'string' &&
            allowedCategories.has((item as Record<string, unknown>).category as string) &&
            typeof (item as Record<string, unknown>).guidance === 'string' &&
            ((item as Record<string, unknown>).guidance as string).trim().length >= 4,
        ),
    )
    .slice(0, 7)
    .map((item) => ({
      category: item.category,
      guidance: item.guidance.trim().slice(0, 260),
    }));

  const candidate = {
    suggestedTitle:
      typeof obj.suggestedTitle === 'string' && obj.suggestedTitle.trim().length >= 3
        ? obj.suggestedTitle.trim().slice(0, 140)
        : `${expectedDays}-Day Odisha Itinerary`,
    tripSummary:
      typeof obj.tripSummary === 'string' && obj.tripSummary.trim().length >= 10
        ? obj.tripSummary.trim().slice(0, 900)
        : `A ${expectedDays}-day Odisha travel outline covering ${eligibleDestinations.map((d) => d.name).join(', ')}.`,
    geographicalGroupingNote:
      typeof obj.geographicalGroupingNote === 'string' &&
      obj.geographicalGroupingNote.trim().length >= 5
        ? obj.geographicalGroupingNote.trim().slice(0, 500)
        : 'Stops are grouped by Odisha regional corridor to minimize highway backtracking.',
    days: normalizedDays,
    destinationHighlights: normalizedHighlights,
    transportSuggestions:
      Array.isArray(obj.transportSuggestions) && obj.transportSuggestions.length > 0
        ? dedupeTrimmed(
            obj.transportSuggestions.filter((x): x is string => typeof x === 'string'),
            8,
          )
        : ['Plan inter-town transfers during daylight hours and verify schedules locally.'],
    expenseCategoryNotes:
      normalizedExpenseNotes.length > 0
        ? normalizedExpenseNotes
        : [
            {
              category: 'accommodation',
              guidance: 'Compare hotel and OTDC Panthanivas options ahead of peak winter or festival dates.',
            },
          ],
    assumptions:
      Array.isArray(obj.assumptions) && obj.assumptions.length > 0
        ? dedupeTrimmed(
            obj.assumptions.filter((x): x is string => typeof x === 'string'),
            10,
          )
        : ['All timings and logistics are planning outlines; verify local temple and park hours before travel.'],
    warnings: Array.isArray(obj.warnings)
      ? dedupeTrimmed(
          obj.warnings.filter((x): x is string => typeof x === 'string'),
          10,
        )
      : [],
    costSavingAlternatives:
      Array.isArray(obj.costSavingAlternatives) && obj.costSavingAlternatives.length > 0
        ? dedupeTrimmed(
            obj.costSavingAlternatives.filter((x): x is string => typeof x === 'string'),
            8,
          )
        : ['Travel off-peak (non-festival weekdays) and combine nearby coastal stops in a single day.'],
  };

  const validated = aiItineraryOutputSchema.safeParse(candidate);
  if (!validated.success) {
    throw new AppError(
      'The AI itinerary output failed schema validation after safe repair.',
      502,
      'MALFORMED_AI_OUTPUT',
      validated.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }

  return { output: validated.data, repaired };
}

function buildSystemInstruction(): string {
  return [
    'You are an expert Odisha travel planner for Odisha Explorer AI.',
    'Generate a practical, culturally respectful, geographically coherent day-by-day Odisha itinerary strictly as JSON matching the provided schema.',
    'HARD RULES:',
    '1. Use ONLY destination slugs from the provided eligible Odisha destinations list.',
    '2. Respect the exact durationDays (generate exactly 1..durationDays), traveler mix, pace, dietary requirements, and accessibility requirements.',
    '3. Group stops by regional corridor to minimize unnecessary backtracking.',
    '4. NEVER invent live ticket prices, hotel tariffs, exact train/bus departure times, live seat availability, or star ratings.',
    '5. Do NOT compute final budget totals (the server calculates deterministic INR totals separately). Keep expenseCategoryNotes qualitative and advisory.',
    '6. Clearly note practical local cautions (temple entry customs, seasonal monsoon closures such as Similipal, coastal heat, or long highway drives) in warnings.',
  ].join('\n');
}

function buildUserPrompt(
  input: GenerateItineraryBody,
  selection: DestinationSelectionResult,
  budget: DeterministicBudgetSummary,
): string {
  const destinationCatalogContext = selection.eligibleDestinations.map((dest) => ({
    slug: dest.slug,
    name: dest.name,
    region: dest.region,
    category: dest.categoryLabel,
    suggestedDuration: dest.suggestedDuration,
    seasonalGuidance: dest.seasonalGuidance,
    attractions: dest.attractions.map((a) => `${a.name}: ${a.summary}`),
    travelTips: dest.travelTips,
  }));

  return JSON.stringify(
    {
      task: 'Generate a structured Odisha itinerary matching these validated user preferences and eligible destinations.',
      preferences: {
        startingCity: input.startingCity,
        timingMode: input.timingMode,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        durationDays: selection.effectiveDurationDays,
        travelers: input.travelers,
        budgetScope: input.budget.scope,
        effectiveGroupBudgetInr: budget.effectiveGroupBudgetInr,
        budgetStatusFromCalculator: budget.budgetStatus,
        shortfallInrFromCalculator: budget.shortfallInr,
        accommodationTier: input.budget.accommodationTier,
        budgetFlexibility: input.budget.flexibility,
        priorityBalance: input.budget.priorityBalance,
        transportMode: input.transportation.mode,
        transportNotes: input.transportation.notes || null,
        interests: input.style.interests,
        travelCompanion: input.style.travelCompanion,
        travelPace: input.style.travelPace,
        dietaryRequirements: input.style.dietaryRequirements || null,
        accessibilityRequirements: input.style.accessibilityRequirements || null,
        customDestinationNotes: input.customDestinationNotes || null,
      },
      geographicalClusters: selection.primaryRegionClusters,
      preComputedWarnings: selection.constraintWarnings,
      eligibleDestinations: destinationCatalogContext,
    },
    null,
    2,
  );
}

/**
 * Clearly labelled sample-data fallback built strictly from the curated destination dataset
 * when the user explicitly opts in during an AI outage. Never masquerades as Gemini output.
 */
function buildSampleDataFallbackOutput(
  input: GenerateItineraryBody,
  selection: DestinationSelectionResult,
  budget: DeterministicBudgetSummary,
): AiItineraryOutput {
  const daysCount = selection.effectiveDurationDays;
  const stops = selection.eligibleDestinations;

  const days = Array.from({ length: daysCount }, (_, index) => {
    const dest = stops[Math.min(stops.length - 1, Math.floor((index * stops.length) / daysCount))];
    const a1 = dest.attractions[0];
    const a2 = dest.attractions[1] ?? a1;
    const a3 = dest.attractions[2];

    const activities = [
      a1 ? `Visit ${a1.name}` : `Explore ${dest.name}`,
      ...(a2 && a2.name !== a1?.name ? [`Discover ${a2.name}`] : []),
      ...(a3 ? [`Optional stop: ${a3.name}`] : []),
    ];

    return {
      dayNumber: index + 1,
      title:
        index === 0
          ? `Arrival from ${input.startingCity} & ${dest.name}`
          : index === daysCount - 1
            ? `${dest.name} Highlights & Return Preparation`
            : `${dest.name} (${dest.region})`,
      destinationSlug: dest.slug,
      destinationName: dest.name,
      region: dest.region,
      morning: a1
        ? `Start early at ${a1.name} — ${a1.summary}`
        : `Begin your morning exploring the main heritage and natural highlights of ${dest.name}.`,
      afternoon: a2
        ? `Continue to ${a2.name} — ${a2.summary}`
        : `Enjoy an unhurried afternoon walk and local craft exploration around ${dest.name}.`,
      evening:
        index === daysCount - 1
          ? `Wrap up souvenirs and prepare for your onward journey back toward ${input.startingCity}.`
          : `Relax in the evening and explore local dining around ${dest.name}.`,
      activities,
      transportSuggestion: `Plan transfers using your preferred ${input.transportation.mode.replace('-', ' ')} mode; confirm local routes ahead of departure.`,
      foodSuggestion: input.style.dietaryRequirements
        ? `Look for traditional Odia eateries accommodating: ${input.style.dietaryRequirements}.`
        : 'Try regional Odia specialties such as Dalma, Pakhala, or Chhena Poda at well-reviewed local spots.',
      notes: dest.travelTips[0] ?? 'Verify local opening hours and temple customs before visiting.',
    };
  });

  const titleNames = stops.slice(0, 2).map((d) => d.name).join(' & ');
  return {
    suggestedTitle: `${daysCount}-Day ${titleNames || 'Odisha'} Sample Outline`,
    tripSummary: `Sample-data fallback outline (generated without live AI) organizing ${stops.map((d) => d.name).join(', ')} across ${daysCount} day${daysCount === 1 ? '' : 's'} for ${input.travelers.adults + input.travelers.children} traveler${input.travelers.adults + input.travelers.children === 1 ? '' : 's'} starting from ${input.startingCity}.`,
    geographicalGroupingNote: `Stops are sequenced across ${selection.primaryRegionClusters.map((c) => c.label).join(' → ')} using the curated Odisha destination catalog.`,
    days,
    destinationHighlights: stops.map((dest) => ({
      slug: dest.slug,
      name: dest.name,
      region: dest.region,
      whySelected: dest.shortDescription,
    })),
    transportSuggestions: [
      `Primary preference recorded: ${input.transportation.mode.replace('-', ' ')}. Verify exact schedules and fares locally before booking.`,
      'Group nearby Coastal Odisha sights (Bhubaneswar, Dhauli, Puri, Konark) along connected highway corridors to minimize road time.',
    ],
    expenseCategoryNotes: [
      {
        category: 'accommodation',
        guidance: `Budgeted at the ${input.budget.accommodationTier} tier (${budget.travelers.estimatedRooms} room(s) × ${budget.nights} night(s)). Compare hotel and OTDC properties in advance.`,
      },
      {
        category: 'localTransport',
        guidance: 'Confirm day-hire cab inclusions or local bus/rail timings directly with operators.',
      },
      {
        category: 'sightseeing',
        guidance: 'Entry fees, boat rides, and guide charges are planning estimates only—verify official rates on arrival.',
      },
    ],
    assumptions: [
      'This itinerary was assembled from Odisha Explorer AI’s curated sample destination dataset (sample-data fallback) rather than live AI generation.',
      'All expenses are deterministic planning estimates, not live fares or guaranteed availability.',
    ],
    warnings: [
      'Sample-data fallback mode active: live AI personalization was not used for this preview.',
      ...selection.constraintWarnings,
    ],
    costSavingAlternatives:
      budget.lowerCostAlternatives.length > 0
        ? budget.lowerCostAlternatives.map((alt) => `${alt.title} (est. savings ~₹${alt.estimatedSavingsInr.toLocaleString('en-IN')}).`)
        : ['Consider off-peak weekday travel and public transit links between Bhubaneswar, Cuttack, and Puri.'],
  };
}

function toSaveableDays(aiDays: AiItineraryOutput['days']): IItineraryDayStop[] {
  return aiDays.map((day) => ({
    dayNumber: day.dayNumber,
    title: day.title,
    destinationSlug: day.destinationSlug,
    activities: dedupeTrimmed(
      [
        `Morning: ${day.morning}`,
        `Afternoon: ${day.afternoon}`,
        `Evening: ${day.evening}`,
        ...day.activities,
      ],
      10,
    ).map((item) => item.slice(0, 200)),
    notes: [day.transportSuggestion, day.foodSuggestion, day.notes]
      .filter((part) => part && part.trim().length > 0)
      .join(' | ')
      .slice(0, 500),
  }));
}

export class ItineraryGeneratorService {
  private readonly destinationService: DestinationService;
  private readonly aiProvider: StructuredAiProvider;
  private readonly logLevel: 'silent' | 'error' | 'warn' | 'info' | 'debug';

  constructor(
    destinationService: DestinationService,
    aiProvider: StructuredAiProvider,
    logLevel: 'silent' | 'error' | 'warn' | 'info' | 'debug' = 'info',
  ) {
    this.destinationService = destinationService;
    this.aiProvider = aiProvider;
    this.logLevel = logLevel;
  }

  private logStage(
    level: 'info' | 'warn' | 'error',
    stage: string,
    fields: Record<string, unknown>,
  ): void {
    if (this.logLevel === 'silent') return;
    if (this.logLevel === 'error' && level !== 'error') return;
    if (this.logLevel === 'warn' && level === 'info') return;

    const line = `[ai-itinerary] ${JSON.stringify({
      timestamp: new Date().toISOString(),
      stage,
      ...fields,
    })}`;
    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.info(line);
    }
  }

  async estimateBudget(input: GenerateItineraryBody): Promise<{
    budget: DeterministicBudgetSummary;
    eligibleDestinations: Array<{ slug: string; name: string; region: string }>;
    warnings: string[];
  }> {
    const selection = await selectEligibleDestinations(input, this.destinationService);
    const budget = calculateDeterministicBudget(input, selection);
    return {
      budget,
      eligibleDestinations: selection.eligibleDestinations.map((dest) => ({
        slug: dest.slug,
        name: dest.name,
        region: dest.region,
      })),
      warnings: selection.constraintWarnings,
    };
  }

  async generate(
    input: GenerateItineraryBody,
    options?: { requestId?: string },
  ): Promise<GeneratedItineraryResult> {
    const requestId = options?.requestId;

    // Step 1: Retrieve eligible Odisha destination candidates & enforce geographical/pacing constraints
    const selection = await selectEligibleDestinations(input, this.destinationService);

    // Step 2: Run deterministic INR budget calculation independently of the AI
    const budget = calculateDeterministicBudget(input, selection);

    this.logStage('info', 'destinations_and_budget_ready', {
      requestId,
      durationDays: selection.effectiveDurationDays,
      eligibleCount: selection.eligibleDestinations.length,
      clusterCount: selection.primaryRegionClusters.length,
      fallbackMode: input.fallbackMode,
      budgetStatus: budget.budgetStatus,
    });

    let aiOutput: AiItineraryOutput;
    let generationSource: GenerationSource = 'gemini-ai';
    let modelUsed: string | null = this.aiProvider.modelName;
    let repairedOutput = false;

    if (input.fallbackMode === 'sample-template') {
      aiOutput = buildSampleDataFallbackOutput(input, selection, budget);
      generationSource = 'sample-data-fallback';
      modelUsed = null;
      this.logStage('info', 'sample_fallback_built', {
        requestId,
        daysCount: aiOutput.days.length,
      });
    } else {
      // Step 3: Invoke server-side Gemini API with validated preferences & eligible catalog data
      const rawJson = await this.aiProvider.generateStructuredJson({
        systemInstruction: buildSystemInstruction(),
        prompt: buildUserPrompt(input, selection, budget),
        responseSchema: getItineraryResponseSchema(),
        requestId,
      });

      // Step 4: Validate and safely repair minor AI output issues; reject malformed JSON/schedules
      try {
        const validated = parseAndValidateAiItineraryOutput(
          rawJson,
          selection.effectiveDurationDays,
          selection.eligibleDestinations,
        );
        aiOutput = validated.output;
        repairedOutput = validated.repaired;
        this.logStage('info', 'response_parsed_and_validated', {
          requestId,
          daysCount: aiOutput.days.length,
          repairedOutput,
        });
      } catch (err) {
        this.logStage('error', 'response_parse_validation_failed', {
          requestId,
          errorCode: err instanceof AppError ? err.code : 'UNKNOWN',
          httpStatus: err instanceof AppError ? err.statusCode : 500,
          message: err instanceof Error ? err.message : String(err),
        });
        throw err;
      }
    }

    const mergedWarnings = dedupeTrimmed(
      [
        ...(budget.shortfallInr > 0
          ? [
              `Estimated trip cost (₹${budget.estimatedTotalInr.toLocaleString('en-IN')}) exceeds your configured budget (₹${budget.effectiveGroupBudgetInr.toLocaleString('en-IN')}) by ₹${budget.shortfallInr.toLocaleString('en-IN')}. Review the lower-cost alternatives below; your preferences were not silently modified.`,
            ]
          : []),
        ...selection.constraintWarnings,
        ...aiOutput.warnings,
      ],
      12,
    );

    return {
      generationSource,
      modelUsed,
      generatedAt: new Date().toISOString(),
      repairedOutput,
      liveDataDisclaimer:
        'Generated schedules and budget estimates are for trip planning only. Prices, hotel tariffs, transit timings, monument hours, and booking availability are NOT live and must be verified before booking.',
      requestSummary: {
        startingCity: input.startingCity,
        timingMode: input.timingMode,
        ...(input.timingMode === 'dates' && input.startDate ? { startDate: input.startDate } : {}),
        ...(input.timingMode === 'dates' && input.endDate ? { endDate: input.endDate } : {}),
        durationDays: selection.effectiveDurationDays,
        travelers: { ...input.travelers },
        transportMode: input.transportation.mode,
        accommodationTier: input.budget.accommodationTier,
        travelPace: input.style.travelPace,
      },
      eligibleDestinations: selection.eligibleDestinations.map((dest) => ({
        slug: dest.slug,
        name: dest.name,
        region: dest.region,
        categoryLabel: dest.categoryLabel,
        suggestedDuration: dest.suggestedDuration,
      })),
      geographicalClusters: selection.primaryRegionClusters,
      itinerary: {
        ...aiOutput,
        warnings: mergedWarnings,
      },
      saveableDays: toSaveableDays(aiOutput.days),
      budget,
      warnings: mergedWarnings,
    };
  }
}
