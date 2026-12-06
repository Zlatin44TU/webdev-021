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
