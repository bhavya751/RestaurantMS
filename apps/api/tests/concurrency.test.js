import mongoose from 'mongoose';
import { Booking, BookingSlot } from '../src/models/booking.model.js';

await mongoose.connect('mongodb://localhost:27017/restaurant_ms');
await BookingSlot.init();

const tableId = new mongoose.Types.ObjectId();
const restaurantId = new mongoose.Types.ObjectId();
const branchId = new mongoose.Types.ObjectId();
const slotStart = new Date('2026-12-20T19:00:00.000Z');

// 1. 20-way identical slot concurrency
const attempts = Array.from({ length: 20 }, (_, i) =>
  BookingSlot.create({ tableId, slotStart, bookingId: new mongoose.Types.ObjectId() })
    .then(() => ({ ok: true, i }))
    .catch((err) => ({ ok: false, code: err.code, i }))
);
const results = await Promise.all(attempts);
const okCount = results.filter((r) => r.ok).length;
const dupCount = results.filter((r) => !r.ok && r.code === 11000).length;
await BookingSlot.deleteMany({ tableId });
if (okCount !== 1 || dupCount !== 19) {
  throw new Error(`Expected 1 success and 19 duplicate-key (11000), got ${okCount}/${dupCount}`);
}

// 2. Overlapping (not identical) ranges: 19:00-20:30 vs 19:30-21:00
const overlapBooking = await Booking.create({
  restaurantId,
  branchId,
  guestName: 'Range A',
  guestPhone: '9000000001',
  partySize: 2,
  slotStart: new Date('2026-12-20T19:00:00.000Z'),
  slotEnd: new Date('2026-12-20T20:30:00.000Z'),
  tableIds: [tableId],
  status: 'Confirmed',
});
const overlapConflict = await Booking.exists({
  branchId,
  tableIds: tableId,
  status: { $in: ['Held', 'Pending', 'Confirmed', 'Checked In', 'Seated'] },
  slotStart: { $lt: new Date('2026-12-20T21:00:00.000Z') },
  slotEnd: { $gt: new Date('2026-12-20T19:30:00.000Z') },
});
if (!overlapConflict) throw new Error('Expected overlapping range 19:30-21:00 to conflict with 19:00-20:30');
await Booking.deleteMany({ _id: overlapBooking._id });

// 3. Hold followed by a booking on the same table & slot
const holdBooking = await Booking.create({
  restaurantId,
  branchId,
  guestName: 'Hold Guest',
  guestPhone: '9000000002',
  partySize: 2,
  slotStart,
  slotEnd: new Date('2026-12-20T20:45:00.000Z'),
  tableIds: [tableId],
  status: 'Held',
  holdExpiresAt: new Date(Date.now() + 600000),
});
await BookingSlot.create({ tableId, slotStart, bookingId: holdBooking._id, holdExpiresAt: holdBooking.holdExpiresAt });
let holdBlocked = false;
try {
  await BookingSlot.create({ tableId, slotStart, bookingId: new mongoose.Types.ObjectId() });
} catch (err) {
  if (err.code === 11000) holdBlocked = true;
}
if (!holdBlocked) throw new Error('Expected active hold to block subsequent booking');
await Booking.deleteMany({ _id: holdBooking._id });
await BookingSlot.deleteMany({ tableId });

// 4. Walk-in vs online for the same table
const walkinVsOnline = await Promise.all([
  BookingSlot.create({ tableId, slotStart, bookingId: new mongoose.Types.ObjectId() })
    .then(() => ({ type: 'walkin', ok: true }))
    .catch((err) => ({ type: 'walkin', ok: false, code: err.code })),
  BookingSlot.create({ tableId, slotStart, bookingId: new mongoose.Types.ObjectId() })
    .then(() => ({ type: 'online', ok: true }))
    .catch((err) => ({ type: 'online', ok: false, code: err.code })),
]);
const wOk = walkinVsOnline.filter((r) => r.ok).length;
const wDup = walkinVsOnline.filter((r) => !r.ok && r.code === 11000).length;
await BookingSlot.deleteMany({ tableId });
if (wOk !== 1 || wDup !== 1) throw new Error(`Expected 1 walkin/online win and 1 E11000, got ${wOk}/${wDup}`);

await mongoose.disconnect();
console.log(`Real MongoDB BookingSlot concurrency test passed: 20-way=${okCount}/${dupCount}, overlap=blocked, holdVsBook=blocked, walkinVsOnline=${wOk}/${wDup}.`);
