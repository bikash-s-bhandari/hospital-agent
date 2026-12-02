// =============================================================
// server.js — START HERE (backend entry point)
// -------------------------------------------------------------
// 1. load .env   2. create Express app   3. mount routes
// 4. error handler   5. connect MongoDB   6. listen
// See CODE_GUIDE.md (project root) for the full map of the code.
// =============================================================
import { requireEnv } from './lib/env.js';
import express from 'express';
import cors from 'cors';
import { connectDB } from './lib/db.js';
import { AI_PROVIDER, CHAT_MODEL, EMBED_MODEL } from './lib/ai.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import ragRoutes from './routes/rag.js';
import assistantRoutes from './routes/assistant.js';
import appointmentRoutes from './routes/appointments.js';
import doctorRoutes from './routes/doctors.js';
import adminRoutes from './routes/admin.js';

requireEnv(['MONGODB_URI', 'JWT_SECRET']); // the AI key is checked in lib/ai.js (depends on AI_PROVIDER)

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

// Quick check: open http://localhost:5001/api/health in the browser
app.get('/api/health', (req, res) => res.json({ ok: true, provider: AI_PROVIDER, model: CHAT_MODEL, embedModel: EMBED_MODEL }));

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes); //            Mode 1 — Chat
app.use('/api/rag', ragRoutes); //              Mode 2 — Ask Hospital (RAG)
app.use('/api/assistant', assistantRoutes); //  Mode 3 — Assistant (agents)
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', notFound);
app.use(errorHandler); // must be LAST

const PORT = process.env.PORT || 5000;
await connectDB();
app.listen(PORT, () => {
  console.log(`🏥 Sudur Care API running on http://localhost:${PORT}`);
  console.log(`   AI provider: ${AI_PROVIDER} | Chat model: ${CHAT_MODEL} | Embedding model: ${EMBED_MODEL}`);
});
