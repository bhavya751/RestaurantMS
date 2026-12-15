import mongoose from 'mongoose';

const floorSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  name: { type: String, required: true },
  version: { type: Number, default: 1 },
  status: { type: String, enum: ['Draft', 'Published'], default: 'Draft' },
  elements: [{ type: mongoose.Schema.Types.Mixed }],
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

const tableSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true, index: true },
  floorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Floor', required: true },
  code: { type: String, required: true },
  capacity: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ['Available', 'Reserved', 'Occupied', 'Cleaning', 'Blocked', 'Out of Service'], default: 'Available' },
  mergedWith: [{ type: String }],
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

tableSchema.index({ branchId: 1, code: 1 }, { unique: true });

const tableStatusHistorySchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
  fromStatus: { type: String },
  toStatus: { type: String, required: true },
  reason: { type: String },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export const Floor = mongoose.model('Floor', floorSchema);
export const Table = mongoose.model('Table', tableSchema);
export const TableStatusHistory = mongoose.model('TableStatusHistory', tableStatusHistorySchema);
