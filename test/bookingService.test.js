import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookingService } from '../src/services/bookingService.js';

function repository(overrides = {}) {
  return {
    listLabs: async () => [{ id: 1, name: 'Lab 1' }],
    listBookings: async () => [],
    countOverlappingBookings: async () => 0,
    createBooking: async (booking) => ({ id: 1, ...booking }),
    findBooking: async () => ({ id: 1, user_id: 7 }),
    deleteBooking: async () => {},
    ...overrides,
  };
}

test('AC-1 rejects a booking with a missing title', async () => {
  const service = createBookingService(repository());
  await assert.rejects(
    () => service.createBooking({ userId: 7, labId: 1, title: '', startsAt: '2030-01-01T10:00', endsAt: '2030-01-01T11:00' }),
    (error) => error.status === 400
  );
});

test('AC-1 rejects a booking without a lab', async () => {
  const service = createBookingService(repository());
  await assert.rejects(
    () => service.createBooking({ userId: 7, labId: null, title: 'Study', startsAt: '2030-01-01T10:00', endsAt: '2030-01-01T11:00' }),
    (error) => error.status === 400
  );
});

test('AC-1 rejects invalid and reversed times', async () => {
  const service = createBookingService(repository());
  await assert.rejects(
    () => service.createBooking({ userId: 7, labId: 1, title: 'Study', startsAt: 'bad', endsAt: '2030-01-01T11:00' }),
    (error) => error.status === 400
  );
  await assert.rejects(
    () => service.createBooking({ userId: 7, labId: 1, title: 'Study', startsAt: '2030-01-01T12:00', endsAt: '2030-01-01T11:00' }),
    (error) => error.status === 400
  );
});

test('AC-1 refuses an overlapping booking', async () => {
  const service = createBookingService(repository({ countOverlappingBookings: async () => 1 }));
  await assert.rejects(
    () => service.createBooking({ userId: 7, labId: 1, title: 'Study', startsAt: '2030-01-01T10:00', endsAt: '2030-01-01T11:00' }),
    (error) => error.status === 409
  );
});

test('AC-1 creates a valid booking', async () => {
  const service = createBookingService(repository());
  const booking = await service.createBooking({ userId: 7, labId: 1, title: '  Study  ', startsAt: '2030-01-01T10:00', endsAt: '2030-01-01T11:00' });
  assert.equal(booking.title, 'Study');
});

test('AC-2 prevents deletion of another users booking', async () => {
  const service = createBookingService(repository({ findBooking: async () => ({ id: 1, user_id: 99 }) }));
  await assert.rejects(
    () => service.deleteBooking({ userId: 7, bookingId: 1 }),
    (error) => error.status === 403
  );
});

test('AC-2 handles a missing booking', async () => {
  const service = createBookingService(repository({ findBooking: async () => null }));
  await assert.rejects(
    () => service.deleteBooking({ userId: 7, bookingId: 1 }),
    (error) => error.status === 404
  );
});

test('AC-2 owner can delete a booking', async () => {
  const service = createBookingService(repository());
  await service.deleteBooking({ userId: 7, bookingId: 1 });
});

test('AC-3 can list labs and bookings', async () => {
  const service = createBookingService(repository());
  assert.equal((await service.listLabs()).length, 1);
  assert.deepEqual(await service.listBookings(7), []);
});
