// Department — e.g. Cardiology, ENT. Used for listing and seeding.
import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: String,
  floor: String,
});

export default mongoose.model('Department', departmentSchema);
