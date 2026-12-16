import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, exportCsv, formatRupees, useOwner } from '../api.js';
import { PageHeader, StatCard, DataTable, Modal, StatusBadge, LoadingSpinner, CustomDatePicker } from '../components/OwnerUI.jsx';

export function OffersPage() {
  const { notify } = useOwner();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', code: '', offerType: 'Coupon', discountKind: 'Percentage', discountValue: 15, minOrderRupees: 500, expiresAt: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/crm/offers');
      setOffers(res.offers || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const createOffer = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/crm/offers', {
        method: 'POST',
        body: JSON.stringify({ ...form, minOrderPaise: Number(form.minOrderRupees || 0) * 100, expiresAt: form.expiresAt || null }),
      });
      notify('Offer created');
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggle = async (offer) => {
    try {
      await apiFetch(`/api/v1/crm/offers/${offer._id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !offer.isActive }) });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Offers & Promotions"
        subtitle="Create discount coupons, festival offers, happy hours, combos, and loyalty rewards."
        actions={<button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ Create Offer</button>}
      />

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={offers}
          searchKeys={['title', 'code', 'offerType']}
          columns={[
            { key: 'title', label: 'Offer', render: (o) => <div><div className="font-semibold">{o.title}</div><div className="text-[11px] text-slate-400">{o.offerType} • Min {formatRupees(o.minOrderPaise)}</div></div> },
            { key: 'code', label: 'Code', render: (o) => <span className="font-mono font-bold text-sky-700">{o.code}</span> },
            { key: 'discountValue', label: 'Discount', render: (o) => <span className="font-bold">{o.discountKind === 'Percentage' ? `${o.discountValue}%` : `₹${o.discountValue}`} OFF</span> },
            { key: 'isActive', label: 'Status', render: (o) => <button type="button" onClick={() => toggle(o)}><StatusBadge label={o.isActive ? 'Active' : 'Inactive'} /></button> },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Offer / Coupon">
        <form onSubmit={createOffer} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Offer Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Diwali Feast 20%" className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Promo Code *</label><input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="DIWALI20" className="w-full px-3 py-2 border rounded-xl uppercase" /></div>
            <div><label className="block font-semibold mb-1">Offer Type</label><select value={form.offerType} onChange={(e) => setForm({ ...form, offerType: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{['Coupon', 'Festival', 'Happy Hour', 'Combo', 'Loyalty'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Discount Kind</label><select value={form.discountKind} onChange={(e) => setForm({ ...form, discountKind: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option>Percentage</option><option>Fixed</option></select></div>
            <div><label className="block font-semibold mb-1">Discount Value</label><input type="number" min="1" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Expiry Date</label><CustomDatePicker value={form.expiresAt} onChange={(val) => setForm({ ...form, expiresAt: val })} placeholder="dd-mm-yyyy" placement="top" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Create Offer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ReviewsPage() {
  const { notify } = useOwner();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyModal, setReplyModal] = useState(null);
  const [replyText, setReplyText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/crm/reviews');
      setReviews(res.reviews || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const sendReply = async (e) => {
    e.preventDefault();
    if (!replyModal) return;
    try {
      await apiFetch(`/api/v1/crm/reviews/${replyModal._id}/reply`, { method: 'PATCH', body: JSON.stringify({ reply: replyText, status: 'Replied' }) });
      notify('Reply posted');
      setReplyModal(null);
      setReplyText('');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0';

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews & Feedback" subtitle="View customer ratings, complaints, and reply directly to feedback." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Average Rating" value={`★ ${avgRating}`} accent="text-amber-500" />
        <StatCard label="Total Reviews" value={reviews.length} />
        <StatCard label="Pending Replies" value={reviews.filter((r) => r.status === 'Open').length} />
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-xs">
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-bold text-sm">{r.customerName}</span>
                  <span className="ml-2 text-amber-500 font-bold text-xs">{'★'.repeat(r.rating)}</span>
                </div>
                <StatusBadge label={r.status} />
              </div>
              <p className="text-xs text-slate-600">{r.comment}</p>
              {r.reply ? (
                <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl text-xs text-sky-900">
                  <strong>Your Reply:</strong> {r.reply}
                </div>
              ) : (
                <button type="button" onClick={() => setReplyModal(r)} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                  Reply
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(replyModal)} onClose={() => setReplyModal(null)} title={`Reply to ${replyModal?.customerName || ''}`}>
        <form onSubmit={sendReply} className="space-y-3 text-xs">
          <textarea required rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write your response..." className="w-full px-3 py-2 border rounded-xl" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReplyModal(null)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Post Reply</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function DeliveryPage() {
  const { notify } = useOwner();
  const [partners, setPartners] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', vehicleType: 'Bike', partnerType: 'In-house' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/crm/delivery/partners');
      setPartners(res.partners || []);
      setOrders(res.deliveryOrders || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const addPartner = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/crm/delivery/partners', { method: 'POST', body: JSON.stringify(form) });
      notify('Delivery partner added');
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const updateDelivery = async (orderId, deliveryStatus) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/assign-delivery`, { method: 'PATCH', body: JSON.stringify({ deliveryStatus }) });
      notify(`Delivery marked ${deliveryStatus}`);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Management"
        subtitle="Manage delivery riders, track active dispatches, and monitor delivery performance."
        actions={<button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ Add Delivery Partner</button>}
      />

      {loading ? <LoadingSpinner /> : (
        <>
          <DataTable
            rows={partners}
            searchKeys={['name', 'phone', 'vehicleType']}
            columns={[
              { key: 'name', label: 'Rider', render: (p) => <div><div className="font-semibold">{p.name}</div><div className="text-[11px] text-slate-400">{p.phone} • {p.vehicleType}</div></div> },
              { key: 'partnerType', label: 'Type' },
              { key: 'deliveriesCompleted', label: 'Deliveries', render: (p) => <span className="font-bold">{p.deliveriesCompleted || 0}</span> },
              { key: 'status', label: 'Status', render: (p) => <StatusBadge label={p.status} /> },
            ]}
          />

          <DataTable
            rows={orders}
            searchKeys={['orderNumber', 'customerName', 'deliveryAddress']}
            columns={[
              { key: 'orderNumber', label: 'Order #', render: (o) => <span className="font-bold">{o.orderNumber}</span> },
              { key: 'customerName', label: 'Customer / Address', render: (o) => <div><div className="font-semibold">{o.customerName}</div><div className="text-[11px] text-slate-400">{o.deliveryAddress || 'No address'}</div></div> },
              { key: 'deliveryPartnerName', label: 'Rider', render: (o) => o.deliveryPartnerName || 'Unassigned' },
              { key: 'deliveryStatus', label: 'Delivery Status', render: (o) => <StatusBadge label={o.deliveryStatus || 'Unassigned'} /> },
              {
                key: 'actions',
                label: 'Update',
                align: 'right',
                render: (o) => (
                  <div className="flex justify-end gap-1.5">
                    {o.deliveryStatus !== 'Out for Delivery' && o.deliveryStatus !== 'Delivered' && (
                      <button type="button" onClick={() => updateDelivery(o._id, 'Out for Delivery')} className="px-2.5 py-1 bg-sky-600 text-white rounded text-xs">Dispatch</button>
                    )}
                    {o.deliveryStatus !== 'Delivered' && (
                      <button type="button" onClick={() => updateDelivery(o._id, 'Delivered')} className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs">Delivered</button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Delivery Staff">
        <form onSubmit={addPartner} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Phone *</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Vehicle</label><select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option>Bike</option><option>Scooter</option><option>Cycle</option></select></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Add Partner</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function NotificationsPage() {
  const { refreshContext, notify } = useOwner();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/crm/notifications');
      setNotes(res.notifications || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    await apiFetch(`/api/v1/crm/notifications/${id}/read`, { method: 'PATCH' });
    await Promise.all([load(), refreshContext()]);
  };

  const markAllRead = async () => {
    await apiFetch('/api/v1/crm/notifications/mark-all-read', { method: 'POST' });
    notify('All notifications marked read');
    await Promise.all([load(), refreshContext()]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications Center"
        subtitle="Alerts for new orders, bookings, low stock, payments, and customer feedback."
        actions={<button type="button" onClick={markAllRead} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold">Mark All Read</button>}
      />

      {loading ? <LoadingSpinner /> : (
        <div className="space-y-2.5">
          {notes.map((n) => (
            <div key={n._id} className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${n.isRead ? 'bg-white border-slate-200/80' : 'bg-sky-50/70 border-sky-200'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge label={n.category} />
                  <span className="font-bold text-sm text-slate-900">{n.title}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                <div className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              {!n.isRead && (
                <button type="button" onClick={() => markRead(n._id)} className="px-3 py-1.5 bg-sky-600 text-white rounded-xl text-xs font-semibold shrink-0">
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const { activeBranchId, notify } = useOwner();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeBranchId && activeBranchId !== 'all') params.set('branchId', activeBranchId);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const res = await apiFetch(`/api/v1/reports/analytics?${params.toString()}`);
      setData(res);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, from, to, notify]);

  useEffect(() => { load(); }, [load]);

  const exportSummary = () => {
    if (!data) return;
    exportCsv(
      'restaurant-analytics.csv',
      ['Branch', 'City', 'Orders', 'Revenue (INR)'],
      (data.branchSales || []).map((b) => [b.name, b.city, b.orders, Math.round(b.revenuePaise / 100)])
    );
  };

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Consolidated sales, profit & loss, GST, category, branch, staff, and customer reports."
        actions={
          <>
            <div className="w-36"><CustomDatePicker value={from} onChange={setFrom} placeholder="From date" placement="bottom" /></div>
            <div className="w-36"><CustomDatePicker value={to} onChange={setTo} placeholder="To date" placement="bottom" /></div>
            <button type="button" onClick={exportSummary} className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold">Export Excel (CSV)</button>
            <button type="button" onClick={() => window.print()} className="px-3.5 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">Export PDF</button>
          </>
        }
      />

      {loading ? <LoadingSpinner /> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Revenue" value={formatRupees(s.revenuePaise)} accent="text-emerald-600" />
            <StatCard label="Total Expenses" value={formatRupees(s.expensesPaise)} accent="text-rose-600" />
            <StatCard label="Estimated Net Profit" value={formatRupees(s.profitPaise)} accent={s.profitPaise >= 0 ? 'text-sky-600' : 'text-rose-600'} />
            <StatCard label="GST Collected" value={formatRupees(s.gstPaise)} sub={`Avg Order: ${formatRupees(s.avgOrderPaise)}`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold">Branch-wise Revenue</h2>
              <div className="divide-y text-xs">
                {(data?.branchSales || []).map((b) => (
                  <div key={b.branchId} className="py-2.5 flex justify-between"><span><strong>{b.name}</strong> ({b.city}) • {b.orders} orders</span><span className="font-bold text-emerald-600">{formatRupees(b.revenuePaise)}</span></div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold">Category-wise &amp; Payment Breakdown</h2>
              <div className="divide-y text-xs">
                {(data?.categorySales || []).map((c) => (
                  <div key={c.category} className="py-2 flex justify-between"><span>{c.category}</span><span className="font-bold">{formatRupees(c.amountPaise)}</span></div>
                ))}
                {(data?.paymentMethods || []).map((p) => (
                  <div key={p.method} className="py-2 flex justify-between text-sky-700"><span>Payment: {p.method}</span><span className="font-bold">{formatRupees(p.amountPaise)}</span></div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold">Top Selling Items</h2>
              <div className="divide-y text-xs">
                {(data?.topItems || []).map((t) => (
                  <div key={t.name} className="py-2 flex justify-between"><span>{t.name} ({t.qty} qty)</span><span className="font-bold">{formatRupees(t.revenuePaise)}</span></div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold">Staff Performance</h2>
              <div className="divide-y text-xs">
                {(data?.staffPerformance || []).map((st) => (
                  <div key={st.name} className="py-2 flex justify-between"><span><strong>{st.name}</strong> ({st.role})</span><span>{st.ordersHandled} orders • ★ {st.rating}</span></div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
