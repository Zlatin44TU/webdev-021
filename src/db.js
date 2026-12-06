const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');

function createDatabase(filename = ':memory:', options = {}) {
  const db = new Database(filename);
  db.pragma('foreign_keys = ON');

  if (!options.skipMigrations) {
    const migrationPath = path.join(__dirname, '..', 'migrations', '001_lab_booking.sql');
    db.exec(fs.readFileSync(migrationPath, 'utf8'));
  }

  return db;
}

module.exports = { createDatabase };
