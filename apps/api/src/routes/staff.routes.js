import express from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@restaurant-ms/shared';
import { StaffProfile, Attendance, LeaveRequest } from '../models/staff.model.js';
import { User, Membership } from '../models/auth.model.js';

const router = express.Router();

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    const [staff, attendance, leaves] = await Promise.all([
      StaffProfile.find(filter).sort({ createdAt: -1 }).lean(),
      Attendance.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).limit(100).lean(),
      LeaveRequest.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    res.json({ staff, attendance, leaves, rolePermissions: ROLE_PERMISSIONS });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const { name, email, phone = '', role = 'WAITER', department = 'Service', branchId = null, branchName = 'Main Branch', salaryPaise = 1800000, shiftSlot = '11:00 AM - 8:00 PM', password } = req.body;
    if (!name?.trim() || !email?.trim()) return res.status(400).json({ error: 'Name and email are required' });

    const cleanEmail = email.trim().toLowerCase();
    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
      const passwordHash = await bcrypt.hash(password || 'Staff@1234', 10);
      user = await User.create({ name: name.trim(), email: cleanEmail, mobile: phone, passwordHash, emailVerified: true, isActive: true });
    }
    const customPermissions = ROLE_PERMISSIONS[role] || [];
    await Membership.findOneAndUpdate(
      { userId: user._id, restaurantId: req.tenantScope.restaurantId },
      { userId: user._id, restaurantId: req.tenantScope.restaurantId, branchId, role, customPermissions, isActive: true },
      { upsert: true, new: true }
    );
    const profile = await StaffProfile.create({
      restaurantId: req.tenantScope.restaurantId,
      userId: user._id,
      branchId,
      branchName,
      name: name.trim(),
      email: cleanEmail,
      phone,
      department,
      role,
      customPermissions,
      salaryPaise: Number(salaryPaise),
      shiftSlot,
      status: 'Active',
    });
    res.status(201).json({ staff: profile });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const profile = await StaffProfile.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      req.body,
      { new: true }
    );
    if (profile?.userId && (req.body.role || req.body.customPermissions)) {
      await Membership.findOneAndUpdate(
        { userId: profile.userId, restaurantId: req.tenantScope.restaurantId },
        { ...(req.body.role ? { role: req.body.role } : {}), ...(req.body.customPermissions ? { customPermissions: req.body.customPermissions } : {}) }
      );
    }
    res.json({ staff: profile });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const profile = await StaffProfile.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (profile?.userId) {
      await Membership.findOneAndUpdate({ userId: profile.userId, restaurantId: req.tenantScope.restaurantId }, { isActive: false });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/attendance', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const record = await Attendance.create({
      restaurantId: req.tenantScope.restaurantId,
      staffId: req.body.staffId,
      staffName: req.body.staffName,
      date: req.body.date || new Date().toISOString().slice(0, 10),
      status: req.body.status || 'Present',
      checkIn: req.body.checkIn || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      checkOut: req.body.checkOut || '',
    });
    res.status(201).json({ record });
  } catch (err) {
    next(err);
  }
});

router.post('/leaves', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const leave = await LeaveRequest.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ leave });
  } catch (err) {
    next(err);
  }
});

router.patch('/leaves/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.STAFF_MANAGE), async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      { status: req.body.status },
      { new: true }
    );
    res.json({ leave });
  } catch (err) {
    next(err);
  }
});

export default router;
