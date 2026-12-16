import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Floor, Table } from '../models/floor.model.js';

const router = express.Router();

router.get('/branch/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.FLOOR_MANAGE), async (req, res, next) => {
  try {
    const floors = await Floor.find({ restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, deletedAt: null }).sort({ createdAt: 1 }).lean();
    res.json({ floors });
  } catch (err) {
    next(err);
  }
});

router.post('/branch/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.FLOOR_MANAGE), async (req, res, next) => {
  try {
    const { _id, name, elements = [] } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Floor name required' });
    const codes = elements.filter((e) => e.kind === 'table').map((e) => e.label);
    if (new Set(codes).size !== codes.length) return res.status(400).json({ error: 'Duplicate table codes' });
    const filter = _id
      ? { _id, restaurantId: req.tenantScope.restaurantId, deletedAt: null }
      : { restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, name: name.trim(), deletedAt: null };
    const floor = await Floor.findOneAndUpdate(
      filter,
      { restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, name: name.trim(), elements, status: 'Draft' },
      { upsert: true, new: true }
    );
    res.json({ floor });
  } catch (err) {
    next(err);
  }
});

router.post('/:floorId/publish', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.FLOOR_MANAGE), async (req, res, next) => {
  try {
    const floor = await Floor.findOne({ _id: req.params.floorId, restaurantId: req.tenantScope.restaurantId, deletedAt: null });
    if (!floor) return res.status(404).json({ error: 'Floor not found' });
    floor.status = 'Published';
    floor.version += 1;
    await floor.save();
    for (const el of floor.elements.filter((e) => e.kind === 'table')) {
      await Table.findOneAndUpdate(
        { branchId: floor.branchId, code: el.label },
        { restaurantId: floor.restaurantId, branchId: floor.branchId, floorId: floor._id, code: el.label, capacity: el.maxCapacity || 4, deletedAt: null },
        { upsert: true, new: true }
      );
    }
    res.json({ floor });
  } catch (err) {
    next(err);
  }
});

router.delete('/:floorId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.FLOOR_MANAGE), async (req, res, next) => {
  try {
    await Floor.findOneAndUpdate({ _id: req.params.floorId, restaurantId: req.tenantScope.restaurantId }, { deletedAt: new Date() });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
