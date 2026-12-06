const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const authService = require('../src/services/authService');
const labService = require('../src/services/labService');
const { fallback } = require('../src/model/geminiClient');

function fixture() {
  const db = createDatabase(':memory:');
  const student = authService.signUp(db, 'student@example.com', 'password', 'student');
  const studentTwo = authService.signUp(db, 'student2@example.com', 'password', 'student');
  const staff = authService.signUp(db, 'staff@example.com', 'password', 'staff');
  const fakeModelClient = async () => ({ suggestions: [{ sessionId: 1, reason: 'Equipment match', suggestion: true }] });
  return { db, student, studentTwo, staff, app: createApp(db, fakeModelClient) };
}

async function signIn(agent, email) {
  await agent.post('/api/auth/signin').send({ email, password: 'password' });
}

function createSession(db, staff, overrides = {}) {
  return labService.createLabSession(db, staff, {
    title: overrides.title || 'Physics Lab',
    equipment: overrides.equipment || 'Oscilloscope',
    startTime: overrides.startTime || '2027-01-10T10:00:00.000Z',
    endTime: overrides.endTime || '2027-01-10T11:00:00.000Z',
    capacity: overrides.capacity || 2,
  });
}

test('AC-1 a student booking a full session sees the full message and no row is added', () => {
  const { db, student, studentTwo, staff } = fixture();
  const { session } = createSession(db, staff, { capacity: 1 });
  labService.createLabBooking(db, student, session.id);

  assert.throws(
    () => labService.createLabBooking(db, studentTwo, session.id),
    (error) => error.message === 'This lab session is full',
  );
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE session_id = ? AND status = 'confirmed'").get(session.id).count, 1);
});

test('AC-2 a student booking an available session gets confirmation and one database row', () => {
  const { db, student, staff } = fixture();
  const { session } = createSession(db, staff);
  const result = labService.createLabBooking(db, student, session.id);

  assert.equal(result.bookingId > 0, true);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE user_id = ? AND session_id = ?").get(student.id, session.id).count, 1);
});

test('AC-3 an overlapping student booking is refused with no row', () => {
  const { db, student, staff } = fixture();
  const first = createSession(db, staff, { startTime: '2027-01-10T10:00:00.000Z', endTime: '2027-01-10T11:00:00.000Z' }).session;
  const second = createSession(db, staff, { startTime: '2027-01-10T10:30:00.000Z', endTime: '2027-01-10T11:30:00.000Z' }).session;
  labService.createLabBooking(db, student, first.id);

  assert.throws(() => labService.createLabBooking(db, student, second.id), /overlaps another booking/);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE user_id = ? AND session_id = ?").get(student.id, second.id).count, 0);
});

test('AC-4 cancelling an upcoming booking marks it cancelled and restores capacity', () => {
  const { db, student, staff } = fixture();
  const { session } = createSession(db, staff, { capacity: 1 });
  labService.createLabBooking(db, student, session.id);
  labService.cancelLabBooking(db, student, session.id);

  assert.equal(db.prepare("SELECT status FROM bookings WHERE user_id = ? AND session_id = ?").get(student.id, session.id).status, 'cancelled');
  assert.equal(labService.getLabSession(db, student, session.id).remaining_places, 1);
});

test('AC-5 staff creating a session with reversed times sees the validation error and no row', () => {
  const { db, staff } = fixture();
  assert.throws(
    () => labService.createLabSession(db, staff, { title: 'Bad', startTime: '2027-01-10T12:00:00.000Z', endTime: '2027-01-10T11:00:00.000Z', capacity: 2 }),
    (error) => error.message === 'Start time must be before end time',
  );
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM lab_sessions').get().count, 0);
});

test('AC-6 staff cancellation marks every future booking cancelled', () => {
  const { db, student, studentTwo, staff } = fixture();
  const { session } = createSession(db, staff);
  labService.createLabBooking(db, student, session.id);
  labService.createLabBooking(db, studentTwo, session.id);

  labService.cancelLabSession(db, staff, session.id);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE session_id = ? AND status = 'cancelled'").get(session.id).count, 2);
});

test('AC-7 signed-out users are redirected before protected data is shown', async () => {
  const { app } = fixture();
  const response = await request(app).get('/api/bookings/me');
  assert.equal(response.status, 302);
  assert.equal(response.headers.location, '/signin');
  assert.equal(response.body.bookings, undefined);
});

test('AC-8 password sign-in and linked Google sign-in resolve to the same account id', () => {
  const { db } = fixture();
  const passwordUser = authService.signIn(db, 'student@example.com', 'password');
  const googleUser = authService.signInWithProvider(db, {
    provider: 'google',
    providerAccountId: 'google-123',
    email: 'student@example.com',
    providerVerified: true,
    ownerVerified: true,
  });
  assert.equal(passwordUser.id, googleUser.id);
});

test('AC-9 model timeout or provider failure uses the fallback while browsing remains usable', async () => {
  const fallbackResult = fallback();
  assert.equal(fallbackResult.fallback, 'Suggestions unavailable right now. You can still browse and book sessions');

  const { app } = fixture();
  const agent = request.agent(app);
  await signIn(agent, 'student@example.com');
  const sessions = await agent.get('/api/sessions');
  assert.equal(sessions.status, 200);
});

test('AC-10 model suggestions are labelled and require a separate booking confirmation', async () => {
  const { app, db, student } = fixture();
  const agent = request.agent(app);
  await signIn(agent, 'student@example.com');
  const response = await agent.post('/api/suggestions').send({ requirement: 'Physics equipment' });

  assert.equal(response.body.suggestions[0].suggestion, true);
  assert.equal(labService.getStudentBookings(db, student).length, 0);
});
