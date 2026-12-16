import express from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLES } from '@restaurant-ms/shared';
import { Restaurant } from '../models/restaurant.model.js';
import { Branch } from '../models/branch.model.js';
import { Booking } from '../models/booking.model.js';
import { Order, Notification } from '../models/operations.model.js';
import { StaffProfile } from '../models/staff.model.js';
import { User, Membership } from '../models/auth.model.js';
import {
  AuditLog,
  PlatformPlan,
  Subscription,
  PlatformPayment,
  SupportTicket,
  PlatformFeedback,
  ContactInquiry,
  PlatformSetting,
  PlatformCoupon,
} from '../models/admin.model.js';
import { logAdminActivity, notifyRestaurantOwner, computeDaysLeft, nextCode } from '../utils/adminHelpers.js';
import adminOpsRoutes from './adminOps.routes.js';

const router = express.Router();

// ==========================================
// MODULE 1: OVERVIEW, KPIs, GLOBAL SEARCH & NOTIFICATIONS
// ==========================================
router.get('/kpis', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_OVERVIEW), async (_req, res, next) => {
  try {
    const [
      total, published, pending, rejected, suspended, archived,
      branches, bookings, orders,
      activeTrials, expiredTrials, convertedTrials, expiringSoonTrials,
      paidPayments, pendingPayments, failedPayments,
      openTickets, recentRestaurants, recentPayments, recentLogs, plans, subscriptions,
    ] = await Promise.all([
      Restaurant.countDocuments({ isArchived: { $ne: true } }),
      Restaurant.countDocuments({ status: 'Published', isArchived: { $ne: true } }),
      Restaurant.countDocuments({ status: 'Pending Review', isArchived: { $ne: true } }),
      Restaurant.countDocuments({ status: 'Rejected' }),
      Restaurant.countDocuments({ status: 'Suspended' }),
      Restaurant.countDocuments({ isArchived: true }),
      Branch.countDocuments(),
      Booking.countDocuments(),
      Order.countDocuments(),
      Subscription.countDocuments({ status: { $in: ['Trial', 'Expiring Soon'] } }),
      Subscription.countDocuments({ status: 'Expired' }),
      Subscription.countDocuments({ status: { $in: ['Converted', 'Active'] } }),
      Subscription.countDocuments({ status: 'Expiring Soon' }),
      PlatformPayment.find({ status: 'Paid' }).lean(),
      PlatformPayment.countDocuments({ status: 'Pending' }),
      PlatformPayment.countDocuments({ status: 'Failed' }),
      SupportTicket.countDocuments({ status: { $in: ['New', 'Open', 'In Progress'] } }),
      Restaurant.find().sort({ createdAt: -1 }).limit(5).lean(),
      PlatformPayment.find().sort({ createdAt: -1 }).limit(5).lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(6).lean(),
      PlatformPlan.find({ isArchived: { $ne: true } }).lean(),
      Subscription.find().lean(),
    ]);

    const totalRevenuePaise = paidPayments.reduce((s, p) => s + Number(p.amountPaise || 0), 0);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const mrrPaise = paidPayments
      .filter((p) => new Date(p.paidAt || p.createdAt) >= monthStart)
      .reduce((s, p) => s + Number(p.amountPaise || 0), 0);

    const totalTrialsAll = activeTrials + expiredTrials + convertedTrials;
    const trialConversionRate = totalTrialsAll > 0 ? Math.round((convertedTrials / totalTrialsAll) * 100) : 0;

    // Plan distribution from Restaurants + Subscriptions
    const planDist = plans.map((p) => ({
      name: p.name,
      count: subscriptions.filter((s) => s.planName === p.name && s.status !== 'Cancelled').length,
    }));

    // 6-month trend buckets computed from existing timestamps
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextM = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const label = d.toLocaleString('en-US', { month: 'short' });
      const rev = paidPayments
        .filter((p) => { const t = new Date(p.paidAt || p.createdAt); return t >= d && t < nextM; })
        .reduce((s, p) => s + Math.round(Number(p.amountPaise || 0) / 100), 0);
      const subs = subscriptions.filter((s) => { const t = new Date(s.createdAt || s.startDate); return t >= d && t < nextM; }).length;
      months.push({ label, revenueInr: rev, subscriptions: subs });
    }

    res.json({
      kpis: {
        total, published, pending, rejected, suspended, archived,
        branches, bookings, orders,
        activeSubscriptions: convertedTrials,
        activeTrials,
        expiringSoonTrials,
        expiredSubscriptions: expiredTrials,
        totalRevenueInr: Math.round(totalRevenuePaise / 100),
        mrrInr: Math.round(mrrPaise / 100),
        pendingPayments,
        failedPayments,
        openTickets,
        trialConversionRate,
      },
      analytics: { planDist, months, recentRestaurants, recentPayments, recentLogs },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/notifications', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_OVERVIEW), async (_req, res, next) => {
  try {
    const [pendingApps, expiringTrials, failedPayments, openTickets, newContacts, newFeedback] = await Promise.all([
      Restaurant.find({ status: 'Pending Review' }).select('name createdAt').limit(4).lean(),
      Subscription.find({ status: 'Expiring Soon' }).select('restaurantName endDate').limit(4).lean(),
      PlatformPayment.find({ status: 'Failed' }).select('restaurantName amountPaise createdAt').limit(4).lean(),
      SupportTicket.find({ status: { $in: ['New', 'Open'] }, priority: { $in: ['High', 'Urgent'] } }).select('ticketNumber subject restaurantName').limit(4).lean(),
      ContactInquiry.find({ status: 'New' }).select('name subject createdAt').limit(3).lean(),
      PlatformFeedback.find({ status: 'New' }).select('restaurantName rating comment').limit(3).lean(),
    ]);
    const items = [
      ...pendingApps.map((r) => ({ id: `app-${r._id}`, type: 'Restaurant', title: `${r.name} awaiting approval`, link: '/admin/applications', time: r.createdAt })),
      ...expiringTrials.map((t) => ({ id: `tr-${t._id}`, type: 'Trial', title: `${t.restaurantName} trial expiring soon`, link: '/admin/trials', time: t.endDate })),
      ...failedPayments.map((p) => ({ id: `pay-${p._id}`, type: 'Payment', title: `Payment failed for ${p.restaurantName} (₹${Math.round(p.amountPaise / 100)})`, link: '/admin/payments', time: p.createdAt })),
      ...openTickets.map((k) => ({ id: `tkt-${k._id}`, type: 'Support', title: `${k.ticketNumber}: ${k.subject}`, link: '/admin/support', time: new Date() })),
      ...newContacts.map((c) => ({ id: `cnt-${c._id}`, type: 'Contact', title: `New inquiry from ${c.name}`, link: '/admin/contact', time: c.createdAt })),
      ...newFeedback.map((f) => ({ id: `fb-${f._id}`, type: 'Feedback', title: `${f.restaurantName} rated ★${f.rating}`, link: '/admin/feedback', time: new Date() })),
    ];
    res.json({ notifications: items, count: items.length });
  } catch (err) {
    next(err);
  }
});

router.get('/global-search', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_OVERVIEW), async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ results: [] });
    const rx = { $regex: q, $options: 'i' };
    const [restaurants, payments, tickets, plans] = await Promise.all([
      Restaurant.find({ $or: [{ name: rx }, { slug: rx }, { 'contact.email': rx }] }).limit(5).lean(),
      PlatformPayment.find({ $or: [{ transactionId: rx }, { restaurantName: rx }, { invoiceNumber: rx }] }).limit(5).lean(),
      SupportTicket.find({ $or: [{ ticketNumber: rx }, { subject: rx }, { restaurantName: rx }] }).limit(5).lean(),
      PlatformPlan.find({ name: rx }).limit(3).lean(),
    ]);
    const results = [
      ...restaurants.map((r) => ({ id: r._id, group: 'Restaurants', title: r.name, sub: r.status, path: '/admin/applications' })),
      ...payments.map((p) => ({ id: p._id, group: 'Payments', title: `${p.transactionId} • ${p.restaurantName}`, sub: p.status, path: '/admin/payments' })),
      ...tickets.map((t) => ({ id: t._id, group: 'Support', title: `${t.ticketNumber}: ${t.subject}`, sub: t.status, path: '/admin/support' })),
      ...plans.map((p) => ({ id: p._id, group: 'Plans', title: p.name, sub: `₹${p.monthlyPrice}/mo`, path: '/admin/plans' })),
    ];
    res.json({ results });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 2: RESTAURANTS MANAGEMENT & LIFECYCLE
