import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { userRepository } from '../src/modules/users/user.repository.js';

const app = createApp();
const UNKNOWN_ID = '123e4567-e89b-42d3-a456-426614174000';

const validUser = { name: 'Ada Lovelace', email: 'ada@example.com' };

async function createUser(overrides: Partial<typeof validUser> = {}) {
  const res = await request(app)
    .post('/api/v1/users')
    .send({ ...validUser, ...overrides });
  return res.body as { id: string; name: string; email: string; createdAt: string; updatedAt: string };
}

describe('API', () => {
  beforeEach(() => {
    userRepository.clear();
  });

  describe('GET /health', () => {
    it('returns ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok' });
    });
  });

  describe('POST /api/v1/users', () => {
    it('creates a user and returns 201', async () => {
      const res = await request(app).post('/api/v1/users').send(validUser);
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com' });
      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body.createdAt).toEqual(expect.any(String));
      expect(res.body.updatedAt).toEqual(expect.any(String));
    });

    it('returns 400 VALIDATION_ERROR with details for a missing field', async () => {
      const res = await request(app).post('/api/v1/users').send({ email: 'ada@example.com' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'body.name' })]),
      );
    });

    it('returns 400 when the body is missing', async () => {
      const res = await request(app).post('/api/v1/users');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 for malformed JSON', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Content-Type', 'application/json')
        .send('{"name": "Ada",');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.message).toBe('Malformed JSON body');
    });

    it('returns 409 CONFLICT for a duplicate email', async () => {
      await createUser();
      const res = await request(app).post('/api/v1/users').send(validUser);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('treats emails case-insensitively for uniqueness', async () => {
      await createUser({ email: 'ada@example.com' });
      const res = await request(app)
        .post('/api/v1/users')
        .send({ name: 'Other', email: 'ADA@example.com' });
      expect(res.status).toBe(409);
    });
  });

  describe('GET /api/v1/users', () => {
    it('returns an empty list with meta', async () => {
      const res = await request(app).get('/api/v1/users');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        data: [],
        meta: { total: 0, limit: 20, offset: 0 },
      });
    });

    it('paginates with limit and offset', async () => {
      for (let i = 0; i < 3; i++) {
        await createUser({ name: `User ${i}`, email: `user${i}@example.com` });
      }
      const res = await request(app).get('/api/v1/users?limit=2&offset=1');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toEqual({ total: 3, limit: 2, offset: 1 });
    });

    it('returns 400 for a non-numeric offset', async () => {
      const res = await request(app).get('/api/v1/users?offset=abc');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('returns the user', async () => {
      const created = await createUser();
      const res = await request(app).get(`/api/v1/users/${created.id}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual(created);
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(app).get(`/api/v1/users/${UNKNOWN_ID}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

  });

  describe('PATCH /api/v1/users/:id', () => {
    it('updates the provided fields', async () => {
      const created = await createUser();
      const res = await request(app)
        .patch(`/api/v1/users/${created.id}`)
        .send({ name: 'Ada L.' });
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Ada L.');
      expect(res.body.email).toBe('ada@example.com');
    });

    it('returns 409 when the email belongs to another user', async () => {
      await createUser();
      const other = await createUser({ name: 'Grace', email: 'grace@example.com' });
      const res = await request(app)
        .patch(`/api/v1/users/${other.id}`)
        .send({ email: 'ada@example.com' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${UNKNOWN_ID}`)
        .send({ name: 'x' });
      expect(res.status).toBe(404);
    });

  });

  describe('DELETE /api/v1/users/:id', () => {
    it('deletes the user and returns 204', async () => {
      const created = await createUser();
      const res = await request(app).delete(`/api/v1/users/${created.id}`);
      expect(res.status).toBe(204);
      expect(res.text).toBe('');
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(app).delete(`/api/v1/users/${UNKNOWN_ID}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

  });

  describe('unknown routes', () => {
    it('returns 404 ROUTE_NOT_FOUND', async () => {
      const res = await request(app).get('/api/v1/nope');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
    });
  });

  describe('full flow', () => {
    it('create → get → list → update → delete → get returns 404', async () => {
      const created = await createUser();

      const got = await request(app).get(`/api/v1/users/${created.id}`);
      expect(got.status).toBe(200);

      const list = await request(app).get('/api/v1/users');
      expect(list.body.meta.total).toBe(1);

      const updated = await request(app)
        .patch(`/api/v1/users/${created.id}`)
        .send({ name: 'Updated' });
      expect(updated.body.name).toBe('Updated');

      const deleted = await request(app).delete(`/api/v1/users/${created.id}`);
      expect(deleted.status).toBe(204);

      const gone = await request(app).get(`/api/v1/users/${created.id}`);
      expect(gone.status).toBe(404);
    });
  });
});
