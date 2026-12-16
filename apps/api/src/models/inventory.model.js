import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  name: { type: String, required: true },
  category: { type: String, default: 'Produce' },
  unit: { type: String, default: 'kg' },
  stockQty: { type: Number, default: 0 },
  minThreshold: { type: Number, default: 5 },
  costPerUnitPaise: { type: Number, default: 0 },
  expiryDate: { type: Date, default: null },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
}, { timestamps: true });

const stockLogSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  ingredientName: { type: String, required: true },
  type: { type: String, enum: ['in', 'out', 'adjustment', 'wastage'], required: true },
  qty: { type: Number, required: true },
  reason: { type: String, default: '' },
}, { timestamps: true });

const supplierSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  name: { type: String, required: true },
  contactPerson: { type: String, default: '' },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  address: { type: String, default: '' },
  category: { type: String, default: 'Groceries' },
  pendingBalancePaise: { type: Number, default: 0 },
  totalPurchasedPaise: { type: Number, default: 0 },
}, { timestamps: true });

const purchaseOrderSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierName: { type: String, required: true },
  poNumber: { type: String, required: true },
  items: [{ ingredientId: mongoose.Schema.Types.ObjectId, name: String, qty: Number, unit: String, costPaise: Number }],
  totalPaise: { type: Number, required: true },
  paidPaise: { type: Number, default: 0 },
  invoiceNumber: { type: String, default: '' },
  status: { type: String, enum: ['Ordered', 'Received', 'Paid', 'Cancelled'], default: 'Ordered' },
}, { timestamps: true });

const expenseSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  title: { type: String, required: true },
  category: { type: String, enum: ['Rent', 'Electricity', 'Salaries', 'Food Purchases', 'Maintenance', 'Other'], default: 'Other' },
  amountPaise: { type: Number, required: true },
  expenseDate: { type: Date, default: Date.now },
  paymentMethod: { type: String, default: 'Bank Transfer' },
  notes: { type: String, default: '' },
}, { timestamps: true });

export const Ingredient = mongoose.model('Ingredient', ingredientSchema);
export const StockLog = mongoose.model('StockLog', stockLogSchema);
export const Supplier = mongoose.model('Supplier', supplierSchema);
export const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);
export const Expense = mongoose.model('Expense', expenseSchema);
