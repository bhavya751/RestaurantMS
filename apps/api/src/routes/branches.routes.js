import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Branch } from '../models/branch.model.js';
import { Order, Bill } from '../models/operations.model.js';
import { StaffProfile } from '../models/staff.model.js';

const router = express.Router();

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    const branches = await Branch.find({ restaurantId: req.tenantScope.restaurantId, isArchived: false }).sort({ createdAt: 1 }).lean();
    const withStats = await Promise.all(branches.map(async (b) => {
      const [ordersCount, bills, staffCount] = await Promise.all([
        Order.countDocuments({ restaurantId: req.tenantScope.restaurantId, branchId: b._id }),
        Bill.find({ restaurantId: req.tenantScope.restaurantId, branchId: b._id, status: 'Paid' }).select('totalPaise').lean(),
        StaffProfile.countDocuments({ restaurantId: req.tenantScope.restaurantId, branchId: b._id }),
      ]);
      const revenuePaise = bills.reduce((s, x) => s + (x.totalPaise || 0), 0);
      return { ...b, stats: { ordersCount, revenuePaise, staffCount } };
    }));
    res.json({ branches: withStats });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BRANCH_MANAGE), async (req, res, next) => {
  try {
    const { name, address, city, area = '', phone = '', email = '', hours = '11:00 AM - 11:00 PM', managerName = '' } = req.body;
    if (!name?.trim() || !address?.trim() || !city?.trim()) {
      return res.status(400).json({ error: 'Name, address and city are required' });
    }
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`;
    const branch = await Branch.create({
      restaurantId: req.tenantScope.restaurantId,
      name: name.trim(),
      slug,
      address: address.trim(),
      city: city.trim(),
      area,
      phone,
      email,
      hours,
      managerName,
    });
    res.status(201).json({ branch });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BRANCH_MANAGE), async (req, res, next) => {
  try {
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId, isArchived: false },
      req.body,
      { new: true }
    );
    if (!branch) return res.status(404).json({ error: 'Branch not found' });
    res.json({ branch });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/toggle', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BRANCH_MANAGE), async (req, res, next) => {
  try {
    const branch = await Branch.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId, isArchived: false });
    if (!branch) return res.status(404).json({ error: 'Branch not found' });
    branch.isActive = !branch.isActive;
    await branch.save();
    res.json({ branch });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/archive', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BRANCH_MANAGE), async (req, res, next) => {
  try {
    await Branch.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, { isArchived: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
