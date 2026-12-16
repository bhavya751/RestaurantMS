import express from 'express';
import { authenticate, resolveTenantScope, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '@restaurant-ms/shared';
import { Order, Bill } from '../models/operations.model.js';
import { Booking } from '../models/booking.model.js';
import { Table } from '../models/floor.model.js';
import { Customer } from '../models/crm.model.js';
import { Ingredient, Expense } from '../models/inventory.model.js';
import { MenuItem } from '../models/menu.model.js';
import { Branch } from '../models/branch.model.js';
import { StaffProfile } from '../models/staff.model.js';

const router = express.Router();

router.get('/overview', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.RESTAURANT_READ), async (req, res, next) => {
  try {
    const restId = req.tenantScope.restaurantId;
    const branchFilter = req.query.branchId && req.query.branchId !== 'all' ? { branchId: req.query.branchId } : {};
    const scope = { restaurantId: restId, ...branchFilter };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [orders, bills, bookings, tables, customersCount, lowStock, expenses] = await Promise.all([
      Order.find(scope).sort({ createdAt: -1 }).lean(),
      Bill.find(scope).sort({ createdAt: -1 }).lean(),
      Booking.find(scope).lean(),
      Table.find({ ...scope, deletedAt: null }).lean(),
      Customer.countDocuments({ restaurantId: restId }),
      Ingredient.find(scope).lean(),
      Expense.find(scope).lean(),
    ]);

    const paidBills = bills.filter((b) => b.status === 'Paid');
    const totalRevenuePaise = paidBills.reduce((s, b) => s + (b.totalPaise || 0), 0);
    const todaySalesPaise = paidBills.filter((b) => new Date(b.createdAt) >= startOfToday).reduce((s, b) => s + (b.totalPaise || 0), 0);
    const totalExpensesPaise = expenses.reduce((s, e) => s + (e.amountPaise || 0), 0);

    const pendingOrders = orders.filter((o) => ['New', 'Accepted', 'Preparing'].includes(o.status)).length;
    const completedOrders = orders.filter((o) => ['Completed', 'Delivered'].includes(o.status)).length;
    const activeOrderTables = new Set(
      orders
        .filter((o) => o.orderType === 'Dine-in' && ['New', 'Accepted', 'Preparing', 'Ready'].includes(o.status) && o.tableNumber)
        .map((o) => String(o.tableNumber).trim().toLowerCase())
    );
    const activeTables = tables.filter(
      (t) => ['Occupied', 'Reserved'].includes(t.status) || activeOrderTables.has(String(t.tableNumber || t.name || '').trim().toLowerCase())
    ).length;
    const lowStockAlerts = lowStock.filter((i) => i.stockQty <= i.minThreshold);

    // Best-selling dishes aggregation
    const dishSales = {};
    for (const o of orders) {
      if (o.status === 'Cancelled' || o.status === 'Rejected') continue;
      for (const it of o.items || []) {
        if (!dishSales[it.name]) dishSales[it.name] = { name: it.name, qty: 0, revenuePaise: 0 };
        dishSales[it.name].qty += Number(it.qty || 1);
        dishSales[it.name].revenuePaise += Number(it.pricePaise || 0) * Number(it.qty || 1);
      }
    }
    const bestSelling = Object.values(dishSales).sort((a, b) => b.qty - a.qty).slice(0, 6);

    // Last 7 days daily sales chart
    const dailyChart = [];
    for (let d = 6; d >= 0; d--) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - d);
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);
      const dayRevenue = paidBills
        .filter((b) => {
          const dt = new Date(b.createdAt);
          return dt >= day && dt < nextDay;
        })
        .reduce((s, b) => s + (b.totalPaise || 0), 0);
      dailyChart.push({
        label: day.toLocaleDateString([], { weekday: 'short' }),
        revenuePaise: dayRevenue,
      });
    }

    res.json({
      kpis: {
        totalRevenuePaise,
        todaySalesPaise,
        totalExpensesPaise,
        estimatedProfitPaise: totalRevenuePaise - totalExpensesPaise,
        totalOrders: orders.length,
        pendingOrders,
        completedOrders,
        totalBookings: bookings.length,
        activeTables,
        totalTables: tables.length,
        totalCustomers: customersCount,
      },
      bestSelling,
      recentOrders: orders.slice(0, 8),
      recentTransactions: paidBills.slice(0, 8),
      lowStockAlerts,
      dailyChart,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', authenticate, resolveTenantScope, requirePermission(PERMISSIONS.REPORT_VIEW), async (req, res, next) => {
  try {
    const restId = req.tenantScope.restaurantId;
    const { branchId, from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }
    const scope = {
      restaurantId: restId,
      ...(branchId && branchId !== 'all' ? { branchId } : {}),
      ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
    };

    const [orders, bills, expenses, bookings, branches, menuItems, staff, customers] = await Promise.all([
      Order.find(scope).lean(),
      Bill.find(scope).lean(),
      Expense.find({ restaurantId: restId, ...(branchId && branchId !== 'all' ? { branchId } : {}) }).lean(),
      Booking.find({ restaurantId: restId, ...(branchId && branchId !== 'all' ? { branchId } : {}) }).lean(),
      Branch.find({ restaurantId: restId, isArchived: false }).lean(),
      MenuItem.find({ restaurantId: restId }).lean(),
      StaffProfile.find({ restaurantId: restId }).lean(),
      Customer.find({ restaurantId: restId }).sort({ totalSpentPaise: -1 }).limit(20).lean(),
    ]);

    const paidBills = bills.filter((b) => b.status === 'Paid');
    const revenuePaise = paidBills.reduce((s, b) => s + (b.totalPaise || 0), 0);
    const gstPaise = paidBills.reduce((s, b) => s + (b.gstPaise || 0), 0);
    const expensesPaise = expenses.reduce((s, e) => s + (e.amountPaise || 0), 0);

    // Item & category breakdown
    const catLookup = Object.fromEntries(menuItems.map((m) => [m.name, m.category || 'Mains']));
    const itemStats = {};
    const categorySales = {};
    for (const o of orders) {
      if (o.status === 'Cancelled' || o.status === 'Rejected') continue;
      for (const it of o.items || []) {
        if (!itemStats[it.name]) itemStats[it.name] = { name: it.name, qty: 0, revenuePaise: 0 };
        itemStats[it.name].qty += Number(it.qty || 1);
        itemStats[it.name].revenuePaise += Number(it.pricePaise || 0) * Number(it.qty || 1);
        const cat = catLookup[it.name] || 'Other';
        categorySales[cat] = (categorySales[cat] || 0) + Number(it.pricePaise || 0) * Number(it.qty || 1);
      }
    }
    const sortedItems = Object.values(itemStats).sort((a, b) => b.qty - a.qty);

    // Payment method breakdown
    const paymentMethods = {};
    for (const b of paidBills) {
      if (b.payments?.length) {
        for (const p of b.payments) {
          paymentMethods[p.method] = (paymentMethods[p.method] || 0) + (p.amountPaise || 0);
        }
      } else {
        paymentMethods.UPI = (paymentMethods.UPI || 0) + (b.totalPaise || 0);
      }
    }

    // Branch-wise sales
    const branchSales = branches.map((br) => {
      const brBills = paidBills.filter((b) => String(b.branchId) === String(br._id));
      const brOrders = orders.filter((o) => String(o.branchId) === String(br._id));
      return {
        branchId: br._id,
        name: br.name,
        city: br.city,
        orders: brOrders.length,
        revenuePaise: brBills.reduce((s, b) => s + (b.totalPaise || 0), 0),
      };
    });

    res.json({
      summary: {
        revenuePaise,
        expensesPaise,
        profitPaise: revenuePaise - expensesPaise,
        gstPaise,
        ordersCount: orders.length,
        bookingsCount: bookings.length,
        avgOrderPaise: orders.length ? Math.round(revenuePaise / Math.max(1, paidBills.length)) : 0,
      },
      topItems: sortedItems.slice(0, 8),
      slowItems: [...sortedItems].reverse().slice(0, 5),
      categorySales: Object.entries(categorySales).map(([category, amountPaise]) => ({ category, amountPaise })),
      paymentMethods: Object.entries(paymentMethods).map(([method, amountPaise]) => ({ method, amountPaise })),
      branchSales,
      staffPerformance: staff.map((s) => ({ name: s.name, role: s.role, ordersHandled: s.ordersHandled, rating: s.rating })),
      topCustomers: customers,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
