import { z } from 'zod';
import {
  BUDGET_TIER_VALUES,
  ODISHA_REGION_VALUES,
  TOURISM_CATEGORY_VALUES,
} from '../models/Destination.model.ts';

export const DESTINATION_SORT_VALUES = [
  'featured',
  'name-asc',
  'name-desc',
  'duration-short',
  'duration-long',
] as const;

export type DestinationSortOption = (typeof DESTINATION_SORT_VALUES)[number];

export const listDestinationsQuerySchema = z
  .object({
    q: z.string().trim().max(100, 'Search query must be 100 characters or fewer').optional(),
    search: z.string().trim().max(100, 'Search query must be 100 characters or fewer').optional(),
    category: z.enum(['all', ...TOURISM_CATEGORY_VALUES]).optional().default('all'),
    region: z.enum(['all', ...ODISHA_REGION_VALUES]).optional().default('all'),
    budget: z.enum(['all', ...BUDGET_TIER_VALUES]).optional().default('all'),
    featured: z.enum(['true', 'false']).optional(),
    sort: z.enum(DESTINATION_SORT_VALUES).optional().default('featured'),
    page: z.coerce.number().int().min(1).max(100).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(24),
  })
  .strict();

export const destinationSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Destination slug is required')
    .max(100, 'Destination slug must be 100 characters or fewer')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Destination slug may only contain lowercase letters, numbers, and hyphens'),
});

export type ListDestinationsQuery = z.infer<typeof listDestinationsQuerySchema>;
export type DestinationSlugParams = z.infer<typeof destinationSlugParamsSchema>;
