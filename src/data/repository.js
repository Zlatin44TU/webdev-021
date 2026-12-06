export function createRepository(pool) {
  return {
    health: () => pool.query('SELECT 1'),
    findUserByEmail: async (email) => {
      const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
      return result.rows[0] || null;
    },
    findUserByGoogleId: async (googleId) => {
      const result = await pool.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
      return result.rows[0] || null;
    },
    createUser: async ({ email, passwordHash, name, googleId }) => {
      const result = await pool.query(
        `INSERT INTO users (email, password_hash, name, google_id)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [email, passwordHash, name, googleId]
      );
      return result.rows[0];
    },
    listBookings: async (userId) => {
      const result = await pool.query(
        `SELECT b.*, l.name AS lab_name
         FROM bookings b
         JOIN labs l ON l.id = b.lab_id
         WHERE b.user_id = $1
         ORDER BY b.starts_at`,
        [userId]
      );
      return result.rows;
    },
    listLabs: async () => {
      const result = await pool.query('SELECT * FROM labs ORDER BY name');
      return result.rows;
    },
    countOverlappingBookings: async ({ labId, startsAt, endsAt }) => {
      const result = await pool.query(
        `SELECT COUNT(*)::int AS count
         FROM bookings
         WHERE lab_id = $1
           AND starts_at < $3
           AND ends_at > $2`,
        [labId, startsAt, endsAt]
      );
      return result.rows[0].count;
    },
    createBooking: async ({ userId, labId, title, startsAt, endsAt }) => {
      const result = await pool.query(
        `INSERT INTO bookings (user_id, lab_id, title, starts_at, ends_at)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [userId, labId, title, startsAt, endsAt]
      );
      return result.rows[0];
    },
    findBooking: async (id) => {
      const result = await pool.query('SELECT * FROM bookings WHERE id = $1', [id]);
      return result.rows[0] || null;
    },
    deleteBooking: async (id) => {
      await pool.query('DELETE FROM bookings WHERE id = $1', [id]);
    },
  };
}
