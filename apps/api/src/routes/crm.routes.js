import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Customer, Offer, Review, DeliveryPartner } from '../models/crm.model.js';
import { Notification, Order } from '../models/operations.model.js';

const router = express.Router();

// CUSTOMERS
router.get('/customers', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.CUSTOMER_MANAGE), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.group && req.query.group !== 'All') filter.group = req.query.group;
    const customers = await Customer.find(filter).sort({ totalSpentPaise: -1 }).lean();
    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

router.post('/customers', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.CUSTOMER_MANAGE), async (req, res, next) => {
  try {
    const customer = await Customer.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ customer });
  } catch (err) {
    next(err);
  }
});

router.patch('/customers/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.CUSTOMER_MANAGE), async (req, res, next) => {
  try {
    const customer = await Customer.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, req.body, { new: true });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
});

router.get('/customers/:id/orders', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.CUSTOMER_MANAGE), async (req, res, next) => {
  try {
    const cust = await Customer.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }).lean();
    if (!cust) return res.status(404).json({ error: 'Customer not found' });
    const orders = await Order.find({ restaurantId: req.tenantScope.restaurantId, customerPhone: cust.phone }).sort({ createdAt: -1 }).lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// OFFERS
router.get('/offers', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.OFFER_MANAGE), async (req, res, next) => {
  try {
    const offers = await Offer.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).lean();
    res.json({ offers });
  } catch (err) {
    next(err);
  }
});

router.post('/offers', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.OFFER_MANAGE), async (req, res, next) => {
  try {
    const offer = await Offer.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ offer });
  } catch (err) {
    next(err);
  }
});

router.patch('/offers/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.OFFER_MANAGE), async (req, res, next) => {
  try {
    const offer = await Offer.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, req.body, { new: true });
    res.json({ offer });
  } catch (err) {
    next(err);
  }
});

router.delete('/offers/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.OFFER_MANAGE), async (req, res, next) => {
  try {
    await Offer.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// REVIEWS
router.get('/reviews', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.REVIEW_MANAGE), async (req, res, next) => {
  try {
    const reviews = await Review.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).lean();
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.post('/reviews', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.REVIEW_MANAGE), async (req, res, next) => {
  try {
    const review = await Review.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id/reply', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.REVIEW_MANAGE), async (req, res, next) => {
  try {
    const review = await Review.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      { reply: req.body.reply, repliedAt: new Date(), status: req.body.status || 'Replied' },
      { new: true }
    );
    res.json({ review });
  } catch (err) {
    next(err);
  }
});

// DELIVERY PARTNERS
router.get('/delivery/partners', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.DELIVERY_MANAGE), async (req, res, next) => {
  try {
    const partners = await DeliveryPartner.find({ restaurantId: req.tenantScope.restaurantId }).sort({ name: 1 }).lean();
    const deliveryOrders = await Order.find({ restaurantId: req.tenantScope.restaurantId, orderType: 'Delivery' }).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ partners, deliveryOrders });
  } catch (err) {
    next(err);
  }
});

router.post('/delivery/partners', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.DELIVERY_MANAGE), async (req, res, next) => {
  try {
    const partner = await DeliveryPartner.create({ restaurantId: req.tenantScope.restaurantId, ...req.body });
    res.status(201).json({ partner });
  } catch (err) {
    next(err);
  }
});

router.patch('/delivery/partners/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.DELIVERY_MANAGE), async (req, res, next) => {
  try {
    const partner = await DeliveryPartner.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, req.body, { new: true });
    res.json({ partner });
  } catch (err) {
    next(err);
  }
});

router.delete('/delivery/partners/:id', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.DELIVERY_MANAGE), async (req, res, next) => {
  try {
    await DeliveryPartner.findOneAndDelete({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// NOTIFICATIONS
router.get('/notifications', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    const notifications = await Notification.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).limit(100).lean();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    const note = await Notification.findOneAndUpdate({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId }, { isRead: true }, { new: true });
    res.json({ notification: note });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/mark-all-read', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    await Notification.updateMany({ restaurantId: req.tenantScope.restaurantId, isRead: false }, { isRead: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
