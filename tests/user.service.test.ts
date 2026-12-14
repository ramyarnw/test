import { beforeEach, describe, expect, it } from 'vitest';
import { AppError } from '../src/errors.js';
import { userRepository } from '../src/modules/users/user.repository.js';
import { userService } from '../src/modules/users/user.service.js';

describe('userService', () => {
  beforeEach(() => {
    userRepository.clear();
  });

  it('creates a user with id and timestamps', () => {
    const user = userService.create({ name: 'Ada', email: 'ada@example.com' });
    expect(user.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(user.name).toBe('Ada');
    expect(user.email).toBe('ada@example.com');
    expect(user.createdAt).toBe(user.updatedAt);
  });

  it('rejects a duplicate email on create with CONFLICT', () => {
    userService.create({ name: 'Ada', email: 'ada@example.com' });
    expect(() => userService.create({ name: 'Other', email: 'ada@example.com' })).toThrow(
      expect.objectContaining({ status: 409, code: 'CONFLICT' }),
    );
  });

  it('gets an existing user', () => {
    const created = userService.create({ name: 'Ada', email: 'ada@example.com' });
    expect(userService.get(created.id)).toEqual(created);
  });

  it('throws NOT_FOUND for a missing user', () => {
    try {
      userService.get('missing');
      expect.fail('expected to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).status).toBe(404);
    }
  });

  it('updates a user and bumps updatedAt', async () => {
    const created = userService.create({ name: 'Ada', email: 'ada@example.com' });
    await new Promise((r) => setTimeout(r, 5));
    const updated = userService.update(created.id, { name: 'Ada L.' });
    expect(updated.name).toBe('Ada L.');
    expect(updated.email).toBe('ada@example.com');
    expect(updated.updatedAt >= created.updatedAt).toBe(true);
    expect(updated.createdAt).toBe(created.createdAt);
  });

  it('allows updating a user to keep their own email', () => {
    const created = userService.create({ name: 'Ada', email: 'ada@example.com' });
    expect(() =>
      userService.update(created.id, { email: 'ada@example.com' }),
    ).not.toThrow();
  });

  it('rejects updating to an email owned by another user', () => {
    userService.create({ name: 'Ada', email: 'ada@example.com' });
    const grace = userService.create({ name: 'Grace', email: 'grace@example.com' });
    expect(() => userService.update(grace.id, { email: 'ada@example.com' })).toThrow(
      expect.objectContaining({ status: 409 }),
    );
  });

  it('throws NOT_FOUND when updating a missing user', () => {
    expect(() => userService.update('missing', { name: 'x' })).toThrow(
      expect.objectContaining({ status: 404 }),
    );
  });

  it('removes a user', () => {
    const created = userService.create({ name: 'Ada', email: 'ada@example.com' });
    userService.remove(created.id);
    expect(() => userService.get(created.id)).toThrow(expect.objectContaining({ status: 404 }));
  });

  it('throws NOT_FOUND when removing a missing user', () => {
    expect(() => userService.remove('missing')).toThrow(expect.objectContaining({ status: 404 }));
  });

  it('paginates the list and reports total', () => {
    for (let i = 0; i < 5; i++) {
      userService.create({ name: `User ${i}`, email: `user${i}@example.com` });
    }
    const page = userService.list(2, 1);
    expect(page.total).toBe(5);
    expect(page.items).toHaveLength(2);
  });
});
