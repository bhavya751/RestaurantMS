import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, default: '' },
  restaurantType: { type: String, default: 'Casual Dining' },
  cuisines: [{ type: String }],
  logo: { type: String, default: '' },
  images: [{ type: String }],
  contact: {
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    website: { type: String, default: '' },
  },
  address: {
    line1: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
  },
  hours: {
    openTime: { type: String, default: '11:00' },
    closeTime: { type: String, default: '23:00' },
    weeklyHolidays: [{ type: String }],
  },
  taxConfig: {
    gstNumber: { type: String, default: '' },
    fssaiNumber: { type: String, default: '' },
    defaultGstBps: { type: Number, default: 500 },
    serviceChargeBps: { type: Number, default: 0 },
    invoicePrefix: { type: String, default: 'INV' },
    invoiceFooter: { type: String, default: 'Thank you for dining with us!' },
  },
  currency: { type: String, default: 'INR' },
  paymentConfig: {
    acceptCash: { type: Boolean, default: true },
    acceptUpi: { type: Boolean, default: true },
    acceptCard: { type: Boolean, default: true },
    acceptOnline: { type: Boolean, default: true },
    upiId: { type: String, default: '' },
    razorpayKeyId: { type: String, default: '' },
  },
  notificationPrefs: {
    newOrderSound: { type: Boolean, default: true },
    lowStockAlert: { type: Boolean, default: true },
    bookingAlert: { type: Boolean, default: true },
    emailReports: { type: Boolean, default: false },
  },
  securityPrefs: {
    requirePinForRefund: { type: Boolean, default: true },
    sessionTimeoutMins: { type: Number, default: 720 },
    twoFactorEnabled: { type: Boolean, default: false },
  },
  integrations: {
    whatsappEnabled: { type: Boolean, default: false },
    whatsappNumber: { type: String, default: '' },
    zomatoSync: { type: Boolean, default: false },
    swiggySync: { type: Boolean, default: false },
    thermalPrinterIp: { type: String, default: '' },
  },
  status: { type: String, default: 'Published' },
  isArchived: { type: Boolean, default: false },
  currentPlanName: { type: String, default: 'Smooth' },
  subscriptionStatus: { type: String, enum: ['Trial', 'Active', 'Expiring Soon', 'Expired', 'Cancelled', 'None'], default: 'Active' },
  subscriptionExpiresAt: { type: Date, default: null },
  maxBranches: { type: Number, default: 5 },
  reviewNotes: { type: String, default: '' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export const Restaurant = mongoose.model('Restaurant', restaurantSchema);
