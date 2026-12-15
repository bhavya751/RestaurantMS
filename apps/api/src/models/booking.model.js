import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  guestName: { type: String, required: true },
  guestPhone: { type: String, required: true },
  partySize: { type: Number, required: true, min: 1 },
  slotStart: { type: Date, required: true, index: true },
  slotEnd: { type: Date, required: true },
  tableIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Table' }],
  type: { type: String, enum: ['online', 'walkin'], default: 'online' },
  status: {
    type: String,
    enum: ['Pending', 'Held', 'Confirmed', 'Checked In', 'Seated', 'Completed', 'Cancelled', 'No Show'],
    default: 'Pending',
    index: true,
  },
  holdExpiresAt: { type: Date, default: null, index: { expireAfterSeconds: 0 } },
  specialRequest: { type: String },
}, { timestamps: true });

const bookingRuleSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, unique: true },
  slotIntervalMinutes: { type: Number, default: 30 },
  diningDurationMinutes: { type: Number, default: 90 },
  turnoverBufferMinutes: { type: Number, default: 15 },
  minPartySize: { type: Number, default: 1 },
  maxPartySize: { type: Number, default: 12 },
  leadTimeMinutes: { type: Number, default: 30 },
  maxAdvanceDays: { type: Number, default: 30 },
  cancellationDeadlineMinutes: { type: Number, default: 60 },
  autoConfirm: { type: Boolean, default: true },
  depositPaise: { type: Number, default: 0 },
}, { timestamps: true });

const waitlistSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  guestName: { type: String, required: true },
  guestPhone: { type: String, required: true },
  partySize: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ['Waiting', 'Notified', 'Seated', 'Cancelled'], default: 'Waiting' },
}, { timestamps: true });

const bookingSlotSchema = new mongoose.Schema({
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
  slotStart: { type: Date, required: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  holdExpiresAt: { type: Date, default: null, index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

bookingSlotSchema.index({ tableId: 1, slotStart: 1 }, { unique: true });

export const Booking = mongoose.model('Booking', bookingSchema);
export const BookingRule = mongoose.model('BookingRule', bookingRuleSchema);
export const WaitlistEntry = mongoose.model('WaitlistEntry', waitlistSchema);
export const BookingSlot = mongoose.model('BookingSlot', bookingSlotSchema);
