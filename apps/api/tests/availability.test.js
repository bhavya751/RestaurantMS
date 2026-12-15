import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import mongoose from 'mongoose';
import bookingRoutes from '../src/routes/bookings.routes.js';
import { Booking, BookingRule } from '../src/models/booking.model.js';
import { Table } from '../src/models/floor.model.js';

let server;
let baseUrl;
const restaurantId = new mongoose.Types.ObjectId();
const branchId = new mongoose.Types.ObjectId();
const floorId = new mongoose.Types.ObjectId();

test.before(async () => {
  await mongoose.connect('mongodb://localhost:27017/restaurant_ms');
  const app = express();
  app.use(express.json());
  app.use('/api/bookings', bookingRoutes);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}/api/bookings/availability`;
});

test.after(async () => {
  await Table.deleteMany({ branchId });
  await Booking.deleteMany({ branchId });
  await BookingRule.deleteMany({ branchId });
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test('capacity too small -> 0 available', async () => {
  const t = await Table.create({ restaurantId, branchId, floorId, code: 'T-SMALL', name: 'T-Small', capacity: 2, status: 'Available' });
  const res = await fetch(`${baseUrl}?branchId=${branchId}&partySize=4&slotStart=2026-12-22T19:00:00.000Z`);
  const data = await res.json();
  await Table.deleteMany({ _id: t._id });
  assert.equal(data.availableCount, 0);
});

test('blocked table -> 0 available', async () => {
  const t = await Table.create({ restaurantId, branchId, floorId, code: 'T-BLOCKED', name: 'T-Blocked', capacity: 4, status: 'Blocked' });
  const res = await fetch(`${baseUrl}?branchId=${branchId}&partySize=2&slotStart=2026-12-22T19:00:00.000Z`);
  const data = await res.json();
  await Table.deleteMany({ _id: t._id });
  assert.equal(data.availableCount, 0);
});

test('overlapping confirmed booking -> 0 available', async () => {
  const t = await Table.create({ restaurantId, branchId, floorId, code: 'T-CONF', name: 'T-Conf', capacity: 4, status: 'Available' });
  const b = await Booking.create({
    restaurantId,
    branchId,
    guestName: 'Conf',
    guestPhone: '9000000010',
    partySize: 2,
    slotStart: new Date('2026-12-22T19:00:00.000Z'),
    slotEnd: new Date('2026-12-22T20:30:00.000Z'),
    tableIds: [t._id],
    status: 'Confirmed',
  });
  const res = await fetch(`${baseUrl}?branchId=${branchId}&partySize=2&slotStart=2026-12-22T19:30:00.000Z`);
  const data = await res.json();
  await Booking.deleteMany({ _id: b._id });
  await Table.deleteMany({ _id: t._id });
  assert.equal(data.availableCount, 0);
});

test('active hold -> 0 available', async () => {
  const t = await Table.create({ restaurantId, branchId, floorId, code: 'T-HOLD', name: 'T-Hold', capacity: 4, status: 'Available' });
  const b = await Booking.create({
    restaurantId,
    branchId,
    guestName: 'Hold',
    guestPhone: '9000000011',
    partySize: 2,
    slotStart: new Date('2026-12-22T19:00:00.000Z'),
    slotEnd: new Date('2026-12-22T20:45:00.000Z'),
    tableIds: [t._id],
    status: 'Held',
    holdExpiresAt: new Date(Date.now() + 600000),
  });
  const res = await fetch(`${baseUrl}?branchId=${branchId}&partySize=2&slotStart=2026-12-22T19:00:00.000Z`);
  const data = await res.json();
  await Booking.deleteMany({ _id: b._id });
  await Table.deleteMany({ _id: t._id });
  assert.equal(data.availableCount, 0);
});