// ==========================================
router.get('/applications', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_RESTAURANTS), async (req, res, next) => {
  try {
    const { status, plan, q, dateFrom, dateTo, archived } = req.query;
    const filter = archived === 'true' ? { isArchived: true } : { isArchived: { $ne: true } };
    if (status && status !== 'All') {
      if (status === 'Archived') delete filter.isArchived, filter.isArchived = true;
      else filter.status = status === 'Approved' ? 'Published' : status;
    }
    if (plan && plan !== 'All') filter.currentPlanName = plan;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ name: rx }, { slug: rx }, { 'contact.email': rx }, { 'address.city': rx }];
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(`${dateTo}T23:59:59.999Z`);
    }

    const [restaurants, branches, owners, subs] = await Promise.all([
      Restaurant.find(filter).sort({ createdAt: -1 }).lean(),
      Branch.find().lean(),
      User.find().select('name email mobile').lean(),
      Subscription.find().lean(),
    ]);
    const ownerMap = Object.fromEntries(owners.map((u) => [String(u._id), u]));
    const subMap = Object.fromEntries(subs.map((s) => [String(s.restaurantId), s]));

    const enriched = restaurants.map((r) => {
      const rBranches = branches.filter((b) => String(b.restaurantId) === String(r._id));
      const owner = ownerMap[String(r.ownerId)] || {};
      const sub = subMap[String(r._id)];
      return {
        ...r,
        ownerName: owner.name || 'Restaurant Owner',
        ownerEmail: owner.email || r.contact?.email || '',
        ownerPhone: owner.mobile || r.contact?.phone || '',
        branchCount: rBranches.length,
        currentPlanName: sub?.planName || r.currentPlanName || 'Standard',
        subscriptionExpiry: sub?.endDate || r.subscriptionExpiresAt || null,
        subscriptionStatus: sub?.status || r.subscriptionStatus || 'Active',
      };
    });

    res.json({ applications: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/applications', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_RESTAURANTS), async (req, res, next) => {
  try {
    const { name, ownerName, ownerEmail, ownerPhone, city, restaurantType, cuisines, planName, status } = req.body;
    if (!name?.trim() || !ownerEmail?.trim()) return res.status(400).json({ error: 'Restaurant name and owner email required' });
    const cleanEmail = ownerEmail.trim().toLowerCase();
    let owner = await User.findOne({ email: cleanEmail });
    if (!owner) {
      const passwordHash = await bcrypt.hash('Demo@1234', 12);
      owner = await User.create({ name: ownerName?.trim() || `${name.trim()} Owner`, email: cleanEmail, mobile: ownerPhone || '', passwordHash, emailVerified: true, isActive: true });
    }
    const baseSlug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = `${baseSlug}-${String(Date.now()).slice(-4)}`;
    const restaurant = await Restaurant.create({
      name: name.trim(),
      slug,
      restaurantType: restaurantType || 'Casual Dining',
      cuisines: Array.isArray(cuisines) ? cuisines : String(cuisines || 'Indian').split(',').map((s) => s.trim()).filter(Boolean),
      contact: { email: cleanEmail, phone: ownerPhone || '' },
      address: { city: city || 'Bengaluru' },
      status: status || 'Published',
      currentPlanName: planName || 'Smooth',
      subscriptionStatus: 'Trial',
      subscriptionExpiresAt: new Date(Date.now() + 14 * 86400000),
      ownerId: owner._id,
    });
    await Membership.findOneAndUpdate(
      { userId: owner._id, restaurantId: restaurant._id },
      { userId: owner._id, restaurantId: restaurant._id, role: ROLES.OWNER, isActive: true },
      { upsert: true, new: true }
    );
    await Branch.create({
      restaurantId: restaurant._id,
      name: `${restaurant.name} Main`,
      slug: 'main',
      address: req.body.address || `${city || 'Main'} Center`,
      city: city || 'Bengaluru',
      area: city || 'Central',
    });
    await Subscription.create({
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      ownerName: owner.name,
      ownerEmail: owner.email,
      planName: planName || 'Smooth',
      billingCycle: 'Trial',
      status: 'Trial',
      endDate: new Date(Date.now() + 14 * 86400000),
    });
    await logAdminActivity({ req, action: 'tenant.create', moduleName: 'Restaurants', targetType: 'Restaurant', targetId: restaurant._id, restaurantId: restaurant._id, description: `Created restaurant ${restaurant.name}` });
    res.status(201).json({ restaurant });
  } catch (err) {
    next(err);
  }
});

