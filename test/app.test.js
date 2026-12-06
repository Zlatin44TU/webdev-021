import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createApp } from '../src/app.js';

function fakePool() {
  return {
    query: async (sql) => {
      if (sql.includes('SELECT 1')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('FROM labs')) return { rows: [{ id: 1, name: 'Lab 1', capacity: 8 }] };
      if (sql.includes('INSERT INTO users')) return { rows: [{ id: 1, email: 'a@example.com', name: 'A', password_hash: null }] };
      if (sql.includes('FROM users')) return { rows: [] };
      if (sql.includes('COUNT(*)')) return { rows: [{ count: 0 }] };
      if (sql.includes('INSERT INTO bookings')) return { rows: [{ id: 1, title: 'Study', lab_id: 1 }] };
      if (sql.includes('FROM bookings')) return { rows: [] };
      return { rows: [] };
    },
  };
}

const config = {
  databaseUrl: 'postgres://test',
  sessionSecret: 'test-secret',
  publicBaseUrl: 'http://localhost:3000',
  modelKey: '',
  modelName: 'test',
};

test('health reports database success', async () => {
  const response = await supertest(createApp({ config, pool: fakePool() })).get('/health');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok', db: 'ok' });
});

test('health reports database failure', async () => {
  const pool = { query: async () => { throw new Error('down'); } };
  const response = await supertest(createApp({ config, pool })).get('/health');
  assert.equal(response.status, 503);
  assert.deepEqual(response.body, { status: 'error', db: 'down' });
});

test('missing API route returns a readable 404', async () => {
  const response = await supertest(createApp({ config, pool: fakePool() })).get('/api/no-such-route');
  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: 'Not found' });
});

test('broken JSON returns a readable 400', async () => {
  const response = await supertest(createApp({ config, pool: fakePool() }))
    .post('/api/bookings')
    .set('content-type', 'application/json')
    .send('{');
  assert.equal(response.status, 400);
  assert.match(response.body.error, /invalid/i);
});

test('AC-7 unauthenticated booking write returns 401', async () => {
  const response = await supertest(createApp({ config, pool: fakePool() }))
    .post('/api/bookings')
    .send({ title: 'Study', labId: 1 });
  assert.equal(response.status, 401);
});

test('me returns no user before sign-in and logout clears the session', async () => {
  const app = createApp({ config, pool: fakePool() });
  const me = await supertest(app).get('/api/auth/me');
  assert.deepEqual(me.body, { user: null });
  const logout = await supertest(app).post('/api/auth/logout');
  assert.deepEqual(logout.body, { ok: true });
});

test('labs endpoint and model fallback answer', async () => {
  const app = createApp({ config, pool: fakePool() });
  const labs = await supertest(app).get('/api/labs');
  assert.equal(labs.status, 200);
  const model = await supertest(app).post('/api/model/suggest').send({ text: 'Study' });
  assert.equal(model.status, 401);
});

test('Google sign-in is honest about missing configuration', async () => {
  const app = createApp({ config, pool: fakePool() });
  const response = await supertest(app).get('/api/auth/google');
  assert.equal(response.status, 503);
  assert.equal(response.body.error, 'Google sign-in is not configured');
});

test('local registration starts a signed-in session', async () => {
  const app = createApp({ config, pool: fakePool() });
  const response = await supertest(app)
    .post('/api/auth/register')
    .send({ email: 'a@example.com', password: '12345678', name: 'A' });
  assert.equal(response.status, 201);
  assert.equal(response.body.email, 'a@example.com');
  assert.ok(response.headers['set-cookie'].some((cookie) => cookie.startsWith('session=')));
});

test('signed-in model and booking routes execute', async () => {
  const app = createApp({ config, pool: fakePool() });
  const registration = await supertest(app)
    .post('/api/auth/register')
    .send({ email: 'b@example.com', password: '12345678', name: 'B' });
  const sessionCookie = registration.headers['set-cookie'].find((cookie) => cookie.startsWith('session=')).split(';')[0];

  const bookings = await supertest(app).get('/api/bookings').set('cookie', sessionCookie);
  assert.equal(bookings.status, 200);

  const created = await supertest(app)
    .post('/api/bookings')
    .set('cookie', sessionCookie)
    .send({ labId: 1, title: 'Study', startsAt: '2030-01-01T10:00:00Z', endsAt: '2030-01-01T11:00:00Z' });
  assert.equal(created.status, 201);

  const model = await supertest(app)
    .post('/api/model/suggest')
    .set('cookie', sessionCookie)
    .send({ text: 'Database lab' });
  assert.equal(model.status, 200);
  assert.equal(model.body.source, 'fallback');
});

test('configured Google route creates state and redirects', async () => {
  const googleConfig = {
    ...config,
    googleClientId: 'client',
    googleClientSecret: 'secret',
  };
  const app = createApp({ config: googleConfig, pool: fakePool() });
  const response = await supertest(app).get('/api/auth/google');
  assert.equal(response.status, 302);
  assert.match(response.headers.location, /accounts\.google\.com/);
});
