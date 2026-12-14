/**
 * INTENTIONAL VALIDATION GAPS (demo only).
 *
 * Two kinds of test live here:
 *  1. "Gap" tests assert the CURRENT, flawed behavior. They pass today and prove
 *     the gap exists.
 *  2. "Expected" tests use `it.fails`. They describe the correct behavior. They
 *     pass today because the assertion fails, and they will start failing once a
 *     gap is fixed, which is the signal to flip them to normal `it`.
 *
 * Do not fix the gaps in src/modules/users/user.schema.ts without updating this file.
 */
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { userRepository } from '../src/modules/users/user.repository.js';

const app = createApp();
const UNKNOWN_ID = '123e4567-e89b-42d3-a456-426614174000';

async function createUser(overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/v1/users')
    .send({ name: 'Ada', email: 'ada@example.com', ...overrides });
  return res.body as { id: string; name: string; email: string };
}

beforeEach(() => {
  userRepository.clear();
});

describe('GAP 1: email format is not checked', () => {
  it('accepts a non-email string as email on create', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: 'Ada', email: 'not-an-email' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('not-an-email');
  });

  it('accepts an email with a 300-character local part (no max length)', async () => {
    const email = `${'a'.repeat(300)}@example.com`;
    const res = await request(app).post('/api/v1/users').send({ name: 'Ada', email });
    expect(res.status).toBe(201);
  });

  it.fails('expected: rejects an invalid email format', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: 'Ada', email: 'not-an-email' });
    expect(res.status).toBe(400);
  });
});

describe('GAP 2: name length is not checked', () => {
  it('accepts an empty name on create', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: '', email: 'ada@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('');
  });

  it('accepts a whitespace-only name, stored as empty after trim', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: '   ', email: 'ada@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('');
  });

  it('accepts a name over 100 characters', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: 'a'.repeat(5000), email: 'ada@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.name).toHaveLength(5000);
  });

  it.fails('expected: rejects an empty name', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: '', email: 'ada@example.com' });
    expect(res.status).toBe(400);
  });
});

describe('GAP 3: unknown fields are accepted on update and stored', () => {
  it('stores an unexpected "role" field via PATCH', async () => {
    const created = await createUser();
    const res = await request(app)
      .patch(`/api/v1/users/${created.id}`)
      .send({ role: 'admin' });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('admin');

    const fetched = await request(app).get(`/api/v1/users/${created.id}`);
    expect(fetched.body.role).toBe('admin');
  });

  it('lets PATCH overwrite the stored id field, so the record no longer matches its key', async () => {
    const created = await createUser();
    const res = await request(app)
      .patch(`/api/v1/users/${created.id}`)
      .send({ id: 'hijacked' });
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('hijacked');

    // Still reachable under the original URL, but reports the overwritten id.
    const fetched = await request(app).get(`/api/v1/users/${created.id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.id).toBe('hijacked');
  });

  it('still rejects unknown fields on create (control)', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({ name: 'Ada', email: 'ada@example.com', role: 'admin' });
    expect(res.status).toBe(400);
  });

  it.fails('expected: rejects unknown fields on PATCH', async () => {
    const created = await createUser();
    const res = await request(app)
      .patch(`/api/v1/users/${created.id}`)
      .send({ role: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('GAP 4: empty PATCH body is accepted', () => {
  it('returns 200 for PATCH with {}', async () => {
    const created = await createUser();
    const res = await request(app).patch(`/api/v1/users/${created.id}`).send({});
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.id);
  });

  it.fails('expected: rejects an empty PATCH body', async () => {
    const created = await createUser();
    const res = await request(app).patch(`/api/v1/users/${created.id}`).send({});
    expect(res.status).toBe(400);
  });
});

describe('GAP 5: malformed ids are not validated as UUIDs', () => {
  it('returns 404 instead of 400 for a non-UUID id on GET', async () => {
    const res = await request(app).get('/api/v1/users/not-a-uuid');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 404 instead of 400 for a non-UUID id on PATCH', async () => {
    const res = await request(app).patch('/api/v1/users/bad-id').send({ name: 'x' });
    expect(res.status).toBe(404);
  });

  it('returns 404 instead of 400 for a non-UUID id on DELETE', async () => {
    const res = await request(app).delete('/api/v1/users/bad-id');
    expect(res.status).toBe(404);
  });

  it.fails('expected: returns 400 for a non-UUID id', async () => {
    const res = await request(app).get('/api/v1/users/not-a-uuid');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('still returns 404 for a valid but unknown UUID (control)', async () => {
    const res = await request(app).get(`/api/v1/users/${UNKNOWN_ID}`);
    expect(res.status).toBe(404);
  });
});

describe('GAP 6: pagination bounds are not enforced', () => {
  it('accepts limit above 100', async () => {
    const res = await request(app).get('/api/v1/users?limit=1000');
    expect(res.status).toBe(200);
    expect(res.body.meta.limit).toBe(1000);
  });

  it('accepts a negative offset', async () => {
    const res = await request(app).get('/api/v1/users?offset=-5');
    expect(res.status).toBe(200);
    expect(res.body.meta.offset).toBe(-5);
  });

  it('still rejects limit of 0 (control)', async () => {
    const res = await request(app).get('/api/v1/users?limit=0');
    expect(res.status).toBe(400);
  });

  it.fails('expected: rejects limit above 100', async () => {
    const res = await request(app).get('/api/v1/users?limit=101');
    expect(res.status).toBe(400);
  });

  it.fails('expected: rejects a negative offset', async () => {
    const res = await request(app).get('/api/v1/users?offset=-1');
    expect(res.status).toBe(400);
  });
});
