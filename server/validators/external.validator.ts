import { z } from 'zod';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

export const weatherDestinationParamsSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, 'Destination slug must be at least 2 characters.')
      .max(100, 'Destination slug must be 100 characters or fewer.')
      .regex(SLUG_REGEX, 'Destination slug may only contain letters, numbers, and hyphens.')
      .transform((val) => val.toLowerCase()),
  })
  .strict();

export const weatherForecastQuerySchema = z
  .object({
    days: z.coerce
      .number()
      .int('Forecast days must be a whole number.')
      .min(1, 'Forecast days must be at least 1.')
      .max(5, 'Forecast days cannot exceed 5.')
      .default(3),
  })
  .strict();

export type WeatherDestinationParams = z.infer<typeof weatherDestinationParamsSchema>;
export type WeatherForecastQuery = z.infer<typeof weatherForecastQuerySchema>;
