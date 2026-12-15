import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Branch } from '../models/branch.model.js';

const router = express.Router();

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    const branches = await Branch.find({ restaurantId: req.tenantScope.restaurantId, isArchived: false }).lean();
    res.json({ branches });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BRANCH_MANAGE), async (req, res, next) => {
  try {
    const { name, address, city, area, hours } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const branch = await Branch.create({ restaurantId: req.tenantScope.restaurantId, name, slug, address, city, area, hours });
    res.status(201).json({ branch });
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
