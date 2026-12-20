import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, default: '' },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['customer', 'driver', 'admin'], default: 'customer' },
  active: { type: Boolean, default: true },
  isAvailable: { type: Boolean, default: true },
  vehicle: {
    make: String, model: String, plateNumber: String, color: String,
    vehicleType: { type: String, enum: ['sedan', 'hatchback', 'suv'], default: 'sedan' }
  }
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.comparePassword = function(candidate) {
  return bcrypt.compare(candidate, this.password);
};
export default mongoose.model('User', userSchema);
