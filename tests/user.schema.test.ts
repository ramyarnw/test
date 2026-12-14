import { describe, expect, it } from 'vitest';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamsSchema,
} from '../src/modules/users/user.schema.js';

describe('createUserSchema', () => {
  it('accepts valid input and trims name', () => {
    const result = createUserSchema.parse({ name: '  Ada  ', email: 'ada@example.com' });
    expect(result).toEqual({ name: 'Ada', email: 'ada@example.com' });
  });

  it('trims and lowercases email', () => {
    const result = createUserSchema.parse({ name: 'Ada', email: '  ADA@Example.COM ' });
    expect(result.email).toBe('ada@example.com');
  });

  it('rejects a missing field', () => {
    expect(createUserSchema.safeParse({ name: 'Ada' }).success).toBe(false);
  });

  it('rejects unknown fields', () => {
    const result = createUserSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      role: 'admin',
    });
    expect(result.success).toBe(false);
  });
});

describe('updateUserSchema', () => {
  it('accepts a partial update', () => {
    expect(updateUserSchema.parse({ name: 'Grace' })).toEqual({ name: 'Grace' });
  });

  it('normalizes email when provided', () => {
    expect(updateUserSchema.parse({ email: ' GRACE@Example.com ' })).toEqual({
      email: 'grace@example.com',
    });
  });
});

describe('userIdParamsSchema', () => {
  it('accepts a UUID', () => {
    const id = '123e4567-e89b-42d3-a456-426614174000';
    expect(userIdParamsSchema.parse({ id })).toEqual({ id });
  });
});

describe('listUsersQuerySchema', () => {
  it('applies defaults when no params are given', () => {
    expect(listUsersQuerySchema.parse({})).toEqual({ limit: 20, offset: 0 });
  });

  it('coerces string values to numbers', () => {
    expect(listUsersQuerySchema.parse({ limit: '5', offset: '10' })).toEqual({
      limit: 5,
      offset: 10,
    });
  });

  it('rejects limit below 1', () => {
    expect(listUsersQuerySchema.safeParse({ limit: '0' }).success).toBe(false);
  });

  it('rejects non-integer values', () => {
    expect(listUsersQuerySchema.safeParse({ limit: '2.5' }).success).toBe(false);
  });
});
