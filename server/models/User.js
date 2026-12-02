// User — a patient or an admin who can log in.
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // never store plain passwords!
    role: { type: String, enum: ['patient', 'admin'], default: 'patient' },
    phone: String,
  },
  { timestamps: true }
);

// When sending a user to the frontend, hide the password hash.
userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, role: this.role, phone: this.phone };
};

export default mongoose.model('User', userSchema);
