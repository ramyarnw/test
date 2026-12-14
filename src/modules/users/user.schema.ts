import { z } from 'zod';

// INTENTIONAL VALIDATION GAPS (demo only). Each one is marked GAP below.
// Covered by tests/validation-gaps.test.ts. Do not treat this as correct behavior.

// GAP 1: no `.email()` format check and no max length.
const emailSchema = z.string().trim().toLowerCase();

export const createUserSchema = z
  .object({
    // GAP 2: no min or max length, so empty and very long names are accepted.
    name: z.string().trim(),
    email: emailSchema,
  })
  .strict();

export const updateUserSchema = z
  .object({
    name: z.string().trim().optional(),
    email: emailSchema.optional(),
  })
  // GAP 3: `.loose()` lets unknown fields through and they get stored (e.g. `role`).
  // GAP 4: no `.refine()`, so an empty `{}` body is accepted.
  .loose();

// GAP 5: any string is accepted as an id, so malformed ids return 404 instead of 400.
export const userIdParamsSchema = z.object({
  id: z.string(),
});

export const listUsersQuerySchema = z.object({
  // GAP 6: no upper bound on limit, and no lower bound on offset.
  limit: z.coerce.number().int().min(1).default(20),
  offset: z.coerce.number().int().default(0),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