router.get('/applications/:id/details', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_RESTAURANTS), async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).lean();
    if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
    const [owner, branches, staff, ordersCount, bookingsCount, payments, subscriptions, logs] = await Promise.all([
      User.findById(restaurant.ownerId).select('name email mobile createdAt').lean(),
      Branch.find({ restaurantId: restaurant._id }).lean(),
      StaffProfile.find({ restaurantId: restaurant._id }).lean(),
      Order.countDocuments({ restaurantId: restaurant._id }),
      Booking.countDocuments({ restaurantId: restaurant._id }),
      PlatformPayment.find({ restaurantId: restaurant._id }).sort({ createdAt: -1 }).lean(),
      Subscription.find({ restaurantId: restaurant._id }).sort({ createdAt: -1 }).lean(),
      AuditLog.find({ restaurantId: restaurant._id }).sort({ createdAt: -1 }).limit(15).lean(),
    ]);
    const orders = await Order.find({ restaurantId: restaurant._id }).sort({ createdAt: -1 }).limit(10).lean();
    res.json({ restaurant, owner, branches, staff, ordersCount, bookingsCount, orders, payments, subscriptions, logs });
  } catch (err) {
    next(err);
  }
});

router.patch('/applications/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_RESTAURANTS), async (req, res, next) => {
  try {
    const existing = await Restaurant.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Restaurant not found' });
    const { name, restaurantType, cuisines, phone, email, city, status, isArchived, reviewNotes } = req.body;
    if (name) existing.name = name.trim();
    if (restaurantType) existing.restaurantType = restaurantType;
    if (cuisines) existing.cuisines = Array.isArray(cuisines) ? cuisines : String(cuisines).split(',').map((s) => s.trim()).filter(Boolean);
    if (phone !== undefined) existing.contact.phone = phone;
    if (email !== undefined) existing.contact.email = email;
    if (city !== undefined) existing.address.city = city;
    if (status) existing.status = status;
    if (isArchived !== undefined) existing.isArchived = Boolean(isArchived);
    if (reviewNotes !== undefined) existing.reviewNotes = reviewNotes;
    await existing.save();
    await logAdminActivity({ req, action: 'tenant.update', moduleName: 'Restaurants', targetType: 'Restaurant', targetId: existing._id, restaurantId: existing._id, description: `Updated restaurant ${existing.name}` });
    res.json({ restaurant: existing });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/review', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TENANT_REVIEW), async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    if (status === 'Rejected' && !reason?.trim()) return res.status(400).json({ error: 'Reason required for rejection' });
    const existing = await Restaurant.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ error: 'Restaurant not found' });
    const nextStatus = status === 'Approved' ? 'Published' : status;
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { status: nextStatus, ...(reason ? { reviewNotes: reason } : {}) },
      { new: true }
    );
    await notifyRestaurantOwner({
      restaurantId: restaurant._id,
      title: `Restaurant Status: ${nextStatus}`,
      message: reason ? `${restaurant.name} marked ${nextStatus}. Note: ${reason}` : `${restaurant.name} has been marked ${nextStatus}.`,
      link: '/owner/settings',
    });
    await logAdminActivity({
      req,
      action: `tenant.${nextStatus.toLowerCase().replace(/\s+/g, '_')}`,
      moduleName: 'Restaurants',
      targetType: 'Restaurant',
      targetId: req.params.id,
      restaurantId: restaurant._id,
      previousValue: { status: existing.status },
      updatedValue: { status: nextStatus },
      description: `${restaurant.name} -> ${nextStatus}`,
      metadata: { status, reason },
    });
    res.json({ restaurant });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/bulk', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TENANT_REVIEW), async (req, res, next) => {
  try {
    const { ids, action } = req.body;
    if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'Select at least one restaurant' });
    const update = action === 'Archive' ? { isArchived: true } : action === 'Activate' ? { status: 'Published', isArchived: false } : { status: action };
    await Restaurant.updateMany({ _id: { $in: ids } }, update);
    await logAdminActivity({ req, action: 'tenant.bulk_action', moduleName: 'Restaurants', targetType: 'Restaurant', targetId: ids.join(','), description: `Bulk ${action} on ${ids.length} restaurants` });
    res.json({ ok: true, updated: ids.length });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/notify', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_RESTAURANTS), async (req, res, next) => {
  try {
    const { title, message } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: 'Message required' });
    const n = await notifyRestaurantOwner({ restaurantId: req.params.id, title: title || 'Platform Announcement', message: message.trim() });
    await logAdminActivity({ req, action: 'tenant.notify', moduleName: 'Restaurants', targetType: 'Notification', targetId: n?._id || req.params.id, restaurantId: req.params.id, description: `Sent notification: ${title || message.slice(0, 40)}` });
    res.json({ ok: true, notification: n });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/impersonate', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_RESTAURANTS), async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).lean();
    await logAdminActivity({ req, action: 'tenant.impersonate', moduleName: 'Restaurants', targetType: 'Restaurant', targetId: req.params.id, restaurantId: req.params.id, description: `Admin accessed tenant console for ${restaurant?.name || req.params.id}` });
    res.json({ ok: true, message: `Impersonation audit logged for ${restaurant?.name || req.params.id}`, restaurant });
  } catch (err) {
    next(err);
  }
});

