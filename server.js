import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
// Mimics the Cloudflare D1 API so the existing route handler works unchanged.
import { D1Database } from './lib/d1-sqlite.js';

// Load .env file if present (no external dependency needed)
try {
  const envFile = fs.readFileSync(join(dirname(fileURLToPath(import.meta.url)), '.env'), 'utf8');
  for (const line of envFile.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [key, ...rest] = trimmed.split('=');
    if (key && rest.length) process.env[key.trim()] ??= rest.join('=').trim();
  }
} catch { /* geen .env bestand, dat is prima */ }

const __dirname = dirname(fileURLToPath(import.meta.url));

// ===== Database setup =====

const dbPath = process.env.DB_PATH || join(__dirname, 'vastelasten.db');
const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

const schema = fs.readFileSync(join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

// ===== Load route handler =====

const { onRequest } = await import('./functions/api/[[route]].js');

// ===== Express app =====

const app = express();
const PORT = process.env.PORT || 3000;

const env = {
  DB: new D1Database(db),
  AUTH_SECRET: process.env.AUTH_SECRET || '',
  AUTH_PASSWORD: process.env.AUTH_PASSWORD || '',
};

// Serve frontend
app.use(express.static(join(__dirname, 'public')));

// Adapter: Express request → Fetch API Request → onRequest → Express response
app.all('/api/*', async (req, res) => {
  try {
    const chunks = [];
    await new Promise((resolve, reject) => {
      req.on('data', chunk => chunks.push(chunk));
      req.on('end', resolve);
      req.on('error', reject);
    });
    const rawBody = Buffer.concat(chunks);

    const url = `http://localhost:${PORT}${req.url}`;
    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (val != null) headers.set(key, Array.isArray(val) ? val.join(', ') : val);
    }

    const hasBody = rawBody.length > 0 && req.method !== 'GET' && req.method !== 'HEAD';
    const fetchRequest = new Request(url, {
      method: req.method,
      headers,
      body: hasBody ? rawBody : undefined,
      duplex: 'half',
    });

    // selfHosted: on this server a sign-in is the owner's choice; on Cloudflare the API refuses to run without one.
    const response = await onRequest({ request: fetchRequest, env, selfHosted: true });

    res.status(response.status);
    response.headers.forEach((val, key) => res.setHeader(key, val));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`Fixed Expenses running at http://localhost:${PORT}`);
  if (!process.env.AUTH_PASSWORD) {
    console.log('Tip: stel AUTH_PASSWORD en AUTH_SECRET in via een .env bestand om authenticatie in te schakelen.');
  }
});
