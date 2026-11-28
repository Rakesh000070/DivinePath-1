import { z } from 'zod';
import {
  ACCOMMODATION_TIER_VALUES,
  BUDGET_FLEXIBILITY_VALUES,
  BUDGET_SCOPE_VALUES,
  ITINERARY_STATUS_VALUES,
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
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format');

const dayStopSchema = z
  .object({
    dayNumber: z.number().int().min(1).max(30),
    title: z.string().trim().min(1).max(160),
    destinationSlug: z.string().trim().toLowerCase().max(100).optional(),
    activities: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

const itineraryCoreSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Trip title must be at least 3 characters.')
      .max(140, 'Trip title must be 140 characters or fewer.'),
    status: z.enum(ITINERARY_STATUS_VALUES).optional().default('draft'),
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
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid destination slug format'),
      )
      .max(20)
      .default([]),
    customDestinationNotes: z.string().trim().max(240).optional().default(''),
    timingMode: z.enum(['dates', 'duration']),
    startDate: isoDateString.optional(),
    endDate: isoDateString.optional(),
    durationDays: z.number().int().min(1).max(30),
    travelers: z
      .object({
        adults: z.number().int().min(1).max(20),
        children: z.number().int().min(0).max(15),
      })
      .strict()
      .refine((t) => t.adults + t.children <= 30, {
        message: 'Total party size cannot exceed 30 travelers.',
      }),
    budget: z
      .object({
        amountInr: z.number().min(1000).max(5000000),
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
    days: z.array(dayStopSchema).max(30).optional().default([]),
  })
  .strict();

export const createItineraryBodySchema = itineraryCoreSchema.superRefine((data, ctx) => {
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
    if (data.startDate && data.endDate && data.endDate < data.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be on or after start date.',
      });
    }
  }
});

export const updateItineraryBodySchema = itineraryCoreSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.endDate < data.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be on or after start date.',
      });
    }
  });

export const itineraryIdParamsSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{24}$/, 'Invalid itinerary identifier format.'),
  })
  .strict();

export type CreateItineraryBody = z.infer<typeof createItineraryBodySchema>;
export type UpdateItineraryBody = z.infer<typeof updateItineraryBodySchema>;
export type ItineraryIdParams = z.infer<typeof itineraryIdParamsSchema>;
