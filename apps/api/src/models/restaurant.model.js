import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  cuisines: [{ type: String }],
  status: { type: String, default: 'Published' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export const Restaurant = mongoose.model('Restaurant', restaurantSchema);
