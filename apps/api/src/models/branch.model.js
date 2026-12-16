import mongoose from 'mongoose';

const branchSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  name: { type: String, required: true },
  slug: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true, index: true },
  area: { type: String, default: '' },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  hours: { type: String, default: '11:00 AM - 11:00 PM' },
  managerName: { type: String, default: '' },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isActive: { type: Boolean, default: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
  },
  isArchived: { type: Boolean, default: false },
}, { timestamps: true });

branchSchema.index({ location: '2dsphere' });
export const Branch = mongoose.model('Branch', branchSchema);
