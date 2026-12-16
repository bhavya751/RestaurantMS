import mongoose from 'mongoose';
import { ROLES } from '@restaurant-ms/shared';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  mobile: { type: String },
  passwordHash: { type: String, required: true },
  emailVerified: { type: Boolean, default: false },
  mfaEnabled: { type: Boolean, default: false },
  mfaSecret: { type: String },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const membershipSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', default: null, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, default: null },
  role: { type: String, enum: Object.values(ROLES), required: true },
  customPermissions: [{ type: String }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  refreshTokenHash: { type: String, required: true },
  revokedAt: { type: Date, default: null },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const Membership = mongoose.model('Membership', membershipSchema);
export const Session = mongoose.model('Session', sessionSchema);
