import mongoose from 'mongoose';
import { ROLES } from '@restaurant-ms/shared';

const staffProfileSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  branchName: { type: String, default: 'Main Branch' },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, default: '' },
  department: { type: String, default: 'Service' },
  role: { type: String, enum: Object.values(ROLES), default: ROLES.WAITER },
  customPermissions: [{ type: String }],
  salaryPaise: { type: Number, default: 1800000 },
  shiftSlot: { type: String, default: '11:00 AM - 8:00 PM' },
  status: { type: String, enum: ['Active', 'Invited', 'On Leave', 'Inactive'], default: 'Active' },
  ordersHandled: { type: Number, default: 0 },
  rating: { type: Number, default: 4.8 },
}, { timestamps: true });

const attendanceSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffProfile', required: true },
  staffName: { type: String, required: true },
  date: { type: String, required: true },
  status: { type: String, enum: ['Present', 'Late', 'Absent', 'Half Day'], default: 'Present' },
  checkIn: { type: String, default: '11:00 AM' },
  checkOut: { type: String, default: '' },
}, { timestamps: true });

const leaveRequestSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffProfile', required: true },
  staffName: { type: String, required: true },
  fromDate: { type: String, required: true },
  toDate: { type: String, required: true },
  reason: { type: String, default: '' },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
}, { timestamps: true });

export const StaffProfile = mongoose.model('StaffProfile', staffProfileSchema);
export const Attendance = mongoose.model('Attendance', attendanceSchema);
export const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);
