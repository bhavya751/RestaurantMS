import express from 'express';
import crypto from 'crypto';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { QrCode, Order } from '../models/operations.model.js';
import { MenuItem } from '../models/menu.model.js';
import { Restaurant } from '../models/restaurant.model.js';
import { notifyTenant } from '../services/workflow.service.js';

const router = express.Router();

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.QR_MANAGE), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    const qrs = await QrCode.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ qrs });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.QR_MANAGE), async (req, res, next) => {
  try {
    const token = 'qr_' + crypto.randomBytes(5).toString('hex');
    const qr = await QrCode.create({
      restaurantId: req.tenantScope.restaurantId,
      branchId: req.body.branchId || null,
      label: req.body.label || `Table ${req.body.tableCode || 'Menu'} QR`,
      type: req.body.type || 'Table',
      tableCode: req.body.tableCode || 'All',
      accentColor: req.body.accentColor || '#0284c7',
      token,
    });
    res.status(201).json({ qr });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/toggle', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.QR_MANAGE), async (req, res, next) => {
  try {
    const qr = await QrCode.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (!qr) return res.status(404).json({ error: 'QR not found' });
    qr.isActive = !qr.isActive;
    await qr.save();
    res.json({ qr });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.QR_MANAGE), async (req, res, next) => {
  try {
    await QrCode.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Public QR scan endpoint for digital menu + table ordering
router.get('/public/:token', async (req, res, next) => {
  try {
    const qr = await QrCode.findOne({ token: req.params.token, isActive: true });
    if (!qr) return res.status(404).json({ error: 'QR code inactive or not found' });
    qr.scanCount += 1;
    qr.lastScannedAt = new Date();
    await qr.save();
    const [restaurant, items] = await Promise.all([
      Restaurant.findById(qr.restaurantId).select('name slug cuisines taxConfig').lean(),
      MenuItem.find({ restaurantId: qr.restaurantId, isAvailable: true }).lean(),
    ]);
    res.json({ qr, restaurant, items });
  } catch (err) {
    next(err);
  }
});

router.post('/public/:token/order', async (req, res, next) => {
  try {
    const qr = await QrCode.findOne({ token: req.params.token, isActive: true });
    if (!qr) return res.status(404).json({ error: 'QR code inactive or not found' });
    const count = await Order.countDocuments({ restaurantId: qr.restaurantId });
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const subtotalPaise = items.reduce((s, i) => s + Number(i.pricePaise || 0) * Number(i.qty || 1), 0);
    const taxPaise = Math.round(subtotalPaise * 0.05);
    const order = await Order.create({
      restaurantId: qr.restaurantId,
      branchId: qr.branchId,
      orderNumber: `QR-${1001 + count}`,
      orderType: 'QR Table',
      tableCode: qr.tableCode,
      customerName: req.body.customerName || `Table ${qr.tableCode} Guest`,
      customerPhone: req.body.customerPhone || '',
      items,
      subtotalPaise,
      taxPaise,
      totalPaise: subtotalPaise + taxPaise,
      status: 'New',
      specialInstructions: req.body.specialInstructions || '',
    });
    await notifyTenant(req.app.get('io'), {
      restaurantId: qr.restaurantId,
      branchId: qr.branchId,
      category: 'Order',
      title: `QR Order ${order.orderNumber}`,
      message: `Table ${qr.tableCode} • ₹${(order.totalPaise / 100).toFixed(0)}`,
      link: '/owner/orders',
    });
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
