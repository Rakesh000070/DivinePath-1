import { z } from 'zod';

export const registerBodySchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(100, 'Full name must be 100 characters or fewer.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(160, 'Email must be 160 characters or fewer.')
      .email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long.')
      .max(128, 'Password must be 128 characters or fewer.')
      .refine((val) => /[a-zA-Z]/.test(val) && /\d/.test(val), {
        message: 'Password must contain at least one letter and one number.',
      }),
    homeCity: z
      .string()
      .trim()
      .max(80, 'Home city must be 80 characters or fewer.')
      .optional()
      .default(''),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Enter a valid email address.'),
    password: z.string().min(1, 'Password is required.').max(128),
  })
  .strict();

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
