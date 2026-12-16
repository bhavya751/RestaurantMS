import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Order, Bill } from '../models/operations.model.js';
import { Restaurant } from '../models/restaurant.model.js';
import { Table } from '../models/floor.model.js';
import { DeliveryPartner } from '../models/crm.model.js';
import { deductRecipeStock, ensureBillForOrder, notifyTenant, upsertCustomerSpend } from '../services/workflow.service.js';

const router = express.Router();

function emitOrderEvent(req, order, event = 'order:updated') {
  const io = req.app.get('io');
  if (!io) return;
  if (order.branchId) io.to(`tenant:${order.restaurantId}:branch:${order.branchId}`).emit(event, { order });
  io.emit(event, { order });
}

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ORDER_READ), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.orderType && req.query.orderType !== 'All') filter.orderType = req.query.orderType;
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/kds', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.KDS_VIEW), async (req, res, next) => {
  try {
    const filter = {
      restaurantId: req.tenantScope.restaurantId,
      status: { $in: ['Accepted', 'Preparing', 'Ready'] },
    };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    const orders = await Order.find(filter).sort({ priority: -1, createdAt: 1 }).lean();
    res.json({ tickets: orders });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ORDER_CREATE), async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const restId = req.tenantScope.restaurantId;
    const restaurant = await Restaurant.findById(restId).lean();
    const count = await Order.countDocuments({ restaurantId: restId });
    const orderNumber = `ORD-${1001 + count}`;
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const subtotalPaise = items.reduce((s, i) => s + Number(i.pricePaise || 0) * Number(i.qty || 1), 0);
    const gstBps = restaurant?.taxConfig?.defaultGstBps ?? 500;
    const taxPaise = Math.round((subtotalPaise * gstBps) / 10000);
    const discountPaise = Number(req.body.discountPaise || 0);
    const deliveryChargePaise = Number(req.body.deliveryChargePaise || 0);
    const totalPaise = Math.max(0, subtotalPaise - discountPaise + taxPaise + deliveryChargePaise);
    const status = req.body.status || 'New';

    const order = await Order.create({
      restaurantId: restId,
      branchId: req.body.branchId || null,
      orderNumber,
      orderType: req.body.orderType || 'Dine-in',
      tableId: req.body.tableId || null,
      tableCode: req.body.tableCode || '',
      customerName: req.body.customerName || 'Walk-in Guest',
      customerPhone: req.body.customerPhone || '',
      deliveryAddress: req.body.deliveryAddress || '',
      deliveryChargePaise,
      waiterName: req.body.waiterName || '',
      items,
      subtotalPaise,
      taxPaise,
      discountPaise,
      totalPaise,
      status,
      priority: req.body.priority || 'Normal',
      specialInstructions: req.body.specialInstructions || '',
    });

    if (order.tableId) {
      await Table.findByIdAndUpdate(order.tableId, { status: 'Occupied' });
    }
    if (order.customerPhone) {
      await upsertCustomerSpend({ restaurantId: restId, name: order.customerName, phone: order.customerPhone, amountPaise: totalPaise });
    }
    await notifyTenant(io, {
      restaurantId: restId,
      branchId: order.branchId,
      category: 'Order',
      title: `New ${order.orderType} Order ${order.orderNumber}`,
      message: `${order.customerName} • ₹${(totalPaise / 100).toFixed(0)}`,
      link: '/owner/orders',
    });
    if (['Accepted', 'Preparing'].includes(status)) {
      await deductRecipeStock(io, { restaurantId: restId, branchId: order.branchId, items: order.items, orderNumber: order.orderNumber });
    }
    emitOrderEvent(req, order, 'order:created');
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ORDER_READ), async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const existing = await Order.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    const prevStatus = existing.status;
    const nextStatus = req.body.status;
    existing.status = nextStatus;
    if (nextStatus === 'Preparing' && !existing.prepStartedAt) existing.prepStartedAt = new Date();
    if (['Completed', 'Delivered'].includes(nextStatus)) existing.completedAt = new Date();
    if (nextStatus === 'Ready') {
      existing.items.forEach((it) => { it.prepStatus = 'Ready'; });
    } else if (nextStatus === 'Preparing') {
      existing.items.forEach((it) => { if (it.prepStatus === 'Pending') it.prepStatus = 'Preparing'; });
    }
    await existing.save();

    if (prevStatus === 'New' && ['Accepted', 'Preparing'].includes(nextStatus)) {
      await deductRecipeStock(io, { restaurantId: existing.restaurantId, branchId: existing.branchId, items: existing.items, orderNumber: existing.orderNumber });
    }
    if (['Ready', 'Completed'].includes(nextStatus)) {
      const rest = await Restaurant.findById(existing.restaurantId).lean();
      await ensureBillForOrder(existing, rest);
    }
    emitOrderEvent(req, existing, 'order:updated');
    res.json({ order: existing });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/items/:itemId/status', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.KDS_UPDATE), async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const item = order.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    item.prepStatus = req.body.prepStatus;
    if (order.items.every((i) => i.prepStatus === 'Ready')) {
      order.status = 'Ready';
    } else if (order.items.some((i) => i.prepStatus === 'Preparing') && order.status === 'Accepted') {
      order.status = 'Preparing';
      order.prepStartedAt = order.prepStartedAt || new Date();
    }
    await order.save();
    emitOrderEvent(req, order, 'order:updated');
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/assign-delivery', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.DELIVERY_MANAGE), async (req, res, next) => {
  try {
    const { deliveryPartnerId, deliveryStatus = 'Assigned' } = req.body;
    const partner = deliveryPartnerId ? await DeliveryPartner.findById(deliveryPartnerId) : null;
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      {
        deliveryPartnerId: partner?._id || null,
        deliveryPartnerName: partner?.name || req.body.deliveryPartnerName || '',
        deliveryStatus,
        ...(deliveryStatus === 'Out for Delivery' ? { status: 'Out for Delivery' } : {}),
        ...(deliveryStatus === 'Delivered' ? { status: 'Delivered', completedAt: new Date() } : {}),
      },
      { new: true }
    );
    if (partner) {
      partner.status = deliveryStatus === 'Delivered' ? 'Available' : 'On Delivery';
      if (deliveryStatus === 'Delivered') partner.deliveriesCompleted += 1;
      await partner.save();
    }
    if (order) emitOrderEvent(req, order, 'order:updated');
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/refund-request', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.ORDER_READ), async (req, res, next) => {
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      { refundRequested: true, refundReason: req.body.reason || 'Customer requested refund' },
      { new: true }
    );
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
