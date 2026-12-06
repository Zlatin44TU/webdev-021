function nowIso() {
  return new Date().toISOString();
}

function listSessions(db) {
  return db.prepare(`
    SELECT s.*,
      s.capacity - (SELECT COUNT(*) FROM bookings b
        WHERE b.session_id = s.id AND b.status = 'confirmed') AS remaining_places
    FROM lab_sessions s
    WHERE s.cancelled = 0
    ORDER BY s.start_time
  `).all();
}

function getSession(db, sessionId) {
  return db.prepare(`
    SELECT s.*,
      s.capacity - (SELECT COUNT(*) FROM bookings b
        WHERE b.session_id = s.id AND b.status = 'confirmed') AS remaining_places
    FROM lab_sessions s
    WHERE s.id = ?
  `).get(sessionId);
}

function createSession(db, session, createdBy) {
  if (new Date(session.startTime) >= new Date(session.endTime)) {
    return { error: 'Start time must be before end time' };
  }

  const result = db.prepare(`
    INSERT INTO lab_sessions (title, equipment, start_time, end_time, capacity, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(session.title, session.equipment || '', session.startTime, session.endTime, session.capacity, createdBy);

  return { session: getSession(db, result.lastInsertRowid) };
}

function cancelSession(db, sessionId) {
  const cancel = db.transaction(() => {
    db.prepare('UPDATE lab_sessions SET cancelled = 1 WHERE id = ?').run(sessionId);
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE session_id = ? AND status = 'confirmed'").run(sessionId);
  });
  cancel();
  return getSession(db, sessionId);
}

function createBooking(db, userId, sessionId) {
  return db.transaction(() => {
    const session = getSession(db, sessionId);
    if (!session || session.cancelled) return { error: 'Lab session not found' };
    if (session.remaining_places <= 0) return { error: 'This lab session is full' };

    const overlap = db.prepare(`
      SELECT 1 FROM bookings b
      JOIN lab_sessions s ON s.id = b.session_id
      WHERE b.user_id = ? AND b.status = 'confirmed'
        AND s.cancelled = 0
        AND s.start_time < ? AND s.end_time > ?
      LIMIT 1
    `).get(userId, session.end_time, session.start_time);
    if (overlap) return { error: 'This booking overlaps another booking' };

    const existing = db.prepare(`
      SELECT id, status FROM bookings WHERE user_id = ? AND session_id = ?
    `).get(userId, sessionId);
    if (existing?.status === 'confirmed') return { error: 'You already booked this lab session' };

    let result;
    if (existing) {
      result = db.prepare("UPDATE bookings SET status = 'confirmed', created_at = ? WHERE id = ?")
        .run(nowIso(), existing.id);
    } else {
      result = db.prepare(`
        INSERT INTO bookings (user_id, session_id, status, created_at)
        VALUES (?, ?, 'confirmed', ?)
      `).run(userId, sessionId, nowIso());
    }

    return { bookingId: Number(result.lastInsertRowid || existing.id), session: getSession(db, sessionId) };
  })();
}

function cancelBooking(db, userId, sessionId) {
  const result = db.prepare(`
    UPDATE bookings SET status = 'cancelled'
    WHERE user_id = ? AND session_id = ? AND status = 'confirmed'
  `).run(userId, sessionId);

  if (result.changes === 0) return { error: 'Booking not found or already cancelled' };
  return { session: getSession(db, sessionId) };
}

function listUserBookings(db, userId) {
  return db.prepare(`
    SELECT b.*, s.title, s.start_time, s.end_time, s.equipment
    FROM bookings b JOIN lab_sessions s ON s.id = b.session_id
    WHERE b.user_id = ?
    ORDER BY s.start_time
  `).all(userId);
}

module.exports = {
  listSessions,
  getSession,
  createSession,
  cancelSession,
  createBooking,
  cancelBooking,
  listUserBookings,
};
