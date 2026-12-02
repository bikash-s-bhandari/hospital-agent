// =============================================================
// routes/admin.js — admin-only APIs (documents, appointments, stats)
//   POST   /api/admin/documents        upload PDF/TXT/MD → ingest into RAG
//   GET    /api/admin/documents        list
//   DELETE /api/admin/documents/:id    delete document + its chunks
//   GET    /api/admin/appointments     ?date=YYYY-MM-DD&status=booked
//   GET    /api/admin/stats            numbers for dashboard cards
// =============================================================
import { Router } from 'express';
import path from 'node:path';
import multer from 'multer';
import mongoose from 'mongoose';
import Document from '../models/Document.js';
import Chunk from '../models/Chunk.js';
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import { ingestDocument, deleteDocument } from '../lib/ingest.js';
import { ALLOWED_EXTENSIONS } from '../lib/extract.js';
import { todayInNepal, dayOfWeek } from '../lib/dates.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { httpError } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth, requireAdmin); // every route below = admins only

// Keep uploaded files in memory (we only need the text, not the file on disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const ok = ALLOWED_EXTENSIONS.includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : httpError(400, 'Only PDF, TXT or MD files are allowed.'), ok);
  },
});

router.post('/documents', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose a file (field name: "file").' });

  // Browsers send file names as latin1; convert so Nepali file names look right
  const filename = Buffer.from(req.file.originalname, 'latin1').toString('utf8');

  const document = await ingestDocument({
    buffer: req.file.buffer,
    filename,
    title: req.body.title,
    uploadedBy: req.user._id,
  });
  res.status(201).json({
    document,
    message: `"${filename}" added with ${document.chunkCount} chunks. It may take a few seconds before search finds it.`,
  });
});

router.get('/documents', async (req, res) => {
  const documents = await Document.find().populate('uploadedBy', 'name').sort({ createdAt: -1 });
  res.json({ documents });
});

router.delete('/documents/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Document not found.' });
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found.' });
  await deleteDocument(doc._id);
  res.json({ ok: true, message: `Deleted "${doc.filename}" and its chunks.` });
});

router.get('/appointments', async (req, res) => {
  const filter = {};
  if (req.query.date) filter.date = String(req.query.date);
  if (req.query.status) filter.status = String(req.query.status);

  const list = await Appointment.find(filter)
    .populate('patient', 'name email')
    .populate('doctor', 'name department roomNo')
    .sort({ date: 1, time: 1 });

  res.json({
    appointments: list.map((a) => ({
      id: a._id,
      patientName: a.patient?.name,
      patientEmail: a.patient?.email,
      doctorName: a.doctor?.name,
      department: a.doctor?.department,
      date: a.date,
      day: dayOfWeek(a.date),
      time: a.time,
      reason: a.reason,
      status: a.status,
      createdBy: a.createdBy,
    })),
  });
});

router.get('/stats', async (req, res) => {
  const [doctors, patients, todayAppointments, upcoming, aiBooked, documents, chunks] = await Promise.all([
    Doctor.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'patient' }),
    Appointment.countDocuments({ date: todayInNepal(), status: 'booked' }),
    Appointment.countDocuments({ date: { $gte: todayInNepal() }, status: 'booked' }),
    Appointment.countDocuments({ createdBy: 'ai' }),
    Document.countDocuments(),
    Chunk.countDocuments(),
  ]);
  res.json({ doctors, patients, todayAppointments, upcoming, aiBooked, documents, chunks });
});

export default router;
