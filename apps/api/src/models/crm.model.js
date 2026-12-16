import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  group: { type: String, enum: ['Regular', 'VIP', 'Corporate', 'New'], default: 'Regular' },
  ordersCount: { type: Number, default: 0 },
  totalSpentPaise: { type: Number, default: 0 },
  loyaltyPoints: { type: Number, default: 0 },
  lastVisitAt: { type: Date, default: null },
  notes: { type: String, default: '' },
}, { timestamps: true });

const offerSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  title: { type: String, required: true },
  code: { type: String, required: true, uppercase: true },
  offerType: { type: String, enum: ['Coupon', 'Festival', 'Happy Hour', 'Combo', 'Loyalty'], default: 'Coupon' },
  discountKind: { type: String, enum: ['Percentage', 'Fixed'], default: 'Percentage' },
  discountValue: { type: Number, required: true },
  minOrderPaise: { type: Number, default: 0 },
  maxDiscountPaise: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  usageCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  customerName: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  kind: { type: String, enum: ['Review', 'Complaint', 'Feedback'], default: 'Review' },
  comment: { type: String, required: true },
  reply: { type: String, default: '' },
  repliedAt: { type: Date, default: null },
  status: { type: String, enum: ['Open', 'Replied', 'Resolved'], default: 'Open' },
}, { timestamps: true });

const deliveryPartnerSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  vehicleType: { type: String, default: 'Bike' },
  partnerType: { type: String, enum: ['In-house', 'Third-party'], default: 'In-house' },
  status: { type: String, enum: ['Available', 'On Delivery', 'Offline'], default: 'Available' },
  deliveriesCompleted: { type: Number, default: 0 },
  avgDeliveryMins: { type: Number, default: 28 },
}, { timestamps: true });

export const Customer = mongoose.model('Customer', customerSchema);
export const Offer = mongoose.model('Offer', offerSchema);
export const Review = mongoose.model('Review', reviewSchema);
export const DeliveryPartner = mongoose.model('DeliveryPartner', deliveryPartnerSchema);
