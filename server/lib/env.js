// =============================================================
// lib/env.js — loads the .env file into process.env
// -------------------------------------------------------------
// Import this FIRST (server.js and every script does), so that
// all other files can safely read process.env.SOMETHING.
// =============================================================
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

// Fail early with a clear message if something important is missing.
export function requireEnv(names) {
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`\n❌ Missing in server/.env: ${missing.join(', ')}`);
    console.error('   Copy server/.env.example to server/.env and fill the values.\n');
    process.exit(1);
  }
}
