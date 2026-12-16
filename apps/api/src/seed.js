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
import { Order, Bill, QrCode, Notification } from './models/operations.model.js';
import { Customer, Offer, Review, DeliveryPartner } from './models/crm.model.js';
import { Ingredient, Supplier, PurchaseOrder, Expense } from './models/inventory.model.js';
import { StaffProfile, Attendance } from './models/staff.model.js';
import {
  AuditLog,
  PlatformPlan,
  Subscription,
  PlatformPayment,
  SupportTicket,
  SupportFaq,
  PlatformIntegration,
  MarketplaceApp,
  PlatformTeamMember,
  ContactInquiry,
  PlatformFeedback,
  PlatformSetting,
  PlatformCoupon,
} from './models/admin.model.js';
import { encryptSecret } from './utils/adminHelpers.js';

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

  // Seed secondary branch for ABC Bistro
  const branchABCKor = await Branch.findOneAndUpdate(
    { restaurantId: restABC._id, slug: 'koramangala' },
    { restaurantId: restABC._id, name: 'ABC Koramangala', slug: 'koramangala', address: '80 Feet Rd, Koramangala', city: 'Bengaluru', area: 'Koramangala', phone: '9876543211', managerName: 'ABC Manager' },
    { upsert: true, new: true }
  );

  // Seed Suppliers & Ingredients + Link recipe to first menu item
  const sup1 = await Supplier.findOneAndUpdate(
    { restaurantId: restABC._id, name: 'FreshDairy Farms' },
    { restaurantId: restABC._id, name: 'FreshDairy Farms', contactPerson: 'Ramesh', phone: '9820011223', email: 'orders@freshdairy.in', category: 'Dairy', pendingBalancePaise: 450000, totalPurchasedPaise: 1850000 },
    { upsert: true, new: true }
  );
  const ingPaneer = await Ingredient.findOneAndUpdate(
    { restaurantId: restABC._id, name: 'Paneer (Fresh)' },
    { restaurantId: restABC._id, branchId: branchABC._id, name: 'Paneer (Fresh)', category: 'Dairy', unit: 'kg', stockQty: 18, minThreshold: 5, costPerUnitPaise: 32000, supplierId: sup1._id },
    { upsert: true, new: true }
  );
  await Ingredient.findOneAndUpdate(
    { restaurantId: restABC._id, name: 'Basmati Rice' },
    { restaurantId: restABC._id, branchId: branchABC._id, name: 'Basmati Rice', category: 'Grains', unit: 'kg', stockQty: 4, minThreshold: 6, costPerUnitPaise: 11000, supplierId: sup1._id },
    { upsert: true, new: true }
  );
  await MenuItem.updateOne(
    { restaurantId: restABC._id, name: 'ABC Dish 1' },
    { $set: { recipe: [{ ingredientId: ingPaneer._id, name: ingPaneer.name, qty: 0.2, unit: 'kg' }] } }
  );

  // Seed QR Codes
  await QrCode.findOneAndUpdate(
    { token: 'qr_abc_t1' },
    { restaurantId: restABC._id, branchId: branchABC._id, label: 'Table T1 QR', type: 'Table', tableCode: 'T1', token: 'qr_abc_t1', scanCount: 24, isActive: true },
    { upsert: true, new: true }
  );
  await QrCode.findOneAndUpdate(
    { token: 'qr_abc_menu' },
    { restaurantId: restABC._id, branchId: branchABC._id, label: 'Main Digital Menu', type: 'Menu', tableCode: 'All', token: 'qr_abc_menu', scanCount: 112, isActive: true },
    { upsert: true, new: true }
  );

  // Seed Staff Profiles
  const staffSeed = [
    { email: 'manager.abc@xyz.com', name: 'ABC Manager', role: ROLES.MANAGER, department: 'Management', salaryPaise: 4500000, ordersHandled: 84 },
    { email: 'waiter.abc@xyz.com', name: 'ABC Waiter', role: ROLES.WAITER, department: 'Service', salaryPaise: 1800000, ordersHandled: 120 },
    { email: 'kitchen.abc@xyz.com', name: 'ABC Kitchen', role: ROLES.KITCHEN, department: 'Kitchen', salaryPaise: 2800000, ordersHandled: 145 },
    { email: 'cashier.abc@xyz.com', name: 'ABC Cashier', role: ROLES.CASHIER, department: 'Billing', salaryPaise: 2000000, ordersHandled: 96 },
  ];
  for (const st of staffSeed) {
    const profile = await StaffProfile.findOneAndUpdate(
      { restaurantId: restABC._id, email: st.email },
      { restaurantId: restABC._id, branchId: branchABC._id, branchName: branchABC.name, ...st },
      { upsert: true, new: true }
    );
    await Attendance.findOneAndUpdate(
      { restaurantId: restABC._id, staffId: profile._id, date: new Date().toISOString().slice(0, 10) },
      { restaurantId: restABC._id, staffId: profile._id, staffName: profile.name, date: new Date().toISOString().slice(0, 10), status: 'Present', checkIn: '10:55 AM' },
      { upsert: true, new: true }
    );
  }

  // Seed Customers, Offers, Reviews, Delivery Partners, Orders, Bills, Expenses, Notifications
  await Customer.findOneAndUpdate(
    { restaurantId: restABC._id, phone: '9876501234' },
    { restaurantId: restABC._id, name: 'Aarav Patel', phone: '9876501234', email: 'aarav@example.com', group: 'VIP', ordersCount: 12, totalSpentPaise: 1450000, loyaltyPoints: 145 },
    { upsert: true, new: true }
  );
  await Offer.findOneAndUpdate(
    { restaurantId: restABC._id, code: 'WELCOME15' },
    { restaurantId: restABC._id, title: '15% Off First Visit', code: 'WELCOME15', offerType: 'Coupon', discountKind: 'Percentage', discountValue: 15, minOrderPaise: 50000, isActive: true },
    { upsert: true, new: true }
  );
  await Review.findOneAndUpdate(
    { restaurantId: restABC._id, customerName: 'Aarav Patel' },
    { restaurantId: restABC._id, branchId: branchABC._id, customerName: 'Aarav Patel', rating: 5, kind: 'Review', comment: 'Loved the ambiance and quick QR ordering!', status: 'Open' },
    { upsert: true, new: true }
  );
  const dp = await DeliveryPartner.findOneAndUpdate(
    { restaurantId: restABC._id, phone: '9811223344' },
    { restaurantId: restABC._id, branchId: branchABC._id, name: 'Vikram Singh', phone: '9811223344', vehicleType: 'Scooter', partnerType: 'In-house', status: 'Available', deliveriesCompleted: 34 },
    { upsert: true, new: true }
  );

  const ord1 = await Order.findOneAndUpdate(
    { restaurantId: restABC._id, orderNumber: 'ORD-1001' },
    {
      restaurantId: restABC._id, branchId: branchABC._id, orderNumber: 'ORD-1001', orderType: 'Dine-in', tableCode: 'T1',
      customerName: 'Aarav Patel', customerPhone: '9876501234',
      items: [{ name: 'ABC Dish 1', qty: 2, pricePaise: 22500, station: 'Main Kitchen', prepStatus: 'Preparing' }],
      subtotalPaise: 45000, taxPaise: 2250, totalPaise: 47250, status: 'Preparing', paymentStatus: 'Unpaid',
    },
    { upsert: true, new: true }
  );
  await Order.findOneAndUpdate(
    { restaurantId: restABC._id, orderNumber: 'ORD-1002' },
    {
      restaurantId: restABC._id, branchId: branchABCKor._id, orderNumber: 'ORD-1002', orderType: 'Delivery',
      customerName: 'Sneha Shah', customerPhone: '9898989898', deliveryAddress: 'Koramangala 4th Block',
      deliveryPartnerId: dp._id, deliveryPartnerName: dp.name, deliveryStatus: 'Delivered',
      items: [{ name: 'ABC Dish 2', qty: 2, pricePaise: 25000, station: 'Tandoor', prepStatus: 'Ready' }],
      subtotalPaise: 50000, taxPaise: 2500, totalPaise: 52500, status: 'Completed', paymentStatus: 'Paid', paymentMethod: 'UPI',
    },
    { upsert: true, new: true }
  );
  await Bill.findOneAndUpdate(
    { restaurantId: restABC._id, billNumber: 'INV-1001' },
    {
      restaurantId: restABC._id, branchId: branchABCKor._id, billNumber: 'INV-1001', orderIds: [ord1._id],
      customerName: 'Sneha Shah', customerPhone: '9898989898',
      lineItems: [{ name: 'ABC Dish 2', qty: 2, pricePaise: 25000 }],
      subtotalPaise: 50000, gstPaise: 2500, totalPaise: 52500, paidPaise: 52500,
      payments: [{ amountPaise: 52500, method: 'UPI' }], status: 'Paid',
    },
    { upsert: true, new: true }
  );
  await Expense.findOneAndUpdate(
    { restaurantId: restABC._id, title: 'Monthly Branch Rent' },
    { restaurantId: restABC._id, branchId: branchABC._id, title: 'Monthly Branch Rent', category: 'Rent', amountPaise: 3500000, paymentMethod: 'Bank Transfer' },
    { upsert: true, new: true }
  );
  await PurchaseOrder.findOneAndUpdate(
    { restaurantId: restABC._id, poNumber: 'PO-1001' },
    { restaurantId: restABC._id, branchId: branchABC._id, supplierId: sup1._id, supplierName: sup1.name, poNumber: 'PO-1001', items: [{ ingredientId: ingPaneer._id, name: 'Paneer (Fresh)', qty: 10, unit: 'kg', costPaise: 320000 }], totalPaise: 320000, status: 'Received' },
    { upsert: true, new: true }
  );
  await Notification.findOneAndUpdate(
    { restaurantId: restABC._id, title: 'Low Stock: Basmati Rice' },
    { restaurantId: restABC._id, branchId: branchABC._id, category: 'Low Stock', title: 'Low Stock: Basmati Rice', message: 'Basmati Rice is down to 4 kg (threshold 6 kg).', isRead: false, link: '/owner/inventory' },
    { upsert: true, new: true }
  );

  // ==========================================
  // SUPER ADMIN PORTAL SEED DATA (IDEMPOTENT)
  // ==========================================
  const ownerSpice = await upsertUser('owner.spice@xyz.com', 'Rohan Verma');
  const restSpice = await Restaurant.findOneAndUpdate(
    { slug: 'spice-garden' },
    {
      name: 'Spice Garden',
      slug: 'spice-garden',
      restaurantType: 'Casual Dining',
      cuisines: ['Indian', 'Mughlai'],
      contact: { email: 'owner.spice@xyz.com', phone: '+91 98201 11223' },
      address: { city: 'Mumbai' },
      status: 'Pending Review',
      currentPlanName: 'Smooth',
      subscriptionStatus: 'Trial',
      ownerId: ownerSpice._id,
    },
    { upsert: true, new: true }
  );
  await Membership.findOneAndUpdate(
    { userId: ownerSpice._id, restaurantId: restSpice._id },
    { userId: ownerSpice._id, restaurantId: restSpice._id, role: ROLES.OWNER, isActive: true },
    { upsert: true, new: true }
  );

  const planSeeds = [
    { slug: 'standard', name: 'Standard', description: 'Single edition', monthlyPrice: 1000, yearlyPrice: 12000, trialDays: 14, maxBranches: 1, userLimit: 5, maxOrders: 1500, menuLimit: 120, storageLimitMb: 500, supportLevel: 'Standard Email', unlimited: false, discount: 5, discountType: '%', mostPopular: false, visible: true, features: ['2D Floor Designer', 'Table Reservations', 'Billing & GST'] },
    { slug: 'smooth', name: 'Smooth', description: 'Multi Edition', monthlyPrice: 2000, yearlyPrice: 24000, trialDays: 14, maxBranches: 5, userLimit: 30, maxOrders: 10000, menuLimit: 500, storageLimitMb: 2500, supportLevel: 'Priority Chat & Email', unlimited: false, discount: 15, discountType: '%', mostPopular: true, visible: true, features: ['Multi-Branch Management', 'Kitchen Display (KDS)', 'QR Menu & Ordering', 'Inventory & Recipes'] },
    { slug: 'booster', name: 'Booster', description: 'All Premium Subscription Unlocked', monthlyPrice: 15000, yearlyPrice: 180000, trialDays: 30, maxBranches: 50, userLimit: 0, maxOrders: 100000, menuLimit: 5000, storageLimitMb: 20000, supportLevel: '24x7 Dedicated SLA', unlimited: true, discount: 25, discountType: '%', mostPopular: false, visible: true, features: ['Unlimited Staff & Roles', 'Dedicated Onboarding', 'Custom API & Webhooks', 'Enterprise Analytics'] },
  ];
  for (const p of planSeeds) {
    await PlatformPlan.findOneAndUpdate({ slug: p.slug }, p, { upsert: true, new: true });
  }

  const now = Date.now();
  const subSeeds = [
    { restaurantId: restABC._id, restaurantName: 'ABC Bistro', ownerName: ownerABC.name, ownerEmail: ownerABC.email, planName: 'Smooth', billingCycle: 'Monthly', status: 'Active', startDate: new Date(now - 20 * 86400000), endDate: new Date(now + 10 * 86400000), amountPaise: 170000 },
    { restaurantId: restEFG._id, restaurantName: 'EFG Kitchen', ownerName: ownerEFG.name, ownerEmail: ownerEFG.email, planName: 'Booster', billingCycle: 'Yearly', status: 'Converted', startDate: new Date(now - 35 * 86400000), endDate: new Date(now + 330 * 86400000), amountPaise: 1125000 },
    { restaurantId: restSpice._id, restaurantName: 'Spice Garden', ownerName: ownerSpice.name, ownerEmail: ownerSpice.email, planName: 'Smooth', billingCycle: 'Trial', status: 'Expiring Soon', startDate: new Date(now - 12 * 86400000), endDate: new Date(now + 2 * 86400000), amountPaise: 0 },
  ];
  for (const s of subSeeds) {
    await Subscription.findOneAndUpdate({ restaurantName: s.restaurantName }, s, { upsert: true, new: true });
  }

  const paySeeds = [
    { transactionId: 'PAY-1001', invoiceNumber: 'INV-2026-001', restaurantId: restABC._id, restaurantName: 'ABC Bistro', ownerName: ownerABC.name, ownerEmail: ownerABC.email, planName: 'Smooth', billingCycle: 'Monthly', amountPaise: 170000, gstPaise: 30600, method: 'Razorpay UPI', status: 'Paid', gatewayVerified: true, paidAmountPaise: 170000, paidAt: new Date(now - 2 * 86400000) },
    { transactionId: 'PAY-1002', invoiceNumber: 'INV-2026-002', restaurantId: restEFG._id, restaurantName: 'EFG Kitchen', ownerName: ownerEFG.name, ownerEmail: ownerEFG.email, planName: 'Booster', billingCycle: 'Yearly', amountPaise: 1125000, gstPaise: 202500, method: 'Card', status: 'Paid', gatewayVerified: true, paidAmountPaise: 1125000, paidAt: new Date(now - 5 * 86400000) },
    { transactionId: 'PAY-1003', invoiceNumber: 'INV-2026-003', restaurantId: restSpice._id, restaurantName: 'Spice Garden', ownerName: ownerSpice.name, ownerEmail: ownerSpice.email, planName: 'Standard', billingCycle: 'Monthly', amountPaise: 95000, gstPaise: 17100, method: 'Razorpay', status: 'Failed', gatewayVerified: false, paidAmountPaise: 0, paidAt: new Date(now - 3 * 86400000) },
    { transactionId: 'PAY-1004', invoiceNumber: 'INV-2026-004', restaurantId: restABC._id, restaurantName: 'ABC Bistro', ownerName: ownerABC.name, ownerEmail: ownerABC.email, planName: 'Smooth', billingCycle: 'Monthly', amountPaise: 170000, gstPaise: 30600, method: 'NetBanking', status: 'Pending', gatewayVerified: false, paidAmountPaise: 0, paidAt: new Date(now - 1 * 86400000) },
  ];
  for (const pay of paySeeds) {
    await PlatformPayment.findOneAndUpdate({ transactionId: pay.transactionId }, pay, { upsert: true, new: true });
  }

  const tktSeeds = [
    { ticketNumber: 'TKT-201', restaurantId: restABC._id, restaurantName: 'ABC Bistro', ownerName: ownerABC.name, ownerEmail: ownerABC.email, category: 'QR & Menu', subject: 'QR Menu not printing on thermal', description: 'Table T05 QR PDF shows blank margin on Chrome print.', priority: 'High', status: 'Open', assignedAgent: 'Priya Support', slaHours: 12, messages: [{ from: 'ABC Owner', text: 'Table T05 QR PDF is blank.' }] },
    { ticketNumber: 'TKT-202', restaurantId: restEFG._id, restaurantName: 'EFG Kitchen', ownerName: ownerEFG.name, ownerEmail: ownerEFG.email, category: 'Branches & Limits', subject: 'Need extra branch limit for Indiranagar', description: 'Please enable 6th branch on Booster plan.', priority: 'Medium', status: 'In Progress', assignedAgent: 'Platform Ops', slaHours: 24, messages: [{ from: 'EFG Owner', text: 'Please enable extra branch limit.' }] },
  ];
  for (const tkt of tktSeeds) {
    await SupportTicket.findOneAndUpdate({ ticketNumber: tkt.ticketNumber }, tkt, { upsert: true, new: true });
  }

  const faqSeeds = [
    { category: 'QR & Menu', question: 'How to print Table QR codes cleanly?', answer: 'Go to QR Codes -> select A5/Thermal preset -> enable Print Background Graphics in browser dialog.', isSavedResponse: true },
    { category: 'Billing', question: 'How is GST 5% / 18% calculated on bills?', answer: 'Configure default GST basis points under Settings -> Tax & GST Settings; all POS invoices auto-calculate CGST + SGST.', isSavedResponse: true },
  ];
  for (const fq of faqSeeds) {
    await SupportFaq.findOneAndUpdate({ question: fq.question }, fq, { upsert: true, new: true });
  }

  const intSeeds = [
    { key: 'razorpay', name: 'Razorpay Gateway', category: 'Payment', mode: 'Test', enabled: true, status: 'Connected', apiKeyEncrypted: encryptSecret('rzp_test_demo1234'), apiKeyMasked: 'rzp_****1234', webhookUrl: 'https://api.rms.local/webhooks/razorpay', usageCount: 42 },
    { key: 'stripe', name: 'Stripe Billing', category: 'Payment', mode: 'Test', enabled: true, status: 'Connected', apiKeyEncrypted: encryptSecret('sk_test_demo9876'), apiKeyMasked: 'sk_t****9876', webhookUrl: 'https://api.rms.local/webhooks/stripe', usageCount: 18 },
    { key: 'smtp', name: 'SendGrid SMTP', category: 'Communication', mode: 'Live', enabled: true, status: 'Connected', apiKeyMasked: 'sg_l****5544', webhookUrl: 'smtp.sendgrid.net', usageCount: 190 },
    { key: 'whatsapp', name: 'WhatsApp Business API', category: 'Communication', mode: 'Test', enabled: false, status: 'Disconnected', apiKeyMasked: '', webhookUrl: 'https://graph.facebook.com/v19.0', usageCount: 0 },
    { key: 'gmaps', name: 'Google Maps Places', category: 'Maps & Analytics', mode: 'Live', enabled: true, status: 'Connected', apiKeyMasked: 'AIza****8811', webhookUrl: '', usageCount: 312 },
  ];
  for (const ig of intSeeds) {
    await PlatformIntegration.findOneAndUpdate({ key: ig.key }, ig, { upsert: true, new: true });
  }

  const appSeeds = [
    { slug: 'app-owner', name: 'Owner & Manager Portal', category: 'Analytics', description: 'Complete restaurant floor, POS, KDS & analytics cockpit.', logo: 'OM', version: 'v2.4.0', isFree: true, featured: true, popular: true, status: 'Live', installsCount: 142, activeUsers: 380 },
    { slug: 'app-qr-order', name: 'QR Digital Menu & Ordering', category: 'Online Ordering', description: 'Scan-to-order table menu synchronized live with KDS.', logo: 'QR', version: 'v2.4.0', isFree: true, featured: true, popular: true, status: 'Live', installsCount: 128, activeUsers: 940 },
    { slug: 'ext-wa', name: 'WhatsApp Receipt & Alerts', category: 'Communication', description: 'Send automated GST receipts & booking confirmations on WhatsApp.', logo: 'WA', version: 'v1.2.0', pricePaise: 49900, isFree: false, featured: false, popular: true, status: 'Enabled', installsCount: 74, activeUsers: 190 },
    { slug: 'ext-loyalty', name: 'Guest CRM & Loyalty Engine', category: 'Customer Loyalty', description: 'Points, VIP tiers & festival coupon campaigns.', logo: 'CL', version: 'v1.5.0', isFree: true, featured: false, popular: false, status: 'Enabled', installsCount: 61, activeUsers: 115 },
  ];
  for (const ap of appSeeds) {
    await MarketplaceApp.findOneAndUpdate({ slug: ap.slug }, ap, { upsert: true, new: true });
  }

  const priyaSupport = await upsertUser('support.manager@xyz.com', 'Priya Support', { mfaEnabled: true, mfaSecret: '123456' });
  const arjunFinance = await upsertUser('finance.manager@xyz.com', 'Arjun Finance', { mfaEnabled: true, mfaSecret: '123456' });
  await Membership.findOneAndUpdate({ userId: priyaSupport._id, restaurantId: null }, { userId: priyaSupport._id, restaurantId: null, role: ROLES.SUPPORT_MANAGER, isActive: true }, { upsert: true, new: true });
  await Membership.findOneAndUpdate({ userId: arjunFinance._id, restaurantId: null }, { userId: arjunFinance._id, restaurantId: null, role: ROLES.FINANCE_MANAGER, isActive: true }, { upsert: true, new: true });

  const teamSeeds = [
    { userId: superAdmin._id, name: superAdmin.name, email: superAdmin.email, phone: '+91 98000 00001', department: 'Executive', role: ROLES.SUPER_ADMIN, isActive: true, mfaEnabled: true, attendanceStatus: 'Present', performanceScore: 100 },
    { userId: priyaSupport._id, name: priyaSupport.name, email: priyaSupport.email, phone: '+91 98000 00002', department: 'Customer Support', role: ROLES.SUPPORT_MANAGER, isActive: true, mfaEnabled: true, attendanceStatus: 'Present', performanceScore: 96 },
    { userId: arjunFinance._id, name: arjunFinance.name, email: arjunFinance.email, phone: '+91 98000 00003', department: 'Finance & Billing', role: ROLES.FINANCE_MANAGER, isActive: true, mfaEnabled: true, attendanceStatus: 'Remote', performanceScore: 98 },
  ];
  for (const tm of teamSeeds) {
    await PlatformTeamMember.findOneAndUpdate({ userId: tm.userId }, tm, { upsert: true, new: true });
  }

  await ContactInquiry.findOneAndUpdate(
    { email: 'rohan@bistro.in' },
    { name: 'Rohan Mehta', email: 'rohan@bistro.in', phone: '+91 98111 22334', restaurantName: 'Mehta Fine Dine', subject: 'Pricing and plans', message: 'Interested in Booster plan for 8 branches.', status: 'New', assignedTo: 'Unassigned' },
    { upsert: true, new: true }
  );
  await ContactInquiry.findOneAndUpdate(
    { email: 'neha@cafe.in' },
    { name: 'Neha Kapoor', email: 'neha@cafe.in', phone: '+91 98222 33445', restaurantName: 'Mocha Roasters', subject: 'POS Integration', message: 'Need custom POS hardware printer setup.', status: 'Responded', assignedTo: 'Priya Support' },
    { upsert: true, new: true }
  );

  await PlatformFeedback.findOneAndUpdate(
    { userName: 'ABC Owner', restaurantName: 'ABC Bistro' },
    { userName: 'ABC Owner', email: ownerABC.email, restaurantName: 'ABC Bistro', category: 'Feature Request', rating: 5, comment: '2D Floor Designer is super smooth! Would love thermal kitchen buzzer sound options.', status: 'New' },
    { upsert: true, new: true }
  );
  await PlatformFeedback.findOneAndUpdate(
    { userName: 'EFG Owner', restaurantName: 'EFG Kitchen' },
    { userName: 'EFG Owner', email: ownerEFG.email, restaurantName: 'EFG Kitchen', category: 'Bug Report', rating: 4, comment: 'CSV export takes 2 seconds on large booking lists.', status: 'Reviewed', reply: 'Thanks! Optimizing server pagination now.' },
    { upsert: true, new: true }
  );

  const defaultFeatureMatrix = [
    { key: 'floor-2d', name: '2D Floor Designer & Live Table Board', plans: { standard: true, smooth: true, booster: true } },
    { key: 'bookings', name: 'Table Reservations & Calendar Holds', plans: { standard: true, smooth: true, booster: true } },
    { key: 'billing-gst', name: 'Billing, GST Invoices & Split Payments', plans: { standard: true, smooth: true, booster: true } },
    { key: 'menu-basic', name: 'Digital Menu, Variants & Add-ons', plans: { standard: true, smooth: true, booster: true } },
    { key: 'staff-rbac', name: 'Staff, Attendance & Role Permissions', plans: { standard: true, smooth: true, booster: true } },
    { key: 'qr-ordering', name: 'Table QR Codes & Self-Ordering', plans: { standard: false, smooth: true, booster: true } },
    { key: 'kds-sync', name: 'Kitchen Display System (KDS Live Sync)', plans: { standard: false, smooth: true, booster: true } },
    { key: 'multi-branch', name: 'Multi-Branch Management & Switching', plans: { standard: false, smooth: true, booster: true } },
    { key: 'inventory', name: 'Inventory, Suppliers & Auto Recipe Deduct', plans: { standard: false, smooth: true, booster: true } },
    { key: 'crm-offers', name: 'Customers, Offers, Coupons & Loyalty', plans: { standard: false, smooth: true, booster: true } },
    { key: 'full-reports', name: 'Full Profit & Loss Reports + Excel/PDF Export', plans: { standard: false, smooth: true, booster: true } },
    { key: 'custom-api', name: 'Custom Webhooks, Dedicated Onboarding & 24x7 SLA', plans: { standard: false, smooth: false, booster: true } },
  ];

  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { key: 'global', cuisines: ['Indian', 'Italian', 'Chinese', 'Continental', 'Cafe'], categories: ['Fine Dining', 'Casual Dining', 'Fast Casual', 'Cafe'], maintenanceMode: false, platformNotice: '', defaultTrialDays: 14, gstPercent: 18, featureMatrix: defaultFeatureMatrix },
    { upsert: true, new: true }
  );

  const couponSeeds = [
    { code: 'ALL99', discountValue: 200, discountType: '₹', plansLabel: 'All plans', applicablePlans: [], validTill: '', isActive: true },
    { code: 'WELCOME15', discountValue: 15, discountType: '%', plansLabel: 'Smooth, Booster', applicablePlans: ['Smooth', 'Booster'], validTill: '2027-03-31', isActive: true },
    { code: 'LAUNCH500', discountValue: 500, discountType: '₹', plansLabel: 'Booster', applicablePlans: ['Booster'], validTill: '2027-01-31', isActive: false },
  ];
  for (const cp of couponSeeds) {
    await PlatformCoupon.findOneAndUpdate({ code: cp.code }, cp, { upsert: true, new: true });
  }

  if ((await AuditLog.countDocuments()) === 0) {
    await AuditLog.create([
      { actorId: superAdmin._id, actorName: superAdmin.name, actorRole: ROLES.SUPER_ADMIN, action: 'platform.seed', moduleName: 'Platform', targetType: 'System', targetId: 'seed', description: 'Initialized platform catalog & plans' },
      { actorId: superAdmin._id, actorName: superAdmin.name, actorRole: ROLES.SUPER_ADMIN, restaurantId: restABC._id, action: 'tenant.published', moduleName: 'Restaurants', targetType: 'Restaurant', targetId: String(restABC._id), description: 'Verified and published ABC Bistro' },
    ]);
  }

  console.log('Seed completed: ABC (2 floors, 16 tables, 10 items) | EFG (1 floor, 8 tables, 10 items) | 2 rules, 10 bookings.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
