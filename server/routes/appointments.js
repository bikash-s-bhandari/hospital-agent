// routes/appointments.js — GET /api/appointments/me → the logged-in patient's appointments
import { Router } from 'express';
import Appointment from '../models/Appointment.js';
import { appointmentInfo } from '../tools/appointments.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/me', requireAuth, async (req, res) => {
  const list = await Appointment.find({ patient: req.user._id }).populate('doctor').sort({ date: 1, time: 1 });
  res.json({ appointments: list.map(appointmentInfo) });
});

export default router;
