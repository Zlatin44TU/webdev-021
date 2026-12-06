<<<<<<< HEAD
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';

const config = loadConfig();
const { createPool } = await import('./data/db.js');
const { createApp } = await import('./app.js');

const pool = createPool(config.databaseUrl);
for (const file of fs.readdirSync(path.join(process.cwd(), 'src', 'migrations')).filter((name) => name.endsWith('.sql')).sort()) {
  await pool.query(fs.readFileSync(path.join(process.cwd(), 'src', 'migrations', file), 'utf8'));
  console.log(`applied ${file}`);
}

const app = createApp({ config, pool });

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`listening on port ${config.port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
=======
require('dotenv').config();
const { createDatabase } = require('./db');
const { createApp } = require('./app');
const { callGemini } = require('./model/geminiClient');

const port = Number(process.env.PORT || 3000);
const db = createDatabase(process.env.DATABASE_PATH || 'lab-booking.sqlite');
const app = createApp(db, callGemini);

app.listen(port, () => {
  console.log(`Lab Booking listening on http://localhost:${port}`);
});
>>>>>>> 5bc37d558e7e7335198d5236853142046212e4ab
