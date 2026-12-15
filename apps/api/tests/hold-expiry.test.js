import mongoose from 'mongoose';
import { Booking, BookingSlot } from '../src/models/booking.model.js';
import { expireStaleHolds } from '../src/routes/bookings.routes.js';

await mongoose.connect('mongodb://localhost:27017/restaurant_ms');
await BookingSlot.init();

const tableId = new mongoose.Types.ObjectId();
const slotStart = new Date('2026-12-21T19:00:00.000Z');
const booking = await Booking.create({
  restaurantId: new mongoose.Types.ObjectId(),
  branchId: new mongoose.Types.ObjectId(),
  guestName: 'Hold Test',
  guestPhone: '9999999999',
  partySize: 2,
  slotStart,
  slotEnd: new Date('2026-12-21T20:45:00.000Z'),
  tableIds: [tableId],
  status: 'Held',
  holdExpiresAt: new Date(Date.now() - 1000),
});
await BookingSlot.create({ tableId, slotStart, bookingId: booking._id });

const expiredCount = await expireStaleHolds();
const slotAfter = await BookingSlot.findOne({ tableId, slotStart });
const rebook = await BookingSlot.create({ tableId, slotStart, bookingId: new mongoose.Types.ObjectId() });

await Booking.deleteMany({ _id: booking._id });
await BookingSlot.deleteMany({ tableId });
await mongoose.disconnect();

if (expiredCount < 1 || slotAfter !== null || !rebook) {
  throw new Error('Hold expiry cleanup failed');
}
console.log(`Hold expiry test passed: expired=${expiredCount}, orphanSlot=${slotAfter}, rebooked=true`);
