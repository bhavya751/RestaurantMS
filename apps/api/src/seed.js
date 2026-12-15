import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import { ROLES } from '@restaurant-ms/shared';
import { User, Membership } from './models/auth.model.js';
import { Restaurant } from './models/restaurant.model.js';
import { Branch } from './models/branch.model.js';
import { Floor, Table } from './models/floor.model.js';
import { MenuItem } from './models/menu.model.js';
import { Booking, BookingRule } from './models/booking.model.js';

async function seed() {
  await connectDB();
  const passwordHash = await bcrypt.hash('Demo@1234', 12);

  const upsertUser = (email, name, extra = {}) =>
    User.findOneAndUpdate(
      { email },
      { name, email, passwordHash, emailVerified: true, isActive: true, ...extra },
      { upsert: true, new: true }
    );

  const superAdmin = await upsertUser('superadmin@xyz.com', 'Platform Super Admin', { mfaEnabled: true, mfaSecret: '123456' });
  const ownerABC = await upsertUser('owner.abc@xyz.com', 'ABC Owner');
  const ownerEFG = await upsertUser('owner.efg@xyz.com', 'EFG Owner');
  const managerABC = await upsertUser('manager.abc@xyz.com', 'ABC Manager');
  const hostABC = await upsertUser('host.abc@xyz.com', 'ABC Host');
  const waiterABC = await upsertUser('waiter.abc@xyz.com', 'ABC Waiter');
  const kitchenABC = await upsertUser('kitchen.abc@xyz.com', 'ABC Kitchen');
  const cashierABC = await upsertUser('cashier.abc@xyz.com', 'ABC Cashier');
  const customer = await upsertUser('customer@xyz.com', 'Demo Customer');

  const restABC = await Restaurant.findOneAndUpdate(
    { slug: 'abc-bistro' },
    { name: 'ABC Bistro', slug: 'abc-bistro', cuisines: ['Indian', 'Continental'], status: 'Published', ownerId: ownerABC._id },
    { upsert: true, new: true }
  );
  const restEFG = await Restaurant.findOneAndUpdate(
    { slug: 'efg-kitchen' },
    { name: 'EFG Kitchen', slug: 'efg-kitchen', cuisines: ['Asian', 'Thai'], status: 'Published', ownerId: ownerEFG._id },
    { upsert: true, new: true }
  );

  const memberships = [
    { userId: superAdmin._id, restaurantId: null, role: ROLES.SUPER_ADMIN },
    { userId: ownerABC._id, restaurantId: restABC._id, role: ROLES.OWNER },
    { userId: ownerEFG._id, restaurantId: restEFG._id, role: ROLES.OWNER },
    { userId: managerABC._id, restaurantId: restABC._id, role: ROLES.MANAGER },
    { userId: hostABC._id, restaurantId: restABC._id, role: ROLES.RECEPTIONIST },
    { userId: waiterABC._id, restaurantId: restABC._id, role: ROLES.WAITER },
    { userId: kitchenABC._id, restaurantId: restABC._id, role: ROLES.KITCHEN },
    { userId: cashierABC._id, restaurantId: restABC._id, role: ROLES.CASHIER },
    { userId: customer._id, restaurantId: null, role: ROLES.CUSTOMER },
  ];

  for (const m of memberships) {
    await Membership.findOneAndUpdate({ userId: m.userId, restaurantId: m.restaurantId }, m, { upsert: true, new: true });
  }

  const branchABC = await Branch.findOneAndUpdate(
    { restaurantId: restABC._id, slug: 'indiranagar' },
    { restaurantId: restABC._id, name: 'ABC Indiranagar', slug: 'indiranagar', address: '100 Feet Rd, Indiranagar', city: 'Bengaluru', area: 'Indiranagar', location: { type: 'Point', coordinates: [77.6412, 12.9716] } },
    { upsert: true, new: true }
  );
  const branchEFG = await Branch.findOneAndUpdate(
    { restaurantId: restEFG._id, slug: 'koramangala' },
    { restaurantId: restEFG._id, name: 'EFG Koramangala', slug: 'koramangala', address: '80 Feet Rd, Koramangala', city: 'Bengaluru', area: 'Koramangala', location: { type: 'Point', coordinates: [77.6245, 12.9352] } },
    { upsert: true, new: true }
  );

  const floorABCGround = await Floor.findOneAndUpdate(
    { branchId: branchABC._id, name: 'Ground Floor' },
    { restaurantId: restABC._id, branchId: branchABC._id, name: 'Ground Floor', status: 'Published', version: 1, elements: [] },
    { upsert: true, new: true }
  );
  for (let i = 1; i <= 10; i++) {
    await Table.findOneAndUpdate(
      { branchId: branchABC._id, code: `T${i}` },
      { restaurantId: restABC._id, branchId: branchABC._id, floorId: floorABCGround._id, code: `T${i}`, capacity: i % 2 === 0 ? 4 : 2, status: 'Available' },
      { upsert: true, new: true }
    );
  }
  const floorABCRoof = await Floor.findOneAndUpdate(
    { branchId: branchABC._id, name: 'Rooftop' },
    { restaurantId: restABC._id, branchId: branchABC._id, name: 'Rooftop', status: 'Published', version: 1, elements: [] },
    { upsert: true, new: true }
  );
  for (let i = 1; i <= 6; i++) {
    await Table.findOneAndUpdate(
      { branchId: branchABC._id, code: `R${i}` },
      { restaurantId: restABC._id, branchId: branchABC._id, floorId: floorABCRoof._id, code: `R${i}`, capacity: 4, status: 'Available' },
      { upsert: true, new: true }
    );
  }
  const floorEFG = await Floor.findOneAndUpdate(
    { branchId: branchEFG._id, name: 'Main Hall' },
    { restaurantId: restEFG._id, branchId: branchEFG._id, name: 'Main Hall', status: 'Published', version: 1, elements: [] },
    { upsert: true, new: true }
  );
  for (let i = 1; i <= 8; i++) {
    await Table.findOneAndUpdate(
      { branchId: branchEFG._id, code: `E${i}` },
      { restaurantId: restEFG._id, branchId: branchEFG._id, floorId: floorEFG._id, code: `E${i}`, capacity: 4, status: 'Available' },
      { upsert: true, new: true }
    );
  }

  for (let i = 1; i <= 10; i++) {
    await MenuItem.findOneAndUpdate(
      { restaurantId: restABC._id, name: `ABC Dish ${i}` },
      { restaurantId: restABC._id, category: i <= 3 ? 'Starters' : i <= 7 ? 'Mains' : 'Beverages', name: `ABC Dish ${i}`, pricePaise: 20000 + i * 2500, dietaryLabels: [i % 2 === 0 ? 'Non-Veg' : 'Veg'], images: ['https://placehold.co/400x300'], variants: [{ name: 'Regular', pricePaise: 20000 + i * 2500 }, { name: 'Large', pricePaise: 26000 + i * 2500 }], addons: [{ name: 'Extra Cheese', pricePaise: 4000, required: false, maxQty: 2 }] },
      { upsert: true, new: true }
    );
    await MenuItem.findOneAndUpdate(
      { restaurantId: restEFG._id, name: `EFG Dish ${i}` },
      { restaurantId: restEFG._id, category: i <= 3 ? 'Starters' : i <= 7 ? 'Mains' : 'Beverages', name: `EFG Dish ${i}`, pricePaise: 22000 + i * 2500, dietaryLabels: [i % 2 === 0 ? 'Veg' : 'Non-Veg'], images: ['https://placehold.co/400x300'], variants: [{ name: 'Regular', pricePaise: 22000 + i * 2500 }], addons: [{ name: 'Chili Oil', pricePaise: 2500, required: false, maxQty: 2 }] },
      { upsert: true, new: true }
    );
  }

  await BookingRule.findOneAndUpdate({ branchId: branchABC._id }, { restaurantId: restABC._id, branchId: branchABC._id }, { upsert: true, new: true });
  await BookingRule.findOneAndUpdate({ branchId: branchEFG._id }, { restaurantId: restEFG._id, branchId: branchEFG._id }, { upsert: true, new: true });

  for (let i = 1; i <= 10; i++) {
    await Booking.findOneAndUpdate(
      { branchId: branchABC._id, guestPhone: `900000000${i}` },
      { restaurantId: restABC._id, branchId: branchABC._id, guestName: `Guest ${i}`, guestPhone: `900000000${i}`, partySize: 2, slotStart: new Date(Date.now() + i * 3600000), slotEnd: new Date(Date.now() + (i + 1) * 3600000), status: 'Confirmed' },
      { upsert: true, new: true }
    );
  }

  console.log('Seed completed: ABC (2 floors, 16 tables, 10 items) | EFG (1 floor, 8 tables, 10 items) | 2 rules, 10 bookings.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
