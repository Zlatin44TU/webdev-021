import test from 'node:test';
import assert from 'node:assert/strict';
import { createRepository } from '../src/data/repository.js';

test('repository maps database methods', async () => {
  const pool = {
    query: async (sql, params) => {
      if (sql.includes('COUNT(*)')) return { rows: [{ count: 1 }] };
      if (sql.includes('INSERT INTO users')) return { rows: [{ id: 1, email: params[0] }] };
      if (sql.includes('INSERT INTO bookings')) return { rows: [{ id: 2, title: params[2] }] };
      if (sql.includes('FROM users')) return { rows: [{ id: 1, email: params?.[0] || 'a@example.com' }] };
      if (sql.includes('FROM labs')) return { rows: [{ id: 1, name: 'Lab 1' }] };
      if (sql.includes('FROM bookings')) return { rows: [{ id: 2, user_id: 1 }] };
      if (sql.includes('SELECT 1')) return { rows: [{ '?column?': 1 }] };
      return { rows: [] };
    },
  };
  const repository = createRepository(pool);
  await repository.health();
  assert.equal((await repository.findUserByEmail('a@example.com')).id, 1);
  assert.equal((await repository.findUserByGoogleId('google')).id, 1);
  assert.equal((await repository.createUser({ email: 'a@example.com', passwordHash: 'hash', name: 'A', googleId: null })).id, 1);
  assert.equal((await repository.listBookings(1)).length, 1);
  assert.equal((await repository.listLabs()).length, 1);
  assert.equal(await repository.countOverlappingBookings({ labId: 1, startsAt: new Date(), endsAt: new Date() }), 1);
  assert.equal((await repository.createBooking({ userId: 1, labId: 1, title: 'Study', startsAt: new Date(), endsAt: new Date() })).id, 2);
  assert.equal((await repository.findBooking(2)).id, 2);
  await repository.deleteBooking(2);
});
