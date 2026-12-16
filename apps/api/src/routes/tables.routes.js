import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Table, TableStatusHistory } from '../models/floor.model.js';
import { Order } from '../models/operations.model.js';

const router = express.Router();

router.get('/branch/:branchId', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TABLE_READ), async (req, res, next) => {
  try {
    const tables = await Table.find({ restaurantId: req.tenantScope.restaurantId, branchId: req.params.branchId, deletedAt: null }).sort({ code: 1 }).lean();
    const activeOrders = await Order.find({
      restaurantId: req.tenantScope.restaurantId,
      branchId: req.params.branchId,
      status: { $nin: ['Completed', 'Cancelled', 'Rejected'] },
    }).lean();
    const byTable = {};
    for (const o of activeOrders) {
      const key = o.tableCode || String(o.tableId);
      if (!byTable[key]) byTable[key] = [];
      byTable[key].push(o);
    }
    const enriched = tables.map((t) => {
      const orders = byTable[t.code] || byTable[String(t._id)] || [];
      return {
        ...t,
        activeOrdersCount: orders.length,
        activeTotalPaise: orders.reduce((s, o) => s + (o.totalPaise || 0), 0),
        customerName: orders[0]?.customerName || '',
        waiterName: orders[0]?.waiterName || '',
        activeOrders: orders,
      };
    });
    res.json({ tables: enriched });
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
      reason: req.body.reason || '',
      changedBy: req.user._id,
    });
    const io = req.app.get('io');
    if (io) io.to(`tenant:${table.restaurantId}:branch:${table.branchId}`).emit('table:updated', { table });
    res.json({ table });
  } catch (err) {
    next(err);
  }
});

router.post('/:tableId/transfer', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TABLE_STATUS_UPDATE), async (req, res, next) => {
  try {
    const { targetTableId, reason = 'Guest requested transfer' } = req.body;
    const [fromTable, toTable] = await Promise.all([
      Table.findOne({ _id: req.params.tableId, restaurantId: req.tenantScope.restaurantId, deletedAt: null }),
      Table.findOne({ _id: targetTableId, restaurantId: req.tenantScope.restaurantId, deletedAt: null }),
    ]);
    if (!fromTable || !toTable) return res.status(404).json({ error: 'Table not found' });
    fromTable.status = 'Cleaning';
    toTable.status = 'Occupied';
    await Promise.all([fromTable.save(), toTable.save()]);
    await Order.updateMany(
      { restaurantId: req.tenantScope.restaurantId, tableId: fromTable._id, status: { $nin: ['Completed', 'Cancelled'] } },
      { $set: { tableId: toTable._id, tableCode: toTable.code } }
    );
    await TableStatusHistory.create({
      restaurantId: fromTable.restaurantId,
      branchId: fromTable.branchId,
      tableId: fromTable._id,
      fromStatus: 'Occupied',
      toStatus: 'Cleaning',
      reason: `Transferred to ${toTable.code}: ${reason}`,
      changedBy: req.user._id,
    });
    const io = req.app.get('io');
    if (io) {
      io.to(`tenant:${fromTable.restaurantId}:branch:${fromTable.branchId}`).emit('table:updated', { table: fromTable });
      io.to(`tenant:${toTable.restaurantId}:branch:${toTable.branchId}`).emit('table:updated', { table: toTable });
    }
    res.json({ fromTable, toTable });
  } catch (err) {
    next(err);
  }
});

router.post('/:tableId/merge', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TABLE_STATUS_UPDATE), async (req, res, next) => {
  try {
    const { targetCode } = req.body;
    const table = await Table.findOne({ _id: req.params.tableId, restaurantId: req.tenantScope.restaurantId, deletedAt: null });
    if (!table) return res.status(404).json({ error: 'Table not found' });
    if (targetCode && !table.mergedWith.includes(targetCode)) {
      table.mergedWith.push(targetCode);
      await table.save();
    }
    res.json({ table });
  } catch (err) {
    next(err);
  }
});

router.post('/:tableId/unmerge', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.TABLE_STATUS_UPDATE), async (req, res, next) => {
  try {
    const table = await Table.findOneAndUpdate(
      { _id: req.params.tableId, restaurantId: req.tenantScope.restaurantId, deletedAt: null },
      { mergedWith: [] },
      { new: true }
    );
    res.json({ table });
  } catch (err) {
    next(err);
  }
});

export default router;
