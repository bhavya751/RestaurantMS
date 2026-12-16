import { Notification, Bill } from '../models/operations.model.js';
import { MenuItem } from '../models/menu.model.js';
import { Ingredient, StockLog } from '../models/inventory.model.js';
import { Customer } from '../models/crm.model.js';

export async function notifyTenant(io, { restaurantId, branchId = null, category = 'System', title, message, link = '' }) {
  if (!restaurantId) return null;
  const note = await Notification.create({ restaurantId, branchId, category, title, message, link });
  if (io && branchId) {
    io.to(`tenant:${restaurantId}:branch:${branchId}`).emit('notification:new', { notification: note });
  } else if (io) {
    io.emit('notification:new', { notification: note, restaurantId: String(restaurantId) });
  }
  return note;
}

export async function deductRecipeStock(io, { restaurantId, branchId = null, items = [], orderNumber = '' }) {
  for (const line of items) {
    if (!line.menuItemId) continue;
    const menuItem = await MenuItem.findOne({ _id: line.menuItemId, restaurantId }).lean();
    if (!menuItem?.recipe?.length) continue;
    for (const ing of menuItem.recipe) {
      if (!ing.ingredientId || !ing.qty) continue;
      const usedQty = Number(ing.qty) * Number(line.qty || 1);
      const doc = await Ingredient.findOne({ _id: ing.ingredientId, restaurantId });
      if (!doc) continue;
      doc.stockQty = Math.max(0, Number((doc.stockQty - usedQty).toFixed(2)));
      await doc.save();
      await StockLog.create({
        restaurantId,
        ingredientId: doc._id,
        ingredientName: doc.name,
        type: 'out',
        qty: usedQty,
        reason: `Order ${orderNumber} (${menuItem.name} × ${line.qty || 1})`,
      });
      if (doc.stockQty <= doc.minThreshold) {
        await notifyTenant(io, {
          restaurantId,
          branchId,
          category: 'Low Stock',
          title: `Low Stock: ${doc.name}`,
          message: `${doc.name} is down to ${doc.stockQty} ${doc.unit} (threshold ${doc.minThreshold} ${doc.unit}).`,
          link: '/owner/inventory',
        });
      }
    }
  }
}

export async function upsertCustomerSpend({ restaurantId, name, phone, amountPaise = 0 }) {
  if (!restaurantId || !phone?.trim()) return null;
  const cleanPhone = phone.trim();
  const points = Math.floor(amountPaise / 10000);
  const customer = await Customer.findOneAndUpdate(
    { restaurantId, phone: cleanPhone },
    {
      $setOnInsert: { restaurantId, phone: cleanPhone, group: 'Regular' },
      $set: { name: name?.trim() || 'Guest', lastVisitAt: new Date() },
      $inc: { ordersCount: 1, totalSpentPaise: amountPaise, loyaltyPoints: points },
    },
    { upsert: true, new: true }
  );
  return customer;
}

export async function ensureBillForOrder(order, restaurant = null) {
  const existing = await Bill.findOne({ restaurantId: order.restaurantId, orderIds: order._id });
  if (existing) return existing;
  const prefix = restaurant?.taxConfig?.invoicePrefix || 'INV';
  const count = await Bill.countDocuments({ restaurantId: order.restaurantId });
  const billNumber = `${prefix}-${String(1001 + count)}`;
  const subtotalPaise = order.subtotalPaise || order.items.reduce((s, i) => s + i.pricePaise * (i.qty || 1), 0);
  const gstBps = restaurant?.taxConfig?.defaultGstBps ?? 500;
  const serviceBps = restaurant?.taxConfig?.serviceChargeBps ?? 0;
  const gstPaise = order.taxPaise || Math.round((subtotalPaise * gstBps) / 10000);
  const serviceChargePaise = Math.round((subtotalPaise * serviceBps) / 10000);
  const discountPaise = order.discountPaise || 0;
  const totalPaise = Math.max(0, subtotalPaise - discountPaise + gstPaise + serviceChargePaise + (order.deliveryChargePaise || 0));

  return Bill.create({
    restaurantId: order.restaurantId,
    branchId: order.branchId,
    billNumber,
    orderIds: [order._id],
    tableId: order.tableId || null,
    tableCode: order.tableCode || '',
    customerName: order.customerName || 'Walk-in Guest',
    customerPhone: order.customerPhone || '',
    lineItems: order.items.map((i) => ({ name: i.name, qty: i.qty || 1, pricePaise: i.pricePaise })),
    subtotalPaise,
    discountPaise,
    gstPaise,
    serviceChargePaise,
    totalPaise,
    paidPaise: order.paymentStatus === 'Paid' ? totalPaise : 0,
    status: order.paymentStatus === 'Paid' ? 'Paid' : 'Pending',
  });
}
