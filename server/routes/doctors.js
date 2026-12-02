// routes/doctors.js — GET /api/doctors → public doctor list (no AI involved)
import { Router } from 'express';
import Doctor from '../models/Doctor.js';
import { doctorInfo } from '../tools/doctors.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const doctors = await Doctor.find({ isActive: true }).sort({ department: 1, name: 1 });
  res.json({ doctors: doctors.map(doctorInfo) });
});

export default router;
