import { z } from 'zod';
import {
  ACCOMMODATION_TIER_VALUES,
  BUDGET_FLEXIBILITY_VALUES,
  BUDGET_SCOPE_VALUES,
  PRIORITY_BALANCE_VALUES,
  TRANSPORT_COST_BASIS_VALUES,
  TRANSPORT_MODE_VALUES,
  TRAVEL_COMPANION_VALUES,
  TRAVEL_PACE_VALUES,
  TRIP_INTEREST_VALUES,
} from '../models/Itinerary.model.ts';

const isoDateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.');

export const generateItineraryBodySchema = z
  .object({
    startingCity: z
      .string()
      .trim()
      .min(2, 'Starting city must be at least 2 characters.')
      .max(80, 'Starting city must be 80 characters or fewer.'),
    destinationSlugs: z
      .array(
        z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid destination slug format.'),
      )
      .max(12, 'Select up to 12 destination preferences.')
      .default([]),
    customDestinationNotes: z.string().trim().max(240).optional().default(''),
    timingMode: z.enum(['dates', 'duration']),
    startDate: isoDateString.optional(),
    endDate: isoDateString.optional(),
    durationDays: z.number().int().min(1, 'Trip duration must be at least 1 day.').max(21, 'AI generation supports trips up to 21 days.'),
    travelers: z
      .object({
        adults: z.number().int().min(1, 'At least 1 adult is required.').max(20),
        children: z.number().int().min(0).max(15),
      })
      .strict()
      .refine((t) => t.adults + t.children <= 30, {
        message: 'Total party size cannot exceed 30 travelers.',
      }),
    budget: z
      .object({
        amountInr: z
          .number()
          .min(1000, 'Minimum planning budget is ₹1,000.')
          .max(5000000, 'Maximum planning budget is ₹50,00,000.'),
        scope: z.enum(BUDGET_SCOPE_VALUES),
        includesTravelToOdisha: z.boolean(),
        flexibility: z.enum(BUDGET_FLEXIBILITY_VALUES),
        accommodationTier: z.enum(ACCOMMODATION_TIER_VALUES),
        priorityBalance: z.enum(PRIORITY_BALANCE_VALUES),
      })
      .strict(),
    transportation: z
      .object({
        mode: z.enum(TRANSPORT_MODE_VALUES),
        costBasis: z.enum(TRANSPORT_COST_BASIS_VALUES),
        notes: z.string().trim().max(240).optional().default(''),
      })
      .strict(),
    style: z
      .object({
        interests: z
          .array(z.enum(TRIP_INTEREST_VALUES))
          .min(1, 'Select at least one travel interest.')
          .max(11),
        travelCompanion: z.enum(TRAVEL_COMPANION_VALUES),
        travelPace: z.enum(TRAVEL_PACE_VALUES),
        dietaryRequirements: z.string().trim().max(300).optional().default(''),
        accessibilityRequirements: z.string().trim().max(300).optional().default(''),
      })
      .strict(),
    /**
     * Explicit opt-in for clearly-labelled sample-data fallback when AI is unavailable.
     * Defaults to 'ai-only' so missing keys or AI outages never silently masquerade as AI output.
     */
    fallbackMode: z.enum(['ai-only', 'sample-template']).optional().default('ai-only'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.destinationSlugs.length === 0 && data.customDestinationNotes.trim().length < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['destinationSlugs'],
        message: 'Select at least one Odisha destination or provide custom destination notes.',
      });
    }

    if (data.timingMode === 'dates') {
      if (!data.startDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['startDate'],
          message: 'Start date is required when timingMode is "dates".',
        });
      }
      if (!data.endDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['endDate'],
          message: 'End date is required when timingMode is "dates".',
        });
      }
      if (data.startDate && data.endDate) {
        if (data.endDate < data.startDate) {
          ctx.addIssue({
            code: 'custom',
            path: ['endDate'],
            message: 'End date must be on or after start date.',
          });
        } else {
          const start = new Date(`${data.startDate}T00:00:00.000Z`).getTime();
          const end = new Date(`${data.endDate}T00:00:00.000Z`).getTime();
          const spanDays = Math.round((end - start) / 86400000) + 1;
          if (spanDays > 21) {
            ctx.addIssue({
              code: 'custom',
              path: ['endDate'],
              message: 'Date range cannot exceed 21 days for itinerary generation.',
            });
          }
        }
      }
    }
  });

export type GenerateItineraryBody = z.infer<typeof generateItineraryBodySchema>;

/**
 * Strict schema enforced on AI JSON output before returning to clients.
 */
export const aiDayScheduleSchema = z.object({
  dayNumber: z.number().int().min(1).max(21),
  title: z.string().trim().min(3).max(160),
  destinationSlug: z.string().trim().toLowerCase().min(1).max(100),
  destinationName: z.string().trim().min(1).max(120),
  region: z.string().trim().min(1).max(100),
  morning: z.string().trim().min(3).max(320),
  afternoon: z.string().trim().min(3).max(320),
  evening: z.string().trim().min(3).max(320),
  activities: z.array(z.string().trim().min(2).max(200)).min(1).max(10),
  transportSuggestion: z.string().trim().min(3).max(260),
  foodSuggestion: z.string().trim().max(260).optional().default(''),
  notes: z.string().trim().max(400).optional().default(''),
});

export const aiItineraryOutputSchema = z.object({
  suggestedTitle: z.string().trim().min(3).max(140),
  tripSummary: z.string().trim().min(10).max(900),
  geographicalGroupingNote: z.string().trim().min(5).max(500),
  days: z.array(aiDayScheduleSchema).min(1).max(21),
  destinationHighlights: z
    .array(
      z.object({
        slug: z.string().trim().toLowerCase().min(1).max(100),
        name: z.string().trim().min(1).max(120),
        region: z.string().trim().min(1).max(100),
        whySelected: z.string().trim().min(4).max(300),
      }),
    )
    .min(1)
    .max(12),
  transportSuggestions: z.array(z.string().trim().min(3).max(260)).min(1).max(8),
  expenseCategoryNotes: z
    .array(
      z.object({
        category: z.enum([
          'travel',
          'accommodation',
          'food',
          'localTransport',
          'sightseeing',
          'activities',
          'miscellaneous',
        ]),
        guidance: z.string().trim().min(4).max(260),
      }),
    )
    .min(1)
    .max(7),
  assumptions: z.array(z.string().trim().min(4).max(260)).min(1).max(10),
  warnings: z.array(z.string().trim().min(4).max(260)).max(10).default([]),
  costSavingAlternatives: z.array(z.string().trim().min(4).max(260)).min(1).max(8),
});

export type AiItineraryOutput = z.infer<typeof aiItineraryOutputSchema>;
