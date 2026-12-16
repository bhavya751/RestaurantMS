import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, formatRupees, useOwner } from '../api.js';
import { PageHeader, StatCard, StatusBadge, LoadingSpinner } from '../components/OwnerUI.jsx';

export function OwnerDashboard() {
  const navigate = useNavigate();
  const { restaurant, activeBranchId, notify } = useOwner();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const res = await apiFetch(`/api/v1/reports/overview${q}`);
      setData(res);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingSpinner label="Loading live restaurant overview..." />;

  const k = data?.kpis || {};
  const maxBar = Math.max(1, ...(data?.dailyChart || []).map((d) => d.revenuePaise));

  return (
    <div className="space-y-6">
      <PageHeader
        title={restaurant?.name || 'Owner Dashboard'}
        subtitle="Real-time business overview across orders, bookings, tables, revenue, and stock alerts."
        actions={
          <>
            <button type="button" onClick={() => navigate('/owner/orders')} className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ New Order</button>
            <button type="button" onClick={() => navigate('/owner/bookings')} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">+ Booking</button>
            <button type="button" onClick={() => navigate('/owner/table-board')} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">Live Tables</button>
            <button type="button" onClick={() => navigate('/owner/kds')} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">Open KDS</button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Revenue" value={formatRupees(k.totalRevenuePaise)} accent="text-emerald-600" sub={`Est. Profit: ${formatRupees(k.estimatedProfitPaise)}`} />
        <StatCard label="Today's Sales" value={formatRupees(k.todaySalesPaise)} accent="text-sky-600" sub={`${k.pendingOrders || 0} pending • ${k.completedOrders || 0} completed`} />
        <StatCard label="Total Orders / Bookings" value={`${k.totalOrders || 0} / ${k.totalBookings || 0}`} sub={`${k.totalCustomers || 0} customers`} />
        <StatCard label="Active Tables" value={`${k.activeTables || 0} / ${k.totalTables || 0}`} accent="text-amber-600" sub={`${data?.lowStockAlerts?.length || 0} low stock alerts`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">7-Day Revenue Trend</h2>
            <span className="text-xs text-slate-400">Live from paid invoices</span>
          </div>
          <div className="h-44 flex items-end gap-3 pt-4">
            {(data?.dailyChart || []).map((bar) => (
              <div key={bar.label} className="flex-1 h-full flex flex-col justify-end items-center gap-1.5">
                <div className="text-[10px] text-slate-500 font-medium">{bar.revenuePaise > 0 ? formatRupees(bar.revenuePaise) : ''}</div>
                <div
                  className={`w-full rounded-t-lg transition-all ${bar.revenuePaise > 0 ? 'bg-sky-500' : 'bg-slate-200/60'}`}
                  style={{ height: bar.revenuePaise > 0 ? `${Math.max(8, Math.round((bar.revenuePaise / maxBar) * 100))}%` : '2px' }}
                />
                <div className="text-[11px] font-semibold text-slate-500">{bar.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Best-Selling Dishes</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {(data?.bestSelling || []).length === 0 ? (
              <div className="py-6 text-slate-400 text-center">No dish sales recorded yet.</div>
            ) : (
              data.bestSelling.map((d) => (
                <div key={d.name} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-800">{d.name}</div>
                    <div className="text-[11px] text-slate-400">{d.qty} sold</div>
                  </div>
                  <div className="font-bold text-slate-900">{formatRupees(d.revenuePaise)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
            <button type="button" onClick={() => navigate('/owner/orders')} className="text-xs font-semibold text-sky-600 hover:underline">View all</button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {(data?.recentOrders || []).map((o) => (
              <div key={o._id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">{o.orderNumber} • {o.customerName}</div>
                  <div className="text-[11px] text-slate-400">{o.orderType} {o.tableCode ? `• ${o.tableCode}` : ''} • {o.items?.length || 0} items</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{formatRupees(o.totalPaise)}</span>
                  <StatusBadge label={o.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Low Stock Alerts</h2>
              <button type="button" onClick={() => navigate('/owner/inventory')} className="text-xs font-semibold text-sky-600 hover:underline">Manage</button>
            </div>
            {(data?.lowStockAlerts || []).length === 0 ? (
              <div className="text-xs text-emerald-600 font-medium">All ingredient stocks are healthy.</div>
            ) : (
              <div className="space-y-2 text-xs">
                {data.lowStockAlerts.map((ing) => (
                  <div key={ing._id} className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between">
                    <span className="font-semibold text-rose-800">{ing.name}</span>
                    <span className="font-bold text-rose-700">{ing.stockQty} {ing.unit} left</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Recent Transactions</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {(data?.recentTransactions || []).map((b) => (
                <div key={b._id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{b.billNumber}</div>
                    <div className="text-[11px] text-slate-400">{b.customerName}</div>
                  </div>
                  <div className="font-bold text-emerald-600">{formatRupees(b.totalPaise)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OnboardingWizard() {
  const { restaurant, completion, refreshContext, notify } = useOwner();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    restaurantType: 'Casual Dining',
    cuisines: 'Indian, Continental',
    description: '',
    contact: { phone: '', email: '' },
    address: { line1: '', city: '', state: '', pincode: '' },
    hours: { openTime: '11:00', closeTime: '23:00', weeklyHolidays: [] },
    taxConfig: { gstNumber: '', defaultGstBps: 500 },
    paymentConfig: { upiId: '', acceptCash: true, acceptUpi: true, acceptCard: true },
  });

  useEffect(() => {
    if (restaurant) {
      setForm({
        name: restaurant.name || '',
        restaurantType: restaurant.restaurantType || 'Casual Dining',
        cuisines: (restaurant.cuisines || []).join(', '),
        description: restaurant.description || '',
        contact: restaurant.contact || { phone: '', email: '' },
        address: restaurant.address || { line1: '', city: '', state: '', pincode: '' },
        hours: restaurant.hours || { openTime: '11:00', closeTime: '23:00', weeklyHolidays: [] },
        taxConfig: restaurant.taxConfig || { gstNumber: '', defaultGstBps: 500 },
        paymentConfig: restaurant.paymentConfig || { upiId: '', acceptCash: true, acceptUpi: true, acceptCard: true },
      });
    }
  }, [restaurant]);

  const saveStep = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      cuisines: form.cuisines.split(',').map((c) => c.trim()).filter(Boolean),
    };
    try {
      if (restaurant?._id) {
        await apiFetch(`/api/v1/tenants/${restaurant._id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        notify('Onboarding profile updated');
      } else {
        await apiFetch('/api/v1/tenants/onboarding', { method: 'POST', body: JSON.stringify(payload) });
        notify('Restaurant created & published');
      }
      await refreshContext();
      if (step < 4) setStep(step + 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const togglePublish = async () => {
    if (!restaurant?._id) return;
    try {
      await apiFetch(`/api/v1/tenants/${restaurant._id}/publish`, { method: 'POST' });
      notify('Restaurant publish status updated');
      await refreshContext();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const pct = completion?.percent ?? (restaurant ? 60 : 0);

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Restaurant Onboarding Wizard"
        subtitle="Complete your restaurant profile, hours, GST & payment setup, and publish live."
        actions={
          restaurant && (
            <button type="button" onClick={togglePublish} className={`px-4 py-2 rounded-xl text-xs font-semibold text-white ${restaurant.status === 'Published' ? 'bg-amber-600' : 'bg-emerald-600'}`}>
              {restaurant.status === 'Published' ? 'Unpublish Restaurant' : 'Publish Restaurant'}
            </button>
          )
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex justify-between items-center text-xs font-semibold">
          <span>Setup Completion</span>
          <span className="text-sky-600">{pct}% Complete</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-sky-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          {[
            [1, '1. Basic Info'],
            [2, '2. Contact & Hours'],
            [3, '3. GST & Payments'],
            [4, '4. Profile Preview'],
          ].map(([n, lbl]) => (
            <button key={n} type="button" onClick={() => setStep(n)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${step === n ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {step === 4 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{form.name || 'Your Restaurant'}</h2>
              <p className="text-slate-500">{form.restaurantType} • {form.cuisines}</p>
            </div>
            <StatusBadge label={restaurant?.status || 'Draft'} />
          </div>
          <p className="text-slate-600">{form.description || 'No description added yet.'}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t">
            <div><span className="text-slate-400 block">Address</span><strong>{form.address.line1}, {form.address.city}</strong></div>
            <div><span className="text-slate-400 block">Hours</span><strong>{form.hours.openTime} – {form.hours.closeTime}</strong></div>
            <div><span className="text-slate-400 block">GSTIN / UPI</span><strong>{form.taxConfig.gstNumber || '—'} / {form.paymentConfig.upiId || '—'}</strong></div>
          </div>
        </div>
      ) : (
        <form onSubmit={saveStep} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Restaurant Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Restaurant Type</label><input value={form.restaurantType} onChange={(e) => setForm({ ...form, restaurantType: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Cuisines (comma separated)</label><input value={form.cuisines} onChange={(e) => setForm({ ...form, cuisines: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Description</label><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Phone</label><input value={form.contact.phone} onChange={(e) => setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Email</label><input value={form.contact.email} onChange={(e) => setForm({ ...form, contact: { ...form.contact, email: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Street Address</label><input value={form.address.line1} onChange={(e) => setForm({ ...form, address: { ...form.address, line1: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">City</label><input value={form.address.city} onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Pincode</label><input value={form.address.pincode} onChange={(e) => setForm({ ...form, address: { ...form.address, pincode: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Opening Hour</label><input type="time" value={form.hours.openTime} onChange={(e) => setForm({ ...form, hours: { ...form.hours, openTime: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Closing Hour</label><input type="time" value={form.hours.closeTime} onChange={(e) => setForm({ ...form, hours: { ...form.hours, closeTime: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">GSTIN</label><input value={form.taxConfig.gstNumber} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, gstNumber: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Default GST (bps, 500 = 5%)</label><input type="number" value={form.taxConfig.defaultGstBps} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, defaultGstBps: Number(e.target.value) } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Merchant UPI ID</label><input value={form.paymentConfig.upiId} onChange={(e) => setForm({ ...form, paymentConfig: { ...form.paymentConfig, upiId: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="submit" className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold">Save &amp; Continue →</button>
          </div>
        </form>
      )}
    </div>
  );
}
