// =============================================================
// data/seedData.js — the fictional hospital data used by `npm run seed`
// -------------------------------------------------------------
// ⚠️ If you change a doctor's schedule here, ALSO change the table in
// data/hospital-docs/hospital-services-and-opd.md and re-run
// `npm run seed` + `npm run ingest`, so RAG mode and Assistant mode agree.
// =============================================================

export const USERS = [
  { name: 'Sita Joshi', email: 'patient@demo.com', password: 'demo123', role: 'patient', phone: '9800000001' },
  { name: 'Hospital Admin', email: 'admin@demo.com', password: 'admin123', role: 'admin', phone: '9800000000' },
  // Extra patients, only used so that some slots are already booked
  { name: 'Ram Bahadur Chand', email: 'ram@demo.com', password: 'demo123', role: 'patient' },
  { name: 'Maya Kunwar', email: 'maya@demo.com', password: 'demo123', role: 'patient' },
];

export const DEPARTMENTS = [
  { name: 'General Medicine', floor: 'Ground floor', description: 'Fever, cough, diabetes, blood pressure and general check-ups.' },
  { name: 'Pediatrics', floor: 'Ground floor', description: 'Health care for children up to 15 years.' },
  { name: 'ENT', floor: 'Ground floor', description: 'Ear, nose and throat problems.' },
  { name: 'Dermatology', floor: 'Ground floor', description: 'Skin, hair and nail problems.' },
  { name: 'Cardiology', floor: 'First floor', description: 'Heart and blood vessel problems, ECG and Echo.' },
  { name: 'Gynecology', floor: 'First floor', description: "Women's health and pregnancy care." },
  { name: 'Orthopedics', floor: 'Second floor', description: 'Bones, joints, back pain and fractures.' },
];

// days: Sun–Fri only (Saturday is a holiday). Slots are 15 minutes.
export const DOCTORS = [
  { name: 'Dr. Ramesh Bhatt', department: 'Cardiology', specialty: 'Interventional Cardiology', qualification: 'MBBS, MD, DM (Cardiology)', days: ['Sun', 'Tue', 'Thu'], startTime: '10:00', endTime: '14:00', fee: 1200, roomNo: '201' },
  { name: 'Dr. Sunita Rawal', department: 'Cardiology', specialty: 'Clinical Cardiology', qualification: 'MBBS, MD, DM (Cardiology)', days: ['Mon', 'Wed', 'Fri'], startTime: '09:00', endTime: '13:00', fee: 1200, roomNo: '202' },
  { name: 'Dr. Prakash Awasthi', department: 'General Medicine', specialty: 'Internal Medicine', qualification: 'MBBS, MD (Internal Medicine)', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'], startTime: '09:00', endTime: '17:00', fee: 500, roomNo: '101' },
  { name: 'Dr. Kamala Saud', department: 'Pediatrics', specialty: 'Child Health', qualification: 'MBBS, MD (Pediatrics)', days: ['Sun', 'Mon', 'Wed', 'Thu'], startTime: '09:00', endTime: '13:00', fee: 700, roomNo: '105' },
  { name: 'Dr. Bishnu Pant', department: 'Orthopedics', specialty: 'Bone and Joint', qualification: 'MBBS, MS (Orthopedics)', days: ['Mon', 'Tue', 'Thu'], startTime: '11:00', endTime: '15:00', fee: 1000, roomNo: '301' },
  { name: 'Dr. Laxmi Bohara', department: 'Gynecology', specialty: 'Obstetrics and Gynecology', qualification: 'MBBS, MD (OBGYN)', days: ['Sun', 'Tue', 'Wed', 'Fri'], startTime: '10:00', endTime: '14:00', fee: 900, roomNo: '205' },
  { name: 'Dr. Hari Thapa', department: 'ENT', specialty: 'Ear, Nose and Throat', qualification: 'MBBS, MS (ENT)', days: ['Sun', 'Wed', 'Fri'], startTime: '09:00', endTime: '12:00', fee: 800, roomNo: '110' },
  { name: 'Dr. Gita Bista', department: 'Dermatology', specialty: 'Skin and Hair', qualification: 'MBBS, MD (Dermatology)', days: ['Mon', 'Thu', 'Fri'], startTime: '13:00', endTime: '17:00', fee: 800, roomNo: '112' },
];
