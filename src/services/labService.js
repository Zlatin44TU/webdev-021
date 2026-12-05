const data = require('../data/labData');

function requireUser(user) {
  if (!user) {
    const error = new Error('Sign in required');
    error.status = 401;
    throw error;
  }
}

function requireRole(user, role) {
  requireUser(user);
  if (user.role !== role) {
    const error = new Error('Forbidden');
    error.status = 403;
    throw error;
  }
}

function listLabSessions(db, user) {
  requireUser(user);
  return data.listSessions(db);
}

function getLabSession(db, user, sessionId) {
  requireUser(user);
  const session = data.getSession(db, sessionId);
  if (!session) {
    const error = new Error('Lab session not found');
    error.status = 404;
    throw error;
  }
  return session;
}

function createLabBooking(db, user, sessionId) {
  requireRole(user, 'student');
  const result = data.createBooking(db, user.id, sessionId);
  if (result.error) {
    const error = new Error(result.error);
    error.status = result.error === 'This lab session is full' ? 409 : 409;
    throw error;
  }
  return result;
}

function cancelLabBooking(db, user, sessionId) {
  requireUser(user);
  if (user.role !== 'student' && user.role !== 'staff') {
    const error = new Error('Forbidden');
    error.status = 403;
    throw error;
  }
  const result = data.cancelBooking(db, user.id, sessionId);
  if (result.error) {
    const error = new Error(result.error);
    error.status = 404;
    throw error;
  }
  return result;
}

function createLabSession(db, user, session) {
  requireRole(user, 'staff');
  const result = data.createSession(db, session, user.id);
  if (result.error) {
    const error = new Error(result.error);
    error.status = 400;
    throw error;
  }
  return result;
}

function cancelLabSession(db, user, sessionId) {
  requireRole(user, 'staff');
  return data.cancelSession(db, sessionId);
}

function getStudentBookings(db, user) {
  requireRole(user, 'student');
  return data.listUserBookings(db, user.id);
}

module.exports = {
  listLabSessions,
  getLabSession,
  createLabBooking,
  cancelLabBooking,
  createLabSession,
  cancelLabSession,
  getStudentBookings,
};
