import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Ingredient, StockLog, Supplier, PurchaseOrder, Expense } from '../models/inventory.model.js';
import { notifyTenant } from '../services/workflow.service.js';

const router = express.Router();

// INVENTORY
router.get('/ingredients', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.INVENTORY_MANAGE), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    const [ingredients, logs] = await Promise.all([
      Ingredient.find(filter).sort({ name: 1 }).lean(),
      StockLog.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).limit(100).lean(),
    ]);
    res.json({ ingredients, logs });
  } catch (err) {
    next(err);
  }
});

router.post('/ingredients', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.INVENTORY_MANAGE), async (req, res, next) => {
  try {
    const ing = await Ingredient.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    if (ing.stockQty > 0) {
      await StockLog.create({ restaurantId: req.tenantScope.restaurantId, ingredientId: ing._id, ingredientName: ing.name, type: 'in', qty: ing.stockQty, reason: 'Initial stock' });
    }
    res.status(201).json({ ingredient: ing });
  } catch (err) {
    next(err);
  }
});

router.patch('/ingredients/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.INVENTORY_MANAGE), async (req, res, next) => {
  try {
    const ingredient = await Ingredient.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, req.body, { new: true });
    res.json({ ingredient });
  } catch (err) {
    next(err);
  }
});

router.post('/ingredients/:id/move', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.INVENTORY_MANAGE), async (req, res, next) => {
  try {
    const { type = 'in', qty, reason = '' } = req.body;
    const ing = await Ingredient.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (!ing) return res.status(404).json({ error: 'Ingredient not found' });
    const delta = Number(qty || 0);
    if (type === 'in') ing.stockQty = Number((ing.stockQty + delta).toFixed(2));
    else if (type === 'adjustment') ing.stockQty = Math.max(0, delta);
    else ing.stockQty = Math.max(0, Number((ing.stockQty - delta).toFixed(2)));
    await ing.save();

    await StockLog.create({ restaurantId: ing.restaurantId, ingredientId: ing._id, ingredientName: ing.name, type, qty: delta, reason: reason || type });
    if (ing.stockQty <= ing.minThreshold) {
      await notifyTenant(req.app.get('io'), {
        restaurantId: ing.restaurantId,
        branchId: ing.branchId,
        category: 'Low Stock',
        title: `Low Stock: ${ing.name}`,
        message: `${ing.name} is at ${ing.stockQty} ${ing.unit}.`,
        link: '/owner/inventory',
      });
    }
    res.json({ ingredient: ing });
  } catch (err) {
    next(err);
  }
});

router.delete('/ingredients/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.INVENTORY_MANAGE), async (req, res, next) => {
  try {
    await Ingredient.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// SUPPLIERS & PURCHASE ORDERS
router.get('/suppliers', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.SUPPLIER_MANAGE), async (req, res, next) => {
  try {
    const [suppliers, purchaseOrders] = await Promise.all([
      Supplier.find({ restaurantId: req.tenantScope.restaurantId }).sort({ name: 1 }).lean(),
      PurchaseOrder.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).limit(100).lean(),
    ]);
    res.json({ suppliers, purchaseOrders });
  } catch (err) {
    next(err);
  }
});

router.post('/suppliers', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.SUPPLIER_MANAGE), async (req, res, next) => {
  try {
    const supplier = await Supplier.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ supplier });
  } catch (err) {
    next(err);
  }
});

router.patch('/suppliers/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.SUPPLIER_MANAGE), async (req, res, next) => {
  try {
    const supplier = await Supplier.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, req.body, { new: true });
    res.json({ supplier });
  } catch (err) {
    next(err);
  }
});

router.delete('/suppliers/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.SUPPLIER_MANAGE), async (req, res, next) => {
  try {
    await Supplier.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/purchase-orders', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.SUPPLIER_MANAGE), async (req, res, next) => {
  try {
    const supplier = await Supplier.findOne({ _id: req.body.supplierId, restaurantId: req.tenantScope.restaurantId });
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' });
    const count = await PurchaseOrder.countDocuments({ restaurantId: req.tenantScope.restaurantId });
    const po = await PurchaseOrder.create({
      restaurantId: req.tenantScope.restaurantId,
      branchId: req.body.branchId || null,
      supplierId: supplier._id,
      supplierName: supplier.name,
      poNumber: `PO-${1001 + count}`,
      items: req.body.items || [],
      totalPaise: Number(req.body.totalPaise || 0),
      invoiceNumber: req.body.invoiceNumber || '',
      status: 'Ordered',
    });
    supplier.pendingBalancePaise += po.totalPaise;
    supplier.totalPurchasedPaise += po.totalPaise;
    await supplier.save();
    res.status(201).json({ purchaseOrder: po });
  } catch (err) {
    next(err);
  }
});

router.patch('/purchase-orders/:id/status', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.SUPPLIER_MANAGE), async (req, res, next) => {
  try {
    const po = await PurchaseOrder.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (!po) return res.status(404).json({ error: 'PO not found' });
    const prev = po.status;
    po.status = req.body.status;
    if (po.status === 'Paid') {
      const rem = po.totalPaise - po.paidPaise;
      po.paidPaise = po.totalPaise;
      await Supplier.findByIdAndUpdate(po.supplierId, { $inc: { pendingBalancePaise: -rem } });
      await Expense.create({ restaurantId: po.restaurantId, branchId: po.branchId, title: `Supplier PO ${po.poNumber} (${po.supplierName})`, category: 'Food Purchases', amountPaise: rem });
    } else if (prev !== 'Received' && po.status === 'Received') {
      for (const it of po.items || []) {
        if (!it.ingredientId) continue;
        await Ingredient.findByIdAndUpdate(it.ingredientId, { $inc: { stockQty: Number(it.qty || 0) } });
        await StockLog.create({ restaurantId: po.restaurantId, ingredientId: it.ingredientId, ingredientName: it.name, type: 'in', qty: Number(it.qty || 0), reason: `PO ${po.poNumber} received` });
      }
    }
    await po.save();
    res.json({ purchaseOrder: po });
  } catch (err) {
    next(err);
  }
});

// EXPENSES
router.get('/expenses', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.EXPENSE_MANAGE), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    const expenses = await Expense.find(filter).sort({ expenseDate: -1 }).limit(200).lean();
    res.json({ expenses });
  } catch (err) {
    next(err);
  }
});

router.post('/expenses', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.EXPENSE_MANAGE), async (req, res, next) => {
  try {
    const expense = await Expense.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
});

router.delete('/expenses/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.EXPENSE_MANAGE), async (req, res, next) => {
  try {
    await Expense.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
