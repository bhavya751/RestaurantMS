import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { apiFetch, formatRupees, useOwner } from '../api.js';
import { PageHeader, DataTable, Modal, StatusBadge, LoadingSpinner } from '../components/OwnerUI.jsx';

export function QrCodesPage() {
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [qrs, setQrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState('');
  const [type, setType] = useState('Table');
  const [tableCode, setTableCode] = useState('T1');
  const [accentColor, setAccentColor] = useState('#0284c7');
  const [previewQr, setPreviewQr] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const data = await apiFetch(`/api/v1/qr${q}`);
      setQrs(data.qrs || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  const createQr = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/qr', {
        method: 'POST',
        body: JSON.stringify({ branchId, label: label.trim() || `${type} ${tableCode} QR`, type, tableCode: type === 'Table' ? tableCode : 'All', accentColor }),
      });
      setLabel('');
      notify('QR Code generated');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggle = async (id) => {
    try {
      await apiFetch(`/api/v1/qr/${id}/toggle`, { method: 'PATCH' });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const remove = async (id) => {
    try {
      await apiFetch(`/api/v1/qr/${id}`, { method: 'DELETE' });
      notify('QR deleted');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const downloadSvg = (qr) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280"><rect width="240" height="280" fill="#fff"/><rect x="20" y="20" width="200" height="200" rx="12" fill="none" stroke="${qr.accentColor || '#0284c7'}" stroke-width="6"/><rect x="40" y="40" width="44" height="44" fill="#0f172a"/><rect x="156" y="40" width="44" height="44" fill="#0f172a"/><rect x="40" y="156" width="44" height="44" fill="#0f172a"/><rect x="104" y="104" width="32" height="32" fill="${qr.accentColor || '#0284c7'}"/><text x="120" y="252" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold">${qr.label}</text></svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${qr.token}.svg`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="QR Codes & Digital Menu" subtitle="Generate table-wise, menu, and restaurant QR codes with live scan analytics." />

      <form onSubmit={createQr} className="bg-white p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
        <div><label className="block font-semibold mb-1">QR Label</label><input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Table T03 QR" className="w-full px-3 py-2 border rounded-xl" /></div>
        <div><label className="block font-semibold mb-1">Type</label><select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2 border rounded-xl bg-white"><option>Table</option><option>Menu</option><option>Restaurant</option></select></div>
        <div><label className="block font-semibold mb-1">Table</label><input value={tableCode} onChange={(e) => setTableCode(e.target.value)} disabled={type !== 'Table'} className="w-full px-3 py-2 border rounded-xl disabled:bg-slate-50" /></div>
        <div><label className="block font-semibold mb-1">Accent Color</label><input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-full h-9 p-1 border rounded-xl bg-white" /></div>
        <button className="py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold">+ Generate QR</button>
      </form>

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={qrs}
          searchKeys={['label', 'tableCode', 'token', 'type']}
          columns={[
            { key: 'label', label: 'Label', render: (q) => <div><div className="font-semibold">{q.label}</div><div className="text-[11px] text-slate-400">{q.type} • Table {q.tableCode}</div></div> },
            { key: 'token', label: 'Token', render: (q) => <span className="font-mono text-xs">{q.token}</span> },
            { key: 'scanCount', label: 'Scans', render: (q) => <span className="font-bold text-sky-600">{q.scanCount || 0}</span> },
            { key: 'isActive', label: 'Status', render: (q) => <StatusBadge label={q.isActive ? 'Active' : 'Inactive'} /> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (q) => (
                <div className="flex justify-end gap-1.5">
                  <button type="button" onClick={() => setPreviewQr(q)} className="px-2.5 py-1 border rounded-lg text-xs">Preview</button>
                  <button type="button" onClick={() => downloadSvg(q)} className="px-2.5 py-1 border rounded-lg text-xs">Download</button>
                  <button type="button" onClick={() => toggle(q._id)} className="px-2.5 py-1 border rounded-lg text-xs">{q.isActive ? 'Disable' : 'Enable'}</button>
                  <button type="button" onClick={() => remove(q._id)} className="px-2.5 py-1 border border-rose-200 text-rose-600 rounded-lg text-xs">Delete</button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal open={Boolean(previewQr)} onClose={() => setPreviewQr(null)} title={previewQr?.label || 'QR Preview'} maxWidth="max-w-sm">
        {previewQr && (
          <div className="text-center space-y-4">
            <div className="p-6 rounded-2xl border-4 inline-block bg-white" style={{ borderColor: previewQr.accentColor || '#0284c7' }}>
              <svg className="w-36 h-36 mx-auto text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                <rect x="6" y="6" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" /><rect x="14" y="14" width="12" height="12" />
                <rect x="66" y="6" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" /><rect x="74" y="14" width="12" height="12" />
                <rect x="6" y="66" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" /><rect x="14" y="74" width="12" height="12" />
                <rect x="42" y="42" width="16" height="16" fill={previewQr.accentColor || '#0284c7'} />
                <rect x="66" y="66" width="12" height="12" /><rect x="82" y="82" width="12" height="12" />
              </svg>
              <div className="text-xs font-bold mt-2">{previewQr.label}</div>
              <div className="text-[10px] text-slate-400">Scan to order • {previewQr.token}</div>
            </div>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => window.print()} className="px-4 py-2 border rounded-xl text-xs font-semibold">Print QR</button>
              <button type="button" onClick={() => downloadSvg(previewQr)} className="px-4 py-2 bg-sky-600 text-white rounded-xl text-xs font-semibold">Download SVG</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const ORDER_TABS = ['All', 'New', 'Accepted', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Completed', 'Cancelled'];

export function OrdersPage() {
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [form, setForm] = useState({ orderType: 'Dine-in', tableCode: 'T1', customerName: '', customerPhone: '', deliveryAddress: '', itemId: '', qty: 1, specialInstructions: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const [oRes, mRes, dRes] = await Promise.all([
        apiFetch(`/api/v1/orders${q}`),
        apiFetch('/api/v1/menu').catch(() => ({ items: [] })),
        apiFetch('/api/v1/crm/delivery/partners').catch(() => ({ partners: [] })),
      ]);
      setOrders(oRes.orders || []);
      const avail = (mRes.items || []).filter((i) => i.isAvailable);
      setMenuItems(avail);
      setPartners(dRes.partners || []);
      if (!form.itemId && avail.length) setForm((f) => ({ ...f, itemId: avail[0]._id }));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify, form.itemId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const socket = io();
    socket.on('order:created', () => load());
    socket.on('order:updated', () => load());
    return () => socket.disconnect();
  }, [load]);

  const createOrder = async (e) => {
    e.preventDefault();
    const item = menuItems.find((m) => m._id === form.itemId);
    if (!item) return notify('Select a menu item', 'error');
    try {
      await apiFetch('/api/v1/orders', {
        method: 'POST',
        body: JSON.stringify({
          branchId,
          orderType: form.orderType,
          tableCode: form.orderType === 'Dine-in' || form.orderType === 'QR Table' ? form.tableCode : '',
          customerName: form.customerName || 'Walk-in Guest',
          customerPhone: form.customerPhone,
          deliveryAddress: form.deliveryAddress,
          deliveryChargePaise: form.orderType === 'Delivery' ? 4000 : 0,
          specialInstructions: form.specialInstructions,
          items: [{ menuItemId: item._id, name: item.name, qty: Number(form.qty), pricePaise: item.discountPricePaise || item.pricePaise, station: item.station || 'Main Kitchen' }],
        }),
      });
      notify('Order created');
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const setStatus = async (id, status) => {
    try {
      await apiFetch(`/api/v1/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      notify(`Order ${status}`);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const assignPartner = async (orderId, partnerId) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/assign-delivery`, { method: 'PATCH', body: JSON.stringify({ deliveryPartnerId: partnerId, deliveryStatus: 'Assigned' }) });
      notify('Delivery partner assigned');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filtered = orders.filter((o) => {
    if (tab !== 'All' && o.status !== tab) return false;
    if (typeFilter !== 'All' && o.orderType !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Online & Table Orders"
        subtitle="Manage Dine-in, Takeaway, Delivery, and QR orders synced in real time with Kitchen Display."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">
            + Create Order
          </button>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {ORDER_TABS.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${tab === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={filtered}
          searchKeys={['orderNumber', 'customerName', 'tableCode', 'orderType']}
          toolbar={
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 border rounded-xl text-xs bg-white">
              <option value="All">All Order Types</option>
              {['Dine-in', 'Takeaway', 'Delivery', 'QR Table'].map((x) => <option key={x}>{x}</option>)}
            </select>
          }
          columns={[
            { key: 'orderNumber', label: 'Order #', render: (o) => <div><div className="font-bold">{o.orderNumber}</div><div className="text-[11px] text-slate-400">{o.orderType} {o.tableCode ? `• ${o.tableCode}` : ''}</div></div> },
            { key: 'customerName', label: 'Customer', render: (o) => <div><div className="font-medium">{o.customerName}</div><div className="text-[11px] text-slate-400">{o.customerPhone}</div></div> },
            { key: 'items', label: 'Items', render: (o) => <div className="text-xs text-slate-600">{(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}</div> },
            { key: 'totalPaise', label: 'Total', render: (o) => <div><div className="font-bold">{formatRupees(o.totalPaise)}</div><StatusBadge label={o.paymentStatus} /></div> },
            { key: 'status', label: 'Status', render: (o) => <StatusBadge label={o.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (o) => (
                <div className="flex flex-wrap justify-end gap-1.5">
                  {o.status === 'New' && <button type="button" onClick={() => setStatus(o._id, 'Accepted')} className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px]">Accept</button>}
                  {o.status === 'Accepted' && <button type="button" onClick={() => setStatus(o._id, 'Preparing')} className="px-2.5 py-1 rounded bg-amber-500 text-white text-[11px]">Prepare</button>}
                  {o.status === 'Preparing' && <button type="button" onClick={() => setStatus(o._id, 'Ready')} className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px]">Ready</button>}
                  {o.orderType === 'Delivery' && o.status === 'Ready' && (
                    <select value={o.deliveryPartnerId || ''} onChange={(e) => assignPartner(o._id, e.target.value)} className="px-2 py-1 border rounded text-[11px] bg-white">
                      <option value="">Assign rider...</option>
                      {partners.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                    </select>
                  )}
                  {['Ready', 'Out for Delivery', 'Delivered'].includes(o.status) && (
                    <button type="button" onClick={() => setStatus(o._id, 'Completed')} className="px-2.5 py-1 rounded bg-slate-800 text-white text-[11px]">Complete</button>
                  )}
                  <button type="button" onClick={() => setSelectedOrder(o)} className="px-2.5 py-1 border rounded text-[11px]">Receipt</button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Order">
        <form onSubmit={createOrder} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Order Type</label><select value={form.orderType} onChange={(e) => setForm({ ...form, orderType: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option>Dine-in</option><option>Takeaway</option><option>Delivery</option><option>QR Table</option></select></div>
            <div><label className="block font-semibold mb-1">Table Code</label><input value={form.tableCode} onChange={(e) => setForm({ ...form, tableCode: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Customer Name</label><input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Guest name" className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Phone</label><input value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          {form.orderType === 'Delivery' && (
            <div><label className="block font-semibold mb-1">Delivery Address</label><input value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2"><label className="block font-semibold mb-1">Dish</label><select value={form.itemId} onChange={(e) => setForm({ ...form, itemId: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{menuItems.map((m) => <option key={m._id} value={m._id}>{m.name} ({formatRupees(m.discountPricePaise || m.pricePaise)})</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Qty</label><input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div><label className="block font-semibold mb-1">Special Instructions</label><input value={form.specialInstructions} onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Place Order</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title={`Receipt • ${selectedOrder?.orderNumber || ''}`} maxWidth="max-w-sm">
        {selectedOrder && (
          <div className="space-y-3 text-xs">
            <div className="text-slate-500">{selectedOrder.customerName} • {selectedOrder.orderType} {selectedOrder.tableCode ? `(${selectedOrder.tableCode})` : ''}</div>
            <div className="border-y py-2 space-y-1">
              {selectedOrder.items.map((i, idx) => (
                <div key={idx} className="flex justify-between"><span>{i.qty}× {i.name}</span><span>{formatRupees(i.pricePaise * i.qty)}</span></div>
              ))}
            </div>
            <div className="flex justify-between font-bold text-sm"><span>Total</span><span>{formatRupees(selectedOrder.totalPaise)}</span></div>
            <button type="button" onClick={() => window.print()} className="w-full py-2 bg-slate-900 text-white rounded-xl font-semibold">Print Receipt</button>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function KdsPage() {
  const { activeBranchId, notify } = useOwner();
  const [station, setStation] = useState('All');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const data = await apiFetch(`/api/v1/orders/kds${q}`);
      setTickets(data.tickets || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const socket = io();
    socket.on('order:created', () => load());
    socket.on('order:updated', () => load());
    return () => socket.disconnect();
  }, [load]);

  const updateOrderStatus = async (id, status) => {
    try {
      await apiFetch(`/api/v1/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const updateItemStatus = async (orderId, itemId, prepStatus) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/items/${itemId}/status`, { method: 'PATCH', body: JSON.stringify({ prepStatus }) });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const stations = ['All', 'Main Kitchen', 'Tandoor', 'Grill', 'Bar', 'Dessert'];
  const visible = tickets.filter((t) => station === 'All' || t.items?.some((i) => i.station === station));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kitchen Display System (KDS)"
        subtitle="Live order tickets routed by kitchen station with item-level prep tracking."
        actions={
          <select value={station} onChange={(e) => setStation(e.target.value)} className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold">
            {stations.map((s) => <option key={s}>{s}</option>)}
          </select>
        }
      />

      {loading ? <LoadingSpinner /> : visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          No active kitchen tickets. Accepted orders appear here automatically.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {visible.map((t) => {
            const mins = Math.max(1, Math.round((Date.now() - new Date(t.createdAt).getTime()) / 60000));
            const delayed = mins > 20;
            return (
              <div key={t._id} className={`bg-white p-5 rounded-2xl border shadow-xs space-y-3 ${delayed ? 'border-rose-300 ring-1 ring-rose-200' : 'border-slate-200'}`}>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm">{t.orderNumber} • {t.tableCode || t.orderType}</span>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${delayed ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{mins}m</span>
                    <StatusBadge label={t.status} />
                  </div>
                </div>
                {t.specialInstructions && <div className="p-2 rounded-lg bg-amber-50 text-amber-800 text-[11px]">Note: {t.specialInstructions}</div>}
                <div className="divide-y divide-slate-100 text-xs">
                  {(t.items || []).map((it) => (
                    <div key={it._id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold">{it.qty}× {it.name}</div>
                        <div className="text-[10px] text-slate-400">{it.station}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateItemStatus(t._id, it._id, it.prepStatus === 'Ready' ? 'Preparing' : 'Ready')}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${it.prepStatus === 'Ready' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}
                      >
                        {it.prepStatus || 'Pending'}
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  {t.status === 'Accepted' && <button type="button" onClick={() => updateOrderStatus(t._id, 'Preparing')} className="flex-1 py-2 bg-amber-500 text-white rounded-xl text-xs font-semibold">Start Preparing</button>}
                  {t.status !== 'Ready' && <button type="button" onClick={() => updateOrderStatus(t._id, 'Ready')} className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold">Mark Ready</button>}
                  <button type="button" onClick={() => window.print()} className="px-3 py-2 border rounded-xl text-xs font-semibold">Print KOT</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
