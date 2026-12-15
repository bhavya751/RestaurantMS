import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { MenuItem } from '../models/menu.model.js';
import { AuditLog } from '../models/admin.model.js';

const router = express.Router();

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.MENU_READ), async (req, res, next) => {
  try {
    const items = await MenuItem.find({ restaurantId: req.tenantScope.restaurantId }).lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.MENU_MANAGE), async (req, res, next) => {
  try {
    const item = await MenuItem.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    await AuditLog.create({
      actorId: req.user._id,
      restaurantId: req.tenantScope.restaurantId,
      action: 'menu.item_created',
      targetType: 'MenuItem',
      targetId: String(item._id),
      metadata: { after: { pricePaise: item.pricePaise, isAvailable: item.isAvailable } },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.MENU_MANAGE), async (req, res, next) => {
  try {
    const before = await MenuItem.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }).lean();
    if (!before) return res.status(404).json({ error: 'Item not found' });
    const item = await MenuItem.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, req.body, { new: true });
    await AuditLog.create({
      actorId: req.user._id,
      restaurantId: req.tenantScope.restaurantId,
      action: 'menu.item_updated',
      targetType: 'MenuItem',
      targetId: String(item._id),
      metadata: {
        before: { pricePaise: before.pricePaise, isAvailable: before.isAvailable },
        after: { pricePaise: item.pricePaise, isAvailable: item.isAvailable },
      },
    });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/duplicate', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.MENU_MANAGE), async (req, res, next) => {
  try {
    const orig = await MenuItem.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }).lean();
    if (!orig) return res.status(404).json({ error: 'Item not found' });
    delete orig._id;
    const copy = await MenuItem.create({ ...orig, name: `${orig.name} (Copy)` });
    res.status(201).json({ item: copy });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.MENU_MANAGE), async (req, res, next) => {
  try {
    await MenuItem.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