router.patch('/applications/:id/plan', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    const { plan, billingCycle = 'Monthly' } = req.body;
    const planDoc = await PlatformPlan.findOne({ name: plan }).lean();
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      {
        currentPlanName: plan,
        subscriptionStatus: 'Active',
        maxBranches: planDoc?.maxBranches || 5,
        subscriptionExpiresAt: new Date(Date.now() + (billingCycle === 'Yearly' ? 365 : 30) * 86400000),
      },
      { new: true }
    );
    await Subscription.findOneAndUpdate(
      { restaurantId: req.params.id },
      {
        restaurantId: req.params.id,
        restaurantName: restaurant?.name || 'Partner Restaurant',
        planId: planDoc?._id || null,
        planName: plan,
        billingCycle,
        status: 'Active',
        endDate: new Date(Date.now() + (billingCycle === 'Yearly' ? 365 : 30) * 86400000),
      },
      { upsert: true, new: true }
    );
    await notifyRestaurantOwner({ restaurantId: req.params.id, title: `Plan Updated to ${plan}`, message: `Your subscription plan is now ${plan} (${billingCycle}).`, link: '/owner/settings' });
    await logAdminActivity({ req, action: 'tenant.plan_change', moduleName: 'Plans', targetType: 'Restaurant', targetId: req.params.id, restaurantId: req.params.id, updatedValue: { plan, billingCycle }, description: `Assigned ${plan} plan` });
    res.json({ ok: true, plan, restaurant });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 3: TRIALS & SUBSCRIPTIONS
// ==========================================
router.get('/trials', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TRIALS), async (req, res, next) => {
  try {
    const { status, q } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ restaurantName: rx }, { ownerEmail: rx }, { planName: rx }];
    }
    const [trials, all, setting] = await Promise.all([
      Subscription.find(filter).sort({ createdAt: -1 }).lean(),
      Subscription.find().lean(),
      PlatformSetting.findOne({ key: 'global' }).lean(),
    ]);
    const enriched = trials.map((t) => ({ ...t, daysLeft: computeDaysLeft(t.endDate) }));
    const totalCount = all.length || 1;
    const converted = all.filter((t) => t.status === 'Converted' || t.status === 'Active').length;
    const expired = all.filter((t) => t.status === 'Expired').length;
    const analytics = {
      totalTrials: all.length,
      conversionRate: Math.round((converted / totalCount) * 100),
      expiryRate: Math.round((expired / totalCount) * 100),
      popularPlan: all[0]?.planName || 'Smooth',
    };
    res.json({ trials: enriched, analytics, trialPackageConfig: setting?.trialPackageConfig || null });
  } catch (err) {
    next(err);
  }
});

router.put('/trials/package-config', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TRIALS), async (req, res, next) => {
  try {
    const { durationDays = 14, maxUsers = 5, graceDays = 7, modules = [] } = req.body;
    const config = {
      durationDays: Number(durationDays || 14),
      maxUsers: Number(maxUsers || 5),
      graceDays: Number(graceDays || 7),
      modules: Array.isArray(modules) ? modules : [],
    };
    await PlatformSetting.findOneAndUpdate(
      { key: 'global' },
      { trialPackageConfig: config, defaultTrialDays: config.durationDays },
      { upsert: true, new: true }
    );
    await logAdminActivity({ req, action: 'trial.package_update', moduleName: 'Trials', targetType: 'PlatformSetting', targetId: 'trialPackageConfig', updatedValue: config, description: `Updated default Trial Package (${config.durationDays}d, ${config.maxUsers} users, ${config.graceDays}d grace)` });
    res.json({ trialPackageConfig: config });
  } catch (err) {
    next(err);
  }
});

