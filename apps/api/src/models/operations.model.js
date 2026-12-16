import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', default: null },
  name: { type: String, required: true },
  qty: { type: Number, required: true, min: 1, default: 1 },
  pricePaise: { type: Number, required: true },
  station: { type: String, default: 'Main Kitchen' },
  variant: { type: String, default: '' },
  addons: [{ name: String, pricePaise: Number }],
  notes: { type: String, default: '' },
  prepStatus: { type: String, enum: ['Pending', 'Preparing', 'Ready', 'Served'], default: 'Pending' },
}, { _id: true });

const orderSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null, index: true },
  orderNumber: { type: String, required: true },
  orderType: { type: String, enum: ['Dine-in', 'Takeaway', 'Delivery', 'QR Table'], default: 'Dine-in' },
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', default: null },
  tableCode: { type: String, default: '' },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
  customerName: { type: String, default: 'Walk-in Guest' },
  customerPhone: { type: String, default: '' },
  deliveryAddress: { type: String, default: '' },
  deliveryChargePaise: { type: Number, default: 0 },
  deliveryPartnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'DeliveryPartner', default: null },
  deliveryPartnerName: { type: String, default: '' },
  deliveryStatus: { type: String, enum: ['Unassigned', 'Assigned', 'Picked Up', 'Out for Delivery', 'Delivered'], default: 'Unassigned' },
  waiterName: { type: String, default: '' },
  items: [orderItemSchema],
  subtotalPaise: { type: Number, default: 0 },
  taxPaise: { type: Number, default: 0 },
  discountPaise: { type: Number, default: 0 },
  totalPaise: { type: Number, required: true },
  status: {
    type: String,
    enum: ['New', 'Accepted', 'Rejected', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Completed', 'Cancelled'],
    default: 'New',
    index: true,
  },
  priority: { type: String, enum: ['Normal', 'High', 'Rush'], default: 'Normal' },
  specialInstructions: { type: String, default: '' },
  paymentStatus: { type: String, enum: ['Unpaid', 'Partial', 'Paid', 'Refunded'], default: 'Unpaid' },
  paymentMethod: { type: String, default: '' },
  prepStartedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  refundRequested: { type: Boolean, default: false },
  refundReason: { type: String, default: '' },
}, { timestamps: true });

const paymentEntrySchema = new mongoose.Schema({
  amountPaise: { type: Number, required: true },
  method: { type: String, enum: ['Cash', 'UPI', 'Card', 'Online'], default: 'UPI' },
  reference: { type: String, default: '' },
  paidAt: { type: Date, default: Date.now },
}, { _id: true });

const billSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null, index: true },
  billNumber: { type: String, required: true },
  orderIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', default: null },
  tableCode: { type: String, default: '' },
  customerName: { type: String, default: 'Walk-in Guest' },
  customerPhone: { type: String, default: '' },
  lineItems: [{ name: String, qty: Number, pricePaise: Number }],
  subtotalPaise: { type: Number, default: 0 },
  discountPaise: { type: Number, default: 0 },
  gstPaise: { type: Number, default: 0 },
  serviceChargePaise: { type: Number, default: 0 },
  tipPaise: { type: Number, default: 0 },
  totalPaise: { type: Number, required: true },
  paidPaise: { type: Number, default: 0 },
  payments: [paymentEntrySchema],
  status: { type: String, enum: ['Pending', 'Partial', 'Paid', 'Cancelled', 'Refunded'], default: 'Pending', index: true },
  splitCount: { type: Number, default: 1 },
  refundAmountPaise: { type: Number, default: 0 },
  refundReason: { type: String, default: '' },
}, { timestamps: true });

const qrCodeSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  label: { type: String, required: true },
  type: { type: String, enum: ['Restaurant', 'Table', 'Menu'], default: 'Table' },
  tableCode: { type: String, default: 'All' },
  token: { type: String, required: true, unique: true },
  accentColor: { type: String, default: '#0284c7' },
  isActive: { type: Boolean, default: true },
  scanCount: { type: Number, default: 0 },
  lastScannedAt: { type: Date, default: null },
}, { timestamps: true });

const notificationSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  category: { type: String, enum: ['Order', 'Booking', 'Low Stock', 'Payment', 'Feedback', 'Staff', 'System'], default: 'System' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false, index: true },
  link: { type: String, default: '' },
}, { timestamps: true });

const cashClosingSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  date: { type: String, required: true },
  expectedCashPaise: { type: Number, default: 0 },
  actualCashPaise: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  closedBy: { type: String, default: 'Owner' },
}, { timestamps: true });

export const Order = mongoose.model('Order', orderSchema);
export const Bill = mongoose.model('Bill', billSchema);
export const QrCode = mongoose.model('QrCode', qrCodeSchema);
export const Notification = mongoose.model('Notification', notificationSchema);
export const CashClosing = mongoose.model('CashClosing', cashClosingSchema);
