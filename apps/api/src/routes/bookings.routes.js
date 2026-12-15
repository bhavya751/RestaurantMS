import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Booking, BookingRule, WaitlistEntry, BookingSlot } from '../models/booking.model.js';
import { Table } from '../models/floor.model.js';

const router = express.Router();

export function computeSlotEnd(slotStart, diningDurationMinutes = 90, turnoverBufferMinutes = 15) {
  return new Date(new Date(slotStart).getTime() + (diningDurationMinutes + turnoverBufferMinutes) * 60000);
}

export async function expireStaleHolds(now = new Date()) {
  const expired = await Booking.find({ status: 'Held', holdExpiresAt: { $lte: now } }).select('_id').lean();
  if (expired.length === 0) return 0;
  const ids = expired.map((b) => b._id);
  await Booking.updateMany({ _id: { $in: ids } }, { $set: { status: 'Expired' } });
  await BookingSlot.deleteMany({ bookingId: { $in: ids } });
  return ids.length;
}

router.get('/availability', async (req, res, next) => {
  try {
    await expireStaleHolds();
    const { branchId, partySize = 2, slotStart } = req.query;
    const rule = await BookingRule.findOne({ branchId }).lean();
    const start = new Date(slotStart);
    const slotEnd = computeSlotEnd(start, rule?.diningDurationMinutes || 90, rule?.turnoverBufferMinutes || 15);
    const tables = await Table.find({ branchId, capacity: { $gte: Number(partySize) }, status: { $nin: ['Blocked', 'Out of Service'] }, deletedAt: null }).lean();
    const available = [];
    for (const t of tables) {
      const conflict = await Booking.exists({
        branchId,
        tableIds: t._id,
        status: { $in: ['Held', 'Pending', 'Confirmed', 'Checked In', 'Seated'] },
        slotStart: { $lt: slotEnd },
        slotEnd: { $gt: start },
      });
      if (!conflict) available.push(t);
    }
    res.json({ availableCount: available.length, tables: available });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { restaurantId, branchId, guestName, guestPhone, partySize, slotStart, type = 'online', specialRequest } = req.body;
    const rule = await BookingRule.findOne({ branchId }).lean();
    const start = new Date(slotStart);
    const slotEnd = computeSlotEnd(start, rule?.diningDurationMinutes || 90, rule?.turnoverBufferMinutes || 15);
    const tables = await Table.find({ branchId, capacity: { $gte: Number(partySize) }, status: { $nin: ['Blocked', 'Out of Service'] }, deletedAt: null }).lean();
    const status = type === 'walkin' ? 'Seated' : (rule?.autoConfirm !== false ? 'Confirmed' : 'Held');
    let booking = null;
    for (const t of tables) {
      const conflict = await Booking.exists({ branchId, tableIds: t._id, status: { $in: ['Held', 'Pending', 'Confirmed', 'Checked In', 'Seated'] }, slotStart: { $lt: slotEnd }, slotEnd: { $gt: start } });
      if (conflict) continue;
      booking = await Booking.create({ restaurantId, branchId, guestName, guestPhone, partySize, slotStart: start, slotEnd, tableIds: [t._id], type, status, holdExpiresAt: status === 'Held' ? new Date(Date.now() + 600000) : null, specialRequest });
      try {
        await BookingSlot.create({ tableId: t._id, slotStart: start, bookingId: booking._id, holdExpiresAt: booking.holdExpiresAt });
        break;
      } catch (e) {
        await Booking.findByIdAndDelete(booking._id);
        booking = null;
        if (e.code !== 11000) throw e;
      }
    }
    if (!booking) return res.status(409).json({ error: 'Slot already taken' });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', authenticate, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ customerId: req.user._id }).sort({ slotStart: -1 }).lean();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/branch/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_READ), async (req, res, next) => {
  try {
    const bookings = await Booking.find({ restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId }).sort({ slotStart: 1 }).lean();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const update = { status: req.body.status };
    if (['Confirmed', 'Seated'].includes(req.body.status)) update.holdExpiresAt = null;
    const booking = await Booking.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, update, { new: true });
    if (booking && req.body.status === 'Seated' && booking.tableIds?.length) {
      await Table.updateMany({ _id: { $in: booking.tableIds } }, { status: 'Occupied' });
    }
    if (booking && ['Confirmed', 'Seated'].includes(req.body.status)) {
      await BookingSlot.updateMany({ bookingId: booking._id }, { $set: { holdExpiresAt: null } });
    }
    if (booking && ['Cancelled', 'Rejected', 'Expired', 'No Show', 'Completed'].includes(req.body.status)) {
      await BookingSlot.deleteMany({ bookingId: booking._id });
    }
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.post('/waitlist', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const entry = await WaitlistEntry.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
});

router.put('/rules/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const rule = await BookingRule.findOneAndUpdate({ restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId }, { restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, ...req.body }, { upsert: true, new: true });
    res.json({ rule });
  } catch (err) {
    next(err);
  }
});

export default router;