router.post('/trials', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TRIALS), async (req, res, next) => {
  try {
    const { restaurantId, restaurantName, ownerEmail, planName, days = 14, maxBranches = 2, maxStaff = 15 } = req.body;
    if (!restaurantName?.trim()) return res.status(400).json({ error: 'Restaurant name required' });
    const rest = restaurantId ? await Restaurant.findById(restaurantId).lean() : await Restaurant.findOne({ name: restaurantName.trim() }).lean();
    const endDate = new Date(Date.now() + Number(days) * 86400000);
    const trial = await Subscription.create({
      restaurantId: rest?._id || null,
      restaurantName: rest?.name || restaurantName.trim(),
      ownerEmail: ownerEmail || rest?.contact?.email || '',
      planName: planName || 'Smooth',
      billingCycle: 'Trial',
      status: Number(days) <= 3 ? 'Expiring Soon' : 'Trial',
      startDate: new Date(),
      endDate,
      featureLimits: { maxBranches: Number(maxBranches), maxStaff: Number(maxStaff), maxOrders: 2000 },
    });
    if (rest?._id) {
      await Restaurant.findByIdAndUpdate(rest._id, { currentPlanName: trial.planName, subscriptionStatus: 'Trial', subscriptionExpiresAt: endDate });
    }
    await logAdminActivity({ req, action: 'trial.create', moduleName: 'Trials', targetType: 'Subscription', targetId: trial._id, restaurantId: trial.restaurantId, description: `Started ${days}-day ${trial.planName} trial for ${trial.restaurantName}` });
    res.status(201).json({ trial: { ...trial.toObject(), daysLeft: computeDaysLeft(trial.endDate) } });
  } catch (err) {
    next(err);
  }
});

router.post('/trials/:id/extend', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TRIALS), async (req, res, next) => {
  try {
    const days = Number(req.body.days || 7);
    const trial = await Subscription.findById(req.params.id);
    if (!trial) return res.status(404).json({ error: 'Trial not found' });
    const base = Math.max(Date.now(), new Date(trial.endDate).getTime());
    trial.endDate = new Date(base + days * 86400000);
    trial.status = 'Trial';
    trial.isExtended = true;
    trial.extendedDays = (trial.extendedDays || 0) + days;
    trial.extensionRequests.forEach((er) => { if (er.status === 'Pending') er.status = 'Approved'; });
    await trial.save();
    if (trial.restaurantId) {
      await Restaurant.findByIdAndUpdate(trial.restaurantId, { subscriptionStatus: 'Trial', subscriptionExpiresAt: trial.endDate });
      await notifyRestaurantOwner({ restaurantId: trial.restaurantId, title: 'Trial Extended', message: `Your trial has been extended by ${days} days.` });
    }
    await logAdminActivity({ req, action: 'trial.extend', moduleName: 'Trials', targetType: 'Subscription', targetId: trial._id, restaurantId: trial.restaurantId, description: `Extended trial for ${trial.restaurantName} by ${days} days` });
    res.json({ trial: { ...trial.toObject(), daysLeft: computeDaysLeft(trial.endDate) } });
  } catch (err) {
    next(err);
  }
});

router.post('/trials/:id/convert', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TRIALS), async (req, res, next) => {
  try {
    const { planName, billingCycle = 'Monthly', paymentMethod = 'Razorpay UPI' } = req.body;
    const trial = await Subscription.findById(req.params.id);
    if (!trial) return res.status(404).json({ error: 'Trial not found' });
    const targetPlan = planName || trial.planName || 'Smooth';
    const planDoc = await PlatformPlan.findOne({ name: targetPlan }).lean();
    const basePrice = billingCycle === 'Yearly' ? Number(planDoc?.yearlyPrice || 20000) : Number(planDoc?.monthlyPrice || 2000);
    const amountPaise = Math.round(basePrice * 100);
    const gstPaise = Math.round(amountPaise * 0.18);

    trial.planName = targetPlan;
    trial.billingCycle = billingCycle;
    trial.status = 'Converted';
    trial.endDate = new Date(Date.now() + (billingCycle === 'Yearly' ? 365 : 30) * 86400000);
    trial.amountPaise = amountPaise;
    await trial.save();

    if (trial.restaurantId) {
      await Restaurant.findByIdAndUpdate(trial.restaurantId, {
        currentPlanName: targetPlan,
        subscriptionStatus: 'Active',
        subscriptionExpiresAt: trial.endDate,
      });
      await notifyRestaurantOwner({ restaurantId: trial.restaurantId, title: 'Subscription Activated', message: `${trial.restaurantName} converted to ${targetPlan} (${billingCycle}).`, link: '/owner/settings' });
    }

    const payment = await PlatformPayment.create({
      transactionId: nextCode('PAY'),
      invoiceNumber: nextCode('INV'),
      restaurantId: trial.restaurantId,
      restaurantName: trial.restaurantName,
      ownerName: trial.ownerName,
      ownerEmail: trial.ownerEmail,
      planName: targetPlan,
      billingCycle,
      amountPaise,
      gstPaise,
      method: paymentMethod,
      status: 'Paid',
      gatewayVerified: true,
      paidAmountPaise: amountPaise,
      paidAt: new Date(),
    });

    await logAdminActivity({ req, action: 'trial.convert', moduleName: 'Trials', targetType: 'Subscription', targetId: trial._id, restaurantId: trial.restaurantId, updatedValue: { planName: targetPlan, billingCycle, transactionId: payment.transactionId }, description: `Converted ${trial.restaurantName} trial to paid ${targetPlan}` });
    res.json({ trial, payment });
  } catch (err) {
    next(err);
  }
});

