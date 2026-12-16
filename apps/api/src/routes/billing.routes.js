import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Bill, Order, CashClosing } from '../models/operations.model.js';
import { Table } from '../models/floor.model.js';
import { Restaurant } from '../models/restaurant.model.js';
import { notifyTenant, upsertCustomerSpend } from '../services/workflow.service.js';

const router = express.Router();

router.get('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BILL_MANAGE), async (req, res, next) => {
  try {
    const filter = { restaurantId: req.tenantScope.restaurantId };
    if (req.query.branchId && req.query.branchId !== 'all') filter.branchId = req.query.branchId;
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    const bills = await Bill.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ bills });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BILL_MANAGE), async (req, res, next) => {
  try {
    const restId = req.tenantScope.restaurantId;
    const rest = await Restaurant.findById(restId).lean();
    const prefix = rest?.taxConfig?.invoicePrefix || 'INV';
    const count = await Bill.countDocuments({ restaurantId: restId });
    const billNumber = `${prefix}-${1001 + count}`;
    const lineItems = Array.isArray(req.body.lineItems) ? req.body.lineItems : [];
    const subtotalPaise = lineItems.reduce((s, l) => s + Number(l.pricePaise || 0) * Number(l.qty || 1), 0);
    const discountPaise = Number(req.body.discountPaise || 0);
    const gstPaise = req.body.gstPaise !== undefined ? Number(req.body.gstPaise) : Math.round((subtotalPaise * (rest?.taxConfig?.defaultGstBps ?? 500)) / 10000);
    const serviceChargePaise = Number(req.body.serviceChargePaise || 0);
    const tipPaise = Number(req.body.tipPaise || 0);
    const totalPaise = Math.max(0, subtotalPaise - discountPaise + gstPaise + serviceChargePaise + tipPaise);

    const bill = await Bill.create({
      restaurantId: restId,
      branchId: req.body.branchId || null,
      billNumber,
      orderIds: req.body.orderIds || [],
      tableId: req.body.tableId || null,
      tableCode: req.body.tableCode || '',
      customerName: req.body.customerName || 'Walk-in Guest',
      customerPhone: req.body.customerPhone || '',
      lineItems,
      subtotalPaise,
      discountPaise,
      gstPaise,
      serviceChargePaise,
      tipPaise,
      totalPaise,
      status: 'Pending',
    });
    res.status(201).json({ bill });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/pay', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PAYMENT_COLLECT), async (req, res, next) => {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, restaurantId: req.tenantScope.restaurantId });
    if (!bill) return res.status(404).json({ error: 'Bill not found' });
    const amountPaise = Number(req.body.amountPaise || (bill.totalPaise - bill.paidPaise));
    const method = req.body.method || 'UPI';
    const tipPaise = Number(req.body.tipPaise || 0);
    if (tipPaise > 0) {
      bill.tipPaise += tipPaise;
      bill.totalPaise += tipPaise;
    }
    bill.payments.push({ amountPaise, method, reference: req.body.reference || '' });
    bill.paidPaise += amountPaise;
    bill.status = bill.paidPaise >= bill.totalPaise ? 'Paid' : 'Partial';
    await bill.save();

    if (bill.status === 'Paid') {
      if (bill.orderIds?.length) {
        await Order.updateMany({ _id: { $in: bill.orderIds } }, { status: 'Completed', paymentStatus: 'Paid', paymentMethod: method, completedAt: new Date() });
      }
      if (bill.tableId) {
        await Table.findByIdAndUpdate(bill.tableId, { status: 'Available' });
        const io = req.app.get('io');
        if (io && bill.branchId) io.to(`tenant:${bill.restaurantId}:branch:${bill.branchId}`).emit('table:updated', { table: { _id: bill.tableId, status: 'Available' } });
      }
      if (bill.customerPhone) {
        await upsertCustomerSpend({ restaurantId: bill.restaurantId, name: bill.customerName, phone: bill.customerPhone, amountPaise: bill.totalPaise });
      }
      await notifyTenant(req.app.get('io'), {
        restaurantId: bill.restaurantId,
        branchId: bill.branchId,
        category: 'Payment',
        title: `Payment Received: ${bill.billNumber}`,
        message: `₹${(amountPaise / 100).toFixed(0)} via ${method}`,
        link: '/owner/billing',
      });
    }
    res.json({ bill });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/split', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BILL_MANAGE), async (req, res, next) => {
  try {
    const splitCount = Math.max(2, Number(req.body.splitCount || 2));
    const bill = await Bill.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      { splitCount },
      { new: true }
    );
    res.json({ bill, perPersonPaise: bill ? Math.ceil(bill.totalPaise / splitCount) : 0 });
  } catch (err) {
    next(err);
  }
});

router.post('/merge', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BILL_MANAGE), async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body.billIds) ? req.body.billIds : [];
    const bills = await Bill.find({ _id: { $in: ids }, restaurantId: req.tenantScope.restaurantId, status: { $in: ['Pending', 'Partial'] } });
    if (bills.length < 2) return res.status(400).json({ error: 'Select at least 2 unpaid bills to merge' });

    const count = await Bill.countDocuments({ restaurantId: req.tenantScope.restaurantId });
    const merged = await Bill.create({
      restaurantId: req.tenantScope.restaurantId,
      branchId: bills[0].branchId,
      billNumber: `MRG-${1001 + count}`,
      orderIds: bills.flatMap((b) => b.orderIds || []),
      tableCode: bills.map((b) => b.tableCode).filter(Boolean).join('+'),
      customerName: bills[0].customerName,
      lineItems: bills.flatMap((b) => b.lineItems || []),
      subtotalPaise: bills.reduce((s, b) => s + b.subtotalPaise, 0),
      discountPaise: bills.reduce((s, b) => s + b.discountPaise, 0),
      gstPaise: bills.reduce((s, b) => s + b.gstPaise, 0),
      serviceChargePaise: bills.reduce((s, b) => s + b.serviceChargePaise, 0),
      totalPaise: bills.reduce((s, b) => s + b.totalPaise, 0),
      paidPaise: bills.reduce((s, b) => s + b.paidPaise, 0),
      status: 'Pending',
    });
    await Bill.updateMany({ _id: { $in: ids } }, { status: 'Cancelled' });
    res.status(201).json({ bill: merged });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/refund', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.PAYMENT_REFUND), async (req, res, next) => {
  try {
    const bill = await Bill.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.tenantScope.restaurantId },
      { status: 'Refunded', refundAmountPaise: Number(req.body.amountPaise || 0), refundReason: req.body.reason || 'Refunded by owner' },
      { new: true }
    );
    res.json({ bill });
  } catch (err) {
    next(err);
  }
});

router.get('/cash-closings', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BILL_MANAGE), async (req, res, next) => {
  try {
    const closings = await CashClosing.find({ restaurantId: req.tenantScope.restaurantId }).sort({ createdAt: -1 }).limit(30).lean();
    res.json({ closings });
  } catch (err) {
    next(err);
  }
});

router.post('/cash-closings', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.BILL_MANAGE), async (req, res, next) => {
  try {
    const closing = await CashClosing.create({
      restaurantId: req.tenantScope.restaurantId,
      branchId: req.body.branchId || null,
      date: req.body.date || new Date().toISOString().slice(0, 10),
      expectedCashPaise: Number(req.body.expectedCashPaise || 0),
      actualCashPaise: Number(req.body.actualCashPaise || 0),
      notes: req.body.notes || '',
      closedBy: req.user.name || 'Owner',
    });
    res.status(201).json({ closing });
  } catch (err) {
    next(err);
  }
});

export default router;
