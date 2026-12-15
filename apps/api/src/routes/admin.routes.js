import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Restaurant } from '../models/restaurant.model.js';
import { Branch } from '../models/branch.model.js';
import { Booking } from '../models/booking.model.js';
import { User } from '../models/auth.model.js';
import { AuditLog } from '../models/admin.model.js';

const router = express.Router();

router.get('/kpis', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PLATFORM_ADMIN), async (_req, res, next) => {
  try {
    const [total, published, pending, suspended, branches, bookings] = await Promise.all([
      Restaurant.countDocuments(),
      Restaurant.countDocuments({ status: 'Published' }),
      Restaurant.countDocuments({ status: 'Pending Review' }),
      Restaurant.countDocuments({ status: 'Suspended' }),
      Branch.countDocuments(),
      Booking.countDocuments(),
    ]);
    res.json({ kpis: { total, published, pending, suspended, branches, bookings, orders: 0 } });
  } catch (err) {
    next(err);
  }
});

router.get('/applications', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TENANT_REVIEW), async (req, res, next) => {
  try {
    const filter = req.query.status && req.query.status !== 'All' ? { status: req.query.status } : {};
    const applications = await Restaurant.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ applications });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/review', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TENANT_REVIEW), async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    if (status === 'Rejected' && !reason?.trim()) return res.status(400).json({ error: 'Reason required' });
    const nextStatus = status === 'Approved' ? 'Published' : status;
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { status: nextStatus }, { new: true });
    await AuditLog.create({
      actorId: req.user._id,
      restaurantId: restaurant?._id || null,
      action: `tenant.${nextStatus.toLowerCase().replace(/\s+/g, '_')}`,
      targetType: 'Restaurant',
      targetId: req.params.id,
      metadata: { status, reason },
    });
    res.json({ restaurant });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PLATFORM_ADMIN), async (_req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/users', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PLATFORM_ADMIN), async (_req, res, next) => {
  try {
    const users = await User.find().select('name email isActive mfaEnabled createdAt').sort({ createdAt: -1 }).limit(100).lean();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.get('/plans', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PLATFORM_ADMIN), async (_req, res) => {
  res.json({
    plans: [
      { id: 'starter', name: 'Starter', priceMonthly: 1999, branchesLimit: 1, staffLimit: 10, features: ['2D Floor', 'Bookings', 'QR Menu'] },
      { id: 'growth', name: 'Growth', priceMonthly: 4999, branchesLimit: 5, staffLimit: 50, features: ['2D Floor', 'Bookings', 'QR Ordering', 'KDS', 'Reports'] },
      { id: 'enterprise', name: 'Enterprise', priceMonthly: 9999, branchesLimit: 99, staffLimit: 500, features: ['All Features', '3D Floor', 'Priority Support'] },
    ],
  });
});

let globalSettings = {
  cuisines: ['Indian', 'Italian', 'Chinese', 'Continental', 'Cafe'],
  categories: ['Fine Dining', 'Casual Dining', 'Fast Casual', 'Cafe'],
  maintenanceMode: false,
  platformNotice: '',
};

router.get('/settings', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PLATFORM_ADMIN), async (_req, res) => {
  res.json({ settings: globalSettings });
});

router.put('/settings', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PLATFORM_ADMIN), async (req, res) => {
  globalSettings = { ...globalSettings, ...req.body };
  res.json({ settings: globalSettings });
});

export default router;