router.patch('/trials/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_TRIALS), async (req, res, next) => {
  try {
    const { status, planName, remind, maxBranches, maxStaff } = req.body;
    const trial = await Subscription.findById(req.params.id);
    if (!trial) return res.status(404).json({ error: 'Trial not found' });
    if (status) trial.status = status;
    if (planName) trial.planName = planName;
    if (maxBranches) trial.featureLimits.maxBranches = Number(maxBranches);
    if (maxStaff) trial.featureLimits.maxStaff = Number(maxStaff);
    if (remind) {
      trial.remindersSent += 1;
      if (trial.restaurantId) {
        await notifyRestaurantOwner({ restaurantId: trial.restaurantId, title: 'Trial Expiry Reminder', message: `Your ${trial.planName} trial ends on ${new Date(trial.endDate).toLocaleDateString()}.` });
      }
    }
    await trial.save();
    await logAdminActivity({ req, action: remind ? 'trial.remind' : 'trial.update', moduleName: 'Trials', targetType: 'Subscription', targetId: trial._id, restaurantId: trial.restaurantId, description: `${remind ? 'Sent expiry reminder to' : 'Updated'} ${trial.restaurantName}` });
    res.json({ trial: { ...trial.toObject(), daysLeft: computeDaysLeft(trial.endDate) } });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 4: PAYMENTS & BILLING
// ==========================================
router.get('/payments', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PAYMENTS), async (req, res, next) => {
  try {
    const { status, method, q, dateFrom, dateTo } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (method && method !== 'All') filter.method = method;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ transactionId: rx }, { invoiceNumber: rx }, { restaurantName: rx }, { ownerEmail: rx }];
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(`${dateTo}T23:59:59.999Z`);
    }
    const [payments, all] = await Promise.all([
      PlatformPayment.find(filter).sort({ createdAt: -1 }).lean(),
      PlatformPayment.find().lean(),
    ]);
    const stats = {
      paidInr: Math.round(all.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amountPaise, 0) / 100),
      gstInr: Math.round(all.filter((p) => p.status === 'Paid').reduce((s, p) => s + Number(p.gstPaise || 0), 0) / 100),
      pendingCount: all.filter((p) => p.status === 'Pending' || p.status === 'Partial').length,
      failedCount: all.filter((p) => p.status === 'Failed').length,
      refundedInr: Math.round(all.filter((p) => p.status === 'Refunded').reduce((s, p) => s + p.amountPaise, 0) / 100),
    };
    res.json({ payments, stats });
  } catch (err) {
    next(err);
  }
});

