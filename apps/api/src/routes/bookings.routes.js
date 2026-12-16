import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Booking, BookingRule, WaitlistEntry, BookingSlot } from '../models/booking.model.js';
import { Table } from '../models/floor.model.js';
import { notifyTenant } from '../services/workflow.service.js';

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
    const { restaurantId, branchId, guestName, guestPhone, partySize, slotStart, type = 'online', specialRequest, tableId } = req.body;
    const rule = await BookingRule.findOne({ branchId }).lean();
    const start = new Date(slotStart);
    const slotEnd = computeSlotEnd(start, rule?.diningDurationMinutes || 90, rule?.turnoverBufferMinutes || 15);
    const tableFilter = { branchId, capacity: { $gte: Number(partySize) }, status: { $nin: ['Blocked', 'Out of Service'] }, deletedAt: null };
    if (tableId) tableFilter._id = tableId;
    const tables = await Table.find(tableFilter).lean();
    const status = type === 'walkin' ? 'Seated' : (rule?.autoConfirm !== false ? 'Confirmed' : 'Held');
    let booking = null;
    for (const t of tables) {
      const conflict = await Booking.exists({ branchId, tableIds: t._id, status: { $in: ['Held', 'Pending', 'Confirmed', 'Checked In', 'Seated'] }, slotStart: { $lt: slotEnd }, slotEnd: { $gt: start } });
      if (conflict) continue;
      booking = await Booking.create({ restaurantId, branchId, guestName, guestPhone, partySize, slotStart: start, slotEnd, tableIds: [t._id], type, status, holdExpiresAt: status === 'Held' ? new Date(Date.now() + 600000) : null, specialRequest });
      try {
        await BookingSlot.create({ tableId: t._id, slotStart: start, bookingId: booking._id, holdExpiresAt: booking.holdExpiresAt });
        if (status === 'Seated') await Table.findByIdAndUpdate(t._id, { status: 'Occupied' });
        else if (status === 'Confirmed') await Table.findByIdAndUpdate(t._id, { status: 'Reserved' });
        break;
      } catch (e) {
        await Booking.findByIdAndDelete(booking._id);
        booking = null;
        if (e.code !== 11000) throw e;
      }
    }
    if (!booking) return res.status(409).json({ error: 'Slot already taken' });
    await notifyTenant(req.app.get('io'), {
      restaurantId,
      branchId,
      category: 'Booking',
      title: `New Booking: ${guestName}`,
      message: `${partySize} guests for ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${status}).`,
      link: '/owner/bookings',
    });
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
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.params.branchId !== 'all') filter.branchId = req.params.branchId;
    const bookings = await Booking.find(filter).populate('tableIds', 'code capacity status').sort({ slotStart: -1 }).lean();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const update = { ...req.body };
    if (req.body.slotStart) {
      update.slotStart = new Date(req.body.slotStart);
      update.slotEnd = computeSlotEnd(update.slotStart);
    }
    if (req.body.tableId) {
      update.tableIds = [req.body.tableId];
      await Table.findByIdAndUpdate(req.body.tableId, { status: 'Reserved' });
    }
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      update,
      { new: true }
    ).populate('tableIds', 'code capacity status');
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const update = { status: req.body.status };
    if (['Confirmed', 'Seated'].includes(req.body.status)) update.holdExpiresAt = null;
    const booking = await Booking.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, update, { new: true }).populate('tableIds', 'code capacity status');
    if (booking?.tableIds?.length) {
      const ids = booking.tableIds.map((t) => t._id || t);
      if (req.body.status === 'Seated' || req.body.status === 'Checked In') {
        await Table.updateMany({ _id: { $in: ids } }, { status: 'Occupied' });
      } else if (req.body.status === 'Confirmed') {
        await Table.updateMany({ _id: { $in: ids } }, { status: 'Reserved' });
      } else if (['Completed', 'Cancelled', 'No Show'].includes(req.body.status)) {
        await Table.updateMany({ _id: { $in: ids } }, { status: 'Available' });
      }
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

router.get('/waitlist/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_READ), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.params.branchId !== 'all') filter.branchId = req.params.branchId;
    const waitlist = await WaitlistEntry.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ waitlist });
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

router.patch('/waitlist/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const entry = await WaitlistEntry.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      { status: req.body.status },
      { new: true }
    );
    res.json({ entry });
  } catch (err) {
    next(err);
  }
});

router.get('/rules/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_READ), async (req, res, next) => {
  try {
    const rule = await BookingRule.findOne({ restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId }).lean();
    res.json({ rule: rule || {} });
  } catch (err) {
    next(err);
  }
});

router.put('/rules/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BOOKING_MANAGE), async (req, res, next) => {
  try {
    const rule = await BookingRule.findOneAndUpdate(
      { restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId },
      { restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, ...req.body },
      { upsert: true, new: true }
    );
    res.json({ rule });
  } catch (err) {
    next(err);
  }
});

export default router;
