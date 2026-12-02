// =============================================================
// scripts/seed.js — fill the database with demo data
// Run: npm run seed
// -------------------------------------------------------------
// ⚠️ Deletes and recreates users, departments, doctors, appointments.
// (Documents/chunks are NOT touched — use `npm run ingest` for those.)
// =============================================================
import { requireEnv } from '../lib/env.js';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../lib/db.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import PendingAction from '../models/PendingAction.js';
import { USERS, DEPARTMENTS, DOCTORS } from '../data/seedData.js';

requireEnv(['MONGODB_URI']);
await connectDB();

// Step 1: clear old demo data
await Promise.all([
  User.deleteMany({}),
  Department.deleteMany({}),
  Doctor.deleteMany({}),
  Appointment.deleteMany({}),
  PendingAction.deleteMany({}),
]);

// Step 2: make sure indexes exist (unique email, no double booking, TTL)
await Promise.all([User.syncIndexes(), Appointment.syncIndexes(), PendingAction.syncIndexes()]);

// Step 3: users (passwords are hashed with bcrypt)
const users = await User.insertMany(
  await Promise.all(
    USERS.map(async ({ password, ...u }) => ({ ...u, passwordHash: await bcrypt.hash(password, 10) }))
  )
);
console.log(`👤 ${users.length} users`);

// Step 4: departments + doctors
await Department.insertMany(DEPARTMENTS);
const doctors = await Doctor.insertMany(DOCTORS);
console.log(`🏥 ${DEPARTMENTS.length} departments, ${doctors.length} doctors`);

// (No demo appointments on purpose — the app starts with an empty appointments collection.)

console.log('\n✅ Seed done. Demo logins:');
console.log('   patient@demo.com / demo123');
console.log('   admin@demo.com   / admin123\n');
await disconnectDB();
