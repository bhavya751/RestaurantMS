import { computeSlotEnd } from '../src/routes/bookings.routes.js';

const end = computeSlotEnd('2026-12-14T19:00:00.000Z', 90, 15);
if (end.toISOString() !== '2026-12-14T20:45:00.000Z') {
  throw new Error('computeSlotEnd failed');
}
console.log('Bookings availability test passed: slotEnd = start + 90m + 15m.');
