import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Table, TableStatusHistory } from '../models/floor.model.js';

const router = express.Router();

router.get('/branch/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TABLE_READ), async (req, res, next) => {
  try {
    const tables = await Table.find({ restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, deletedAt: null }).sort({ code: 1 }).lean();
    res.json({ tables });
  } catch (err) {
    next(err);
  }
});

router.patch('/:tableId/status', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TABLE_STATUS_UPDATE), async (req, res, next) => {
  try {
    const table = await Table.findOne({ _id: req.params.tableId, restaurantId: req.tenantScope.restaurantId, deletedAt: null });
    if (!table) return res.status(404).json({ error: 'Table not found' });
    const fromStatus = table.status;
    table.status = req.body.status;
    await table.save();
    await TableStatusHistory.create({
      restaurantId: table.restaurantId,
      branchId: table.branchId,
      tableId: table._id,
      fromStatus,
      toStatus: req.body.status,
      reason: req.body.reason,
      changedBy: req.user._id,
    });
    const io = req.app.get('io');
    if (io) io.to(`tenant:${table.restaurantId}:branch:${table.branchId}`).emit('table:updated', { table });
    res.json({ table });
  } catch (err) {
    next(err);
  }
});

export default router;
