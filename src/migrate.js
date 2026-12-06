import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';
import { createPool } from './data/db.js';

const config = loadConfig();
const pool = createPool(config.databaseUrl);
const migrationDir = path.join(process.cwd(), 'src', 'migrations');

try {
  for (const file of fs.readdirSync(migrationDir).filter((name) => name.endsWith('.sql')).sort()) {
    await pool.query(fs.readFileSync(path.join(migrationDir, file), 'utf8'));
    console.log(`applied ${file}`);
  }
} finally {
  await pool.end();
}
