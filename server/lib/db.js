// =============================================================
// lib/db.js — connect to MongoDB Atlas with Mongoose
// -------------------------------------------------------------
// Used by: server.js and all scripts in /scripts
// =============================================================
import mongoose from 'mongoose';

export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`✅ MongoDB connected (database: ${mongoose.connection.name})`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
