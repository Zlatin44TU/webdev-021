const bcrypt = require('bcryptjs');

function findUserByEmail(db, email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function findUserById(db, id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

function createUser(db, email, password, role = 'student') {
  const passwordHash = password == null ? null : bcrypt.hashSync(password, 12);
  const result = db.prepare(`
    INSERT INTO users (email, password_hash, role, created_at)
    VALUES (?, ?, ?, ?)
  `).run(email, passwordHash, role, new Date().toISOString());
  return findUserById(db, result.lastInsertRowid);
}

function verifyPassword(db, email, password) {
  const user = findUserByEmail(db, email);
  if (!user?.password_hash || !bcrypt.compareSync(password, user.password_hash)) return null;
  return user;
}

function linkVerifiedProvider(db, provider, providerAccountId, email) {
  const existing = findUserByEmail(db, email);
  if (!existing) return null;

  db.prepare(`
    INSERT INTO provider_accounts (provider, provider_account_id, user_id, verified_email)
    VALUES (?, ?, ?, ?)
  `).run(provider, providerAccountId, existing.id, email);

  return existing;
}

function createProviderAccount(db, provider, providerAccountId, email) {
  const existingProvider = db.prepare(`
    SELECT u.* FROM provider_accounts p JOIN users u ON u.id = p.user_id
    WHERE p.provider = ? AND p.provider_account_id = ?
  `).get(provider, providerAccountId);
  if (existingProvider) return existingProvider;

  let user = findUserByEmail(db, email);
  if (!user) user = createUser(db, email, null, 'student');

  db.prepare(`
    INSERT OR IGNORE INTO provider_accounts (provider, provider_account_id, user_id, verified_email)
    VALUES (?, ?, ?, ?)
  `).run(provider, providerAccountId, user.id, email);

  return findUserById(db, user.id);
}

module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
  verifyPassword,
  linkVerifiedProvider,
  createProviderAccount,
};