router.post('/payments', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PAYMENTS), async (req, res, next) => {
  try {
    const { restaurantId, restaurantName, ownerEmail, planName, amountInr, method, status, billingCycle, gatewayVerified } = req.body;
    if (!restaurantName?.trim() || !amountInr) return res.status(400).json({ error: 'Restaurant and amount required' });
    const amountPaise = Math.round(Number(amountInr) * 100);
    const gstPaise = Math.round(amountPaise * 0.18);
    // Security rule: Only mark Paid when verified or explicitly recorded as Manual payment.
    const nextStatus = status === 'Paid' && !gatewayVerified && method !== 'Manual Cash / NEFT' ? 'Pending' : (status || 'Paid');
    const rest = restaurantId ? await Restaurant.findById(restaurantId).lean() : await Restaurant.findOne({ name: restaurantName.trim() }).lean();

    const payment = await PlatformPayment.create({
      transactionId: nextCode('PAY'),
      invoiceNumber: nextCode('INV'),
      restaurantId: rest?._id || null,
      restaurantName: rest?.name || restaurantName.trim(),
      ownerEmail: ownerEmail || rest?.contact?.email || '',
      planName: planName || 'Smooth',
      billingCycle: billingCycle || 'Monthly',
      amountPaise,
      gstPaise,
      method: method || 'Manual Cash / NEFT',
      status: nextStatus,
      gatewayVerified: Boolean(gatewayVerified || method === 'Manual Cash / NEFT'),
      paidAmountPaise: nextStatus === 'Paid' ? amountPaise : 0,
      paidAt: new Date(),
    });
    if (nextStatus === 'Paid' && rest?._id) {
      await Restaurant.findByIdAndUpdate(rest._id, { currentPlanName: payment.planName, subscriptionStatus: 'Active' });
    }
    await logAdminActivity({ req, action: 'payment.create', moduleName: 'Payments', targetType: 'PlatformPayment', targetId: payment._id, restaurantId: payment.restaurantId, description: `Recorded ${payment.status} payment ${payment.transactionId} (₹${amountInr})` });
    res.status(201).json({ payment });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/verify', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PAYMENTS), async (req, res, next) => {
  try {
    const { gatewayRef } = req.body;
    if (!gatewayRef?.trim()) return res.status(400).json({ error: 'Gateway verification reference ID required' });
    const payment = await PlatformPayment.findById(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    payment.gatewayVerified = true;
    payment.gatewayRef = gatewayRef.trim();
    payment.status = 'Paid';
    payment.paidAmountPaise = payment.amountPaise;
    payment.paidAt = new Date();
    await payment.save();
    if (payment.restaurantId) {
      await Restaurant.findByIdAndUpdate(payment.restaurantId, { currentPlanName: payment.planName, subscriptionStatus: 'Active' });
      await notifyRestaurantOwner({ restaurantId: payment.restaurantId, category: 'Payment', title: `Payment Verified (${payment.invoiceNumber})`, message: `Payment ${payment.transactionId} verified and subscription activated.` });
    }
    await logAdminActivity({ req, action: 'payment.verify', moduleName: 'Payments', targetType: 'PlatformPayment', targetId: payment._id, restaurantId: payment.restaurantId, description: `Verified gateway payment ${payment.transactionId} (${gatewayRef})` });
    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/retry', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PAYMENTS), async (req, res, next) => {
  try {
    const payment = await PlatformPayment.findById(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    payment.status = 'Paid';
    payment.gatewayVerified = true;
    payment.gatewayRef = payment.gatewayRef || `RETRY-${Date.now()}`;
    payment.paidAmountPaise = payment.amountPaise;
    payment.paidAt = new Date();
    await payment.save();
    await logAdminActivity({ req, action: 'payment.retry', moduleName: 'Payments', targetType: 'PlatformPayment', targetId: payment._id, restaurantId: payment.restaurantId, description: `Retried and collected ${payment.transactionId}` });
    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/mark-paid', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PAYMENTS), async (req, res, next) => {
  try {
    const payment = await PlatformPayment.findById(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    payment.status = 'Paid';
    payment.gatewayVerified = true;
    payment.paidAmountPaise = payment.amountPaise;
    payment.paidAt = new Date();
    await payment.save();
    await logAdminActivity({ req, action: 'payment.mark_paid', moduleName: 'Payments', targetType: 'PlatformPayment', targetId: payment._id, restaurantId: payment.restaurantId, description: `Marked ${payment.transactionId} Paid` });
    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/refund', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PAYMENTS), async (req, res, next) => {
  try {
    const payment = await PlatformPayment.findById(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    payment.status = 'Refunded';
    payment.refundReason = req.body.reason || 'Admin initiated refund';
    await payment.save();
    if (payment.restaurantId) {
      await notifyRestaurantOwner({ restaurantId: payment.restaurantId, category: 'Payment', title: `Refund Processed (${payment.invoiceNumber})`, message: `₹${Math.round(payment.amountPaise / 100)} refunded. Reason: ${payment.refundReason}` });
    }
    await logAdminActivity({ req, action: 'payment.refund', moduleName: 'Payments', targetType: 'PlatformPayment', targetId: payment._id, restaurantId: payment.restaurantId, metadata: { reason: payment.refundReason }, description: `Refunded ${payment.transactionId}` });
    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 5: PLANS & SUBSCRIPTIONS
// ==========================================
router.get('/public-plans', async (_req, res, next) => {
  try {
    const [plans, setting] = await Promise.all([
      PlatformPlan.find({ visible: true, isArchived: { $ne: true } }).sort({ monthlyPrice: 1 }).lean(),
      PlatformSetting.findOne({ key: 'global' }).lean(),
    ]);
    res.json({ plans, featureMatrix: setting?.featureMatrix || [] });
  } catch (err) {
    next(err);
  }
});

router.get('/plans', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (_req, res, next) => {
  try {
    const [plans, subs, paid, setting, coupons] = await Promise.all([
      PlatformPlan.find({ isArchived: { $ne: true } }).sort({ monthlyPrice: 1 }).lean(),
      Subscription.find().lean(),
      PlatformPayment.find({ status: 'Paid' }).lean(),
      PlatformSetting.findOne({ key: 'global' }).lean(),
      PlatformCoupon.find().sort({ createdAt: -1 }).lean(),
    ]);
    const enriched = plans.map((p) => {
      const activeSubs = subs.filter((s) => s.planName === p.name && ['Active', 'Converted', 'Trial'].includes(s.status));
      const revInr = Math.round(paid.filter((pay) => pay.planName === p.name).reduce((s, pay) => s + pay.amountPaise, 0) / 100);
      return { ...p, id: p.slug, count: activeSubs.length, revenueInr: revInr };
    });
    res.json({ plans: enriched, subscriptions: subs, featureMatrix: setting?.featureMatrix || [], coupons });
  } catch (err) {
    next(err);
  }
});

router.post('/plans', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    const { name, description, monthlyPrice, yearlyPrice, trialDays, maxBranches, userLimit, maxOrders, menuLimit, storageLimitMb, supportLevel, unlimited, discount, discountType, mostPopular, visible, features } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Plan name required' });
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const plan = await PlatformPlan.create({
      slug: `${slug}-${String(Date.now()).slice(-3)}`,
      name: name.trim(),
      description: description || '',
      monthlyPrice: Number(monthlyPrice || 0),
      yearlyPrice: Number(yearlyPrice || Number(monthlyPrice || 0) * 10),
      trialDays: Number(trialDays ?? 14),
      maxBranches: Number(maxBranches || 1),
      userLimit: Number(userLimit || 5),
      maxOrders: Number(maxOrders || 1000),
      menuLimit: Number(menuLimit || 100),
      storageLimitMb: Number(storageLimitMb || 500),
      supportLevel: supportLevel || 'Standard Email',
      unlimited: Boolean(unlimited),
      discount: Number(discount || 0),
      discountType: discountType || '%',
      mostPopular: Boolean(mostPopular),
      visible: Boolean(visible ?? true),
      features: Array.isArray(features) ? features : ['2D Floor Designer', 'Billing & GST', 'Reports'],
    });
    await logAdminActivity({ req, action: 'plan.create', moduleName: 'Plans', targetType: 'PlatformPlan', targetId: plan._id, description: `Created plan ${plan.name}` });
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

router.put('/plans', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    const list = (Array.isArray(req.body?.plans) ? req.body.plans : []).slice(0, 6);
    const matrix = Array.isArray(req.body?.featureMatrix) ? req.body.featureMatrix : null;
    for (const p of list) {
      if (!p.name?.trim()) continue;
      const slugKey = p.slug || p.id || p.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const syncedFeatures = matrix
        ? matrix.filter((f) => f.plans?.[slugKey] || f.plans?.[p.name]).map((f) => f.name)
        : undefined;
      const query = p._id ? { _id: p._id } : { slug: slugKey };
      await PlatformPlan.findOneAndUpdate(
        query,
        {
          slug: slugKey,
          name: p.name.trim(),
          description: p.description || '',
          monthlyPrice: Number(p.monthlyPrice || 0),
          yearlyPrice: Number(p.yearlyPrice || 0),
          trialDays: Number(p.trialDays ?? 14),
          maxBranches: Number(p.maxBranches || 5),
          userLimit: Number(p.userLimit || 0),
          maxOrders: Number(p.maxOrders || 5000),
          menuLimit: Number(p.menuLimit || 250),
          storageLimitMb: Number(p.storageLimitMb || 2000),
          supportLevel: p.supportLevel || 'Priority Chat & Email',
          unlimited: Boolean(p.unlimited),
          discount: Number(p.discount || 0),
          discountType: p.discountType || '%',
          discountEnds: p.discountEnds || '',
          mostPopular: Boolean(p.mostPopular),
          visible: Boolean(p.visible ?? true),
          isArchived: false,
          ...(syncedFeatures ? { features: syncedFeatures } : {}),
        },
        { upsert: true, new: true }
      );
    }
    if (matrix) {
      await PlatformSetting.findOneAndUpdate({ key: 'global' }, { featureMatrix: matrix }, { upsert: true });
    }
    await logAdminActivity({ req, action: 'plan.bulk_update', moduleName: 'Plans', targetType: 'PlatformPlan', targetId: 'all', description: 'Updated subscription plans, feature matrix & pricing' });
    const [plans, setting] = await Promise.all([
      PlatformPlan.find({ isArchived: { $ne: true } }).sort({ monthlyPrice: 1 }).lean(),
      PlatformSetting.findOne({ key: 'global' }).lean(),
    ]);
    res.json({ plans, featureMatrix: setting?.featureMatrix || [] });
  } catch (err) {
    next(err);
  }
});

router.post('/coupons', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    const { code, discountValue, discountType = '₹', plansLabel = 'All plans', applicablePlans = [], validTill = '' } = req.body;
    if (!code?.trim() || !discountValue) return res.status(400).json({ error: 'Coupon code and discount value required' });
    const coupon = await PlatformCoupon.create({
      code: code.trim().toUpperCase(),
      discountValue: Number(discountValue),
      discountType,
      plansLabel,
      applicablePlans: Array.isArray(applicablePlans) ? applicablePlans : [],
      validTill,
      isActive: true,
    });
    await logAdminActivity({ req, action: 'coupon.create', moduleName: 'Plans', targetType: 'PlatformCoupon', targetId: coupon._id, description: `Created coupon ${coupon.code} (${coupon.discountType}${coupon.discountValue})` });
    res.status(201).json({ coupon });
  } catch (err) {
    next(err);
  }
});

router.patch('/coupons/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    const coupon = await PlatformCoupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon) return res.status(404).json({ error: 'Coupon not found' });
    await logAdminActivity({ req, action: 'coupon.update', moduleName: 'Plans', targetType: 'PlatformCoupon', targetId: coupon._id, description: `Updated coupon ${coupon.code} (active: ${coupon.isActive})` });
    res.json({ coupon });
  } catch (err) {
    next(err);
  }
});

router.delete('/coupons/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    const deleted = await PlatformCoupon.findByIdAndDelete(req.params.id);
    if (deleted) await logAdminActivity({ req, action: 'coupon.delete', moduleName: 'Plans', targetType: 'PlatformCoupon', targetId: req.params.id, description: `Deleted coupon ${deleted.code}` });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/plans/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_PLANS), async (req, res, next) => {
  try {
    await PlatformPlan.findByIdAndUpdate(req.params.id, { isArchived: true, visible: false });
    await logAdminActivity({ req, action: 'plan.archive', moduleName: 'Plans', targetType: 'PlatformPlan', targetId: req.params.id, description: 'Archived subscription plan' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// MODULE 7: IMMUTABLE AUDIT LOGS
// ==========================================
router.get('/audit-logs', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ADMIN_AUDIT), async (req, res, next) => {
  try {
    const { q, actor, action, moduleName, dateFrom, dateTo } = req.query;
    const filter = {};
    if (actor && actor !== 'All') filter.actorName = { $regex: String(actor).trim(), $options: 'i' };
    if (action && action !== 'All') filter.action = { $regex: String(action).trim(), $options: 'i' };
    if (moduleName && moduleName !== 'All') filter.moduleName = moduleName;
    if (q) {
      const rx = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ action: rx }, { actorName: rx }, { description: rx }, { targetType: rx }, { targetId: rx }];
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(`${dateTo}T23:59:59.999Z`);
    }
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.all('/audit-logs/:id', authenticate, (_req, res) => {
  res.status(405).json({ error: 'Audit logs are immutable and protected against modification or deletion.' });
});

router.use(adminOpsRoutes);

export default router;
