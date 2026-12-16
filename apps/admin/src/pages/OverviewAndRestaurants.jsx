import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch, formatInr, formatPaise } from '../api';
import { AdminDatePicker, AdminModal, EmptyState, ExportDropdown, FilterBar, PageHeader, PaginationBar, StatusBadge, SummaryRow, ToastBanner } from '../components/AdminUI';

export function AdminDashboard() {
  const [data, setData] = useState({ kpis: {}, analytics: { planDist: [], months: [], recentRestaurants: [], recentPayments: [], recentLogs: [] } });
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminFetch('/admin/kpis')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const k = data.kpis || {};
  const a = data.analytics || {};
  const maxRev = Math.max(1, ...(a.months || []).map((m) => m.revenueInr || 0));

  const primaryCards = [
    { label: 'Total Restaurants', value: k.total ?? 0, sub: `${k.published ?? 0} Active • ${k.suspended ?? 0} Suspended`, to: '/admin/applications' },
    { label: 'Pending Approvals', value: k.pending ?? 0, sub: `${k.rejected ?? 0} Rejected • ${k.archived ?? 0} Archived`, color: 'text-amber-600', to: '/admin/applications' },
    { label: 'Total Subscriptions', value: k.activeSubscriptions ?? 0, sub: `${k.activeTrials ?? 0} Active Trials • ${k.expiredSubscriptions ?? 0} Expired`, color: 'text-sky-600', to: '/admin/trials' },
    { label: 'Total Revenue', value: formatInr(k.totalRevenueInr), sub: `MRR: ${formatInr(k.mrrInr)}`, color: 'text-emerald-600', to: '/admin/payments' },
    { label: 'Pending / Failed Payments', value: `${k.pendingPayments ?? 0} / ${k.failedPayments ?? 0}`, sub: 'Needs attention', color: 'text-red-600', to: '/admin/payments' },
    { label: 'Open Support Tickets', value: k.openTickets ?? 0, sub: `Trial Conv: ${k.trialConversionRate ?? 0}%`, color: 'text-orange-600', to: '/admin/support' },
  ];

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Platform Overview"
        subtitle="Live multi-tenant analytics, revenue performance, and operational alerts."
      />

      {k.pending > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-amber-800">
            Pending Approval Alert: {k.pending} restaurant application{k.pending > 1 ? 's' : ''} awaiting verification and publication.
          </div>
          <Link to="/admin/applications" className="text-xs font-bold text-orange-600 hover:underline">Review Applications →</Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {primaryCards.map((c) => (
          <Link key={c.label} to={c.to} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-orange-300 transition block">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{c.label}</div>
            <div className={`text-3xl font-bold mt-2 ${c.color || 'text-slate-900'}`}>{loading ? '—' : c.value}</div>
            <div className="text-xs text-slate-500 mt-1">{c.sub}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-bold text-slate-900 text-sm">Revenue & Subscription Growth (6 Months)</h2>
              <p className="text-xs text-slate-500">Monthly platform billing receipts and new subscriptions</p>
            </div>
            <span className="text-xs font-semibold text-slate-500">Bookings: {k.bookings ?? 0} • Orders: {k.orders ?? 0} • Branches: {k.branches ?? 0}</span>
          </div>
          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {(a.months || []).map((m) => {
              const hPct = Math.max(10, Math.round(((m.revenueInr || 0) / maxRev) * 100));
              if (detail) {
    const r = detail.restaurant || detail;
    const stats = detail.stats || {};
    const setupSteps = [
      { label: 'Profile', done: Boolean(r.name) },
      { label: 'Branches', done: (stats.branches || 0) > 0 },
      { label: 'Menu', done: (stats.menuItems || 0) > 0 },
      { label: 'Tables', done: (stats.tables || 0) > 0 },
      { label: 'Staff', done: (stats.staff || 0) > 0 },
      { label: 'Tax & GST', done: Boolean(r.gstin) },
      { label: 'Published', done: r.status === 'Published' },
    ];
    const doneCount = setupSteps.filter((s) => s.done).length;
    const rawPhone = String(r.ownerPhone || r.phone || '9800000000');
    const maskedPhone = rawPhone.length >= 6 ? `${rawPhone.slice(0, 2)}XXX XXX${rawPhone.slice(-2)}` : rawPhone;

    return (
      <div className="space-y-5 pb-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 font-bold text-lg flex items-center justify-center">
              {(r.name || 'R').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900">{r.name}</h1>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Signed up {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} • Asia/Kolkata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setDetail(null); setShowPhone(false); }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            ← Back to Restaurants
          </button>
        </div>

        <ToastBanner toast={toast} onClear={() => setToast(null)} />

        {/* Setup Progress */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-800">Setup</span>
            <span className="text-slate-600">{doneCount} of {setupSteps.length} done</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${Math.round((doneCount / setupSteps.length) * 100)}%` }} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {setupSteps.map((s) => (
              <span key={s.label} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.done ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {s.done ? '✓' : '–'} {s.label}
              </span>
            ))}
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Staff</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.staff ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">1 owner • {Math.max(0, (stats.staff ?? 0) - 1)} staff</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Branches</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.branches ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">active locations</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Orders</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.orders ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">all time</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Tables</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.tables ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">configured</div>
          </div>
        </div>

        {/* Restaurant Profile */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Restaurant profile</h2>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Owner</span><span className="font-semibold text-slate-900">{r.ownerName} • {r.ownerEmail}</span></div>
            <div className="py-3 flex justify-between gap-4">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-slate-900">
                {showPhone ? rawPhone : maskedPhone}{' '}
                <button type="button" onClick={() => setShowPhone((v) => !v)} className="text-indigo-600 font-semibold ml-1.5 hover:underline">
                  {showPhone ? 'Hide' : 'Show'}
                </button>
              </span>
            </div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Address</span><span className="font-semibold text-slate-900">{[r.address?.street, r.address?.city, r.address?.state, r.address?.pincode].filter(Boolean).join(', ') || r.address?.city || '—'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">GSTIN</span><span className="font-semibold text-slate-900">{r.gstin || 'Not added'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Plan</span><span className="font-semibold text-slate-900">{r.planName || 'Standard'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Last active</span><span className="font-semibold text-slate-900">{r.updatedAt ? new Date(r.updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'}</span></div>
          </div>
        </div>

        {/* Restaurant Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Restaurant actions</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900">Approve &amp; Publish</div>
              <div className="text-[11px] text-slate-500">Activates the restaurant workspace and notifies the owner.</div>
            </div>
            <button type="button" onClick={() => updateStatus(r._id, 'Published')} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">
              Approve restaurant
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div>
              <div className="text-xs font-semibold text-slate-900">Send notification</div>
              <div className="text-[11px] text-slate-500">Send a direct message or welcome reminder to the owner.</div>
            </div>
            <button type="button" onClick={() => setNotifyTarget(r)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">
              Send message
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-rose-600">Danger zone</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900">{r.status === 'Suspended' ? 'Unsuspend restaurant' : 'Suspend restaurant'}</div>
              <div className="text-[11px] text-slate-500">Signs everyone in the restaurant out and pauses access until reactivated. No data is deleted.</div>
            </div>
            <button
              type="button"
              onClick={() => updateStatus(r._id, r.status === 'Suspended' ? 'Published' : 'Suspended')}
              className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
            >
              {r.status === 'Suspended' ? 'Reactivate' : 'Suspend restaurant'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
                <div key={m.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <div className="text-[10px] font-semibold text-slate-500">{m.revenueInr ? `₹${m.revenueInr}` : '₹0'}</div>
                  <div className="w-full max-w-[44px] bg-slate-100 rounded-xl h-28 flex items-end overflow-hidden">
                    <div className="w-full bg-orange-500 rounded-t-xl transition-all" style={{ height: `${hPct}%` }} />
                  </div>
                  <div className="text-xs font-semibold text-slate-700">{m.label}</div>
                  <div className="text-[10px] text-slate-400">{m.subscriptions} subs</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-sm">Plan-wise Distribution</h2>
          <div className="space-y-3">
            {(a.planDist || []).map((p) => {
              const totalPlans = Math.max(1, (a.planDist || []).reduce((s, x) => s + x.count, 0));
              const pct = Math.round((p.count / totalPlans) * 100);
              if (detail) {
    const r = detail.restaurant || detail;
    const stats = detail.stats || {};
    const setupSteps = [
      { label: 'Profile', done: Boolean(r.name) },
      { label: 'Branches', done: (stats.branches || 0) > 0 },
      { label: 'Menu', done: (stats.menuItems || 0) > 0 },
      { label: 'Tables', done: (stats.tables || 0) > 0 },
      { label: 'Staff', done: (stats.staff || 0) > 0 },
      { label: 'Tax & GST', done: Boolean(r.gstin) },
      { label: 'Published', done: r.status === 'Published' },
    ];
    const doneCount = setupSteps.filter((s) => s.done).length;
    const rawPhone = String(r.ownerPhone || r.phone || '9800000000');
    const maskedPhone = rawPhone.length >= 6 ? `${rawPhone.slice(0, 2)}XXX XXX${rawPhone.slice(-2)}` : rawPhone;

    return (
      <div className="space-y-5 pb-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 font-bold text-lg flex items-center justify-center">
              {(r.name || 'R').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900">{r.name}</h1>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Signed up {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} • Asia/Kolkata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setDetail(null); setShowPhone(false); }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            ← Back to Restaurants
          </button>
        </div>

        <ToastBanner toast={toast} onClear={() => setToast(null)} />

        {/* Setup Progress */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-800">Setup</span>
            <span className="text-slate-600">{doneCount} of {setupSteps.length} done</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${Math.round((doneCount / setupSteps.length) * 100)}%` }} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {setupSteps.map((s) => (
              <span key={s.label} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.done ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {s.done ? '✓' : '–'} {s.label}
              </span>
            ))}
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Staff</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.staff ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">1 owner • {Math.max(0, (stats.staff ?? 0) - 1)} staff</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Branches</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.branches ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">active locations</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Orders</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.orders ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">all time</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Tables</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.tables ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">configured</div>
          </div>
        </div>

        {/* Restaurant Profile */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Restaurant profile</h2>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Owner</span><span className="font-semibold text-slate-900">{r.ownerName} • {r.ownerEmail}</span></div>
            <div className="py-3 flex justify-between gap-4">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-slate-900">
                {showPhone ? rawPhone : maskedPhone}{' '}
                <button type="button" onClick={() => setShowPhone((v) => !v)} className="text-indigo-600 font-semibold ml-1.5 hover:underline">
                  {showPhone ? 'Hide' : 'Show'}
                </button>
              </span>
            </div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Address</span><span className="font-semibold text-slate-900">{[r.address?.street, r.address?.city, r.address?.state, r.address?.pincode].filter(Boolean).join(', ') || r.address?.city || '—'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">GSTIN</span><span className="font-semibold text-slate-900">{r.gstin || 'Not added'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Plan</span><span className="font-semibold text-slate-900">{r.planName || 'Standard'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Last active</span><span className="font-semibold text-slate-900">{r.updatedAt ? new Date(r.updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'}</span></div>
          </div>
        </div>

        {/* Restaurant Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Restaurant actions</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900">Approve &amp; Publish</div>
              <div className="text-[11px] text-slate-500">Activates the restaurant workspace and notifies the owner.</div>
            </div>
            <button type="button" onClick={() => updateStatus(r._id, 'Published')} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">
              Approve restaurant
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div>
              <div className="text-xs font-semibold text-slate-900">Send notification</div>
              <div className="text-[11px] text-slate-500">Send a direct message or welcome reminder to the owner.</div>
            </div>
            <button type="button" onClick={() => setNotifyTarget(r)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">
              Send message
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-rose-600">Danger zone</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900">{r.status === 'Suspended' ? 'Unsuspend restaurant' : 'Suspend restaurant'}</div>
              <div className="text-[11px] text-slate-500">Signs everyone in the restaurant out and pauses access until reactivated. No data is deleted.</div>
            </div>
            <button
              type="button"
              onClick={() => updateStatus(r._id, r.status === 'Suspended' ? 'Published' : 'Suspended')}
              className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
            >
              {r.status === 'Suspended' ? 'Reactivate' : 'Suspend restaurant'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
                <div key={p.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{p.name}</span>
                    <span className="text-slate-500">{p.count} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.max(6, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex justify-between">
            <span>Trial Conversion Rate</span>
            <span className="font-bold text-emerald-600">{k.trialConversionRate ?? 0}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-slate-900 text-sm">Recent Registrations</h3>
            <Link to="/admin/applications" className="text-xs font-semibold text-orange-600">View all</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(a.recentRestaurants || []).map((r) => (
              <div key={r._id} className="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <div className="font-semibold text-slate-800">{r.name}</div>
                  <div className="text-slate-400">{r.restaurantType || 'Restaurant'} • {r.currentPlanName || 'Smooth'}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-slate-900 text-sm">Recent Payments</h3>
            <Link to="/admin/payments" className="text-xs font-semibold text-orange-600">View all</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(a.recentPayments || []).map((p) => (
              <div key={p._id} className="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <div className="font-semibold text-slate-800">{p.restaurantName}</div>
                  <div className="text-slate-400">{p.transactionId} • {p.method}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-800">{formatPaise(p.amountPaise)}</div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-slate-900 text-sm">Recent Activities</h3>
            <Link to="/admin/audit" className="text-xs font-semibold text-orange-600">Audit log</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(a.recentLogs || []).map((l) => (
              <div key={l._id} className="py-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-800">{l.action}</span>
                  <span className="text-slate-400">{new Date(l.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="text-slate-500 truncate mt-0.5">{l.description || `${l.targetType} • ${l.actorName || 'Admin'}`}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminApplications() {
  const [apps, setApps] = useState([]);
  const [plans, setPlans] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [planFilter, setPlanFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [toast, setToast] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showPhone, setShowPhone] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [notifyForm, setNotifyForm] = useState({ title: '', message: '' });
  const [form, setForm] = useState({ name: '', ownerName: '', ownerEmail: '', ownerPhone: '', city: 'Bengaluru', restaurantType: 'Casual Dining', cuisines: 'Indian, Continental', planName: 'Smooth' });

  const load = async () => {
    const qs = new URLSearchParams();
    if (statusFilter !== 'All') qs.set('status', statusFilter);
    if (planFilter !== 'All') qs.set('plan', planFilter);
    if (search.trim()) qs.set('q', search.trim());
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    try {
      const [rRes, pRes] = await Promise.all([
        adminFetch(`/admin/applications?${qs.toString()}`),
        adminFetch('/admin/plans').catch(() => ({ plans: [] })),
      ]);
      setApps(rRes.applications || []);
      setPlans(pRes.plans || []);
      setSelectedIds([]);
      setPage(1);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [statusFilter, planFilter, dateFrom, dateTo]);

  const pageSize = 8;
  const filtered = useMemo(() => {
    if (!search.trim()) return apps;
    const q = search.toLowerCase();
    return apps.filter((a) => [a.name, a.ownerName, a.ownerEmail, a.address?.city].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [apps, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const summary = [
    { label: 'Total', value: apps.length },
    { label: 'Active', value: apps.filter((a) => a.status === 'Published').length, color: 'text-emerald-600' },
    { label: 'Pending', value: apps.filter((a) => a.status === 'Pending Review').length, color: 'text-amber-600' },
    { label: 'Needs Info', value: apps.filter((a) => a.status === 'Needs Info').length, color: 'text-sky-600' },
    { label: 'Suspended', value: apps.filter((a) => a.status === 'Suspended').length, color: 'text-red-600' },
    { label: 'Rejected', value: apps.filter((a) => a.status === 'Rejected').length, color: 'text-slate-600' },
  ];

  const review = async (id, status) => {
    let reason = '';
    if (status === 'Rejected' || status === 'Needs Info') {
      reason = window.prompt(`Enter ${status} note / document request for owner:`) || '';
      if (status === 'Rejected' && !reason.trim()) return;
    }
    try {
      await adminFetch(`/admin/applications/${id}/review`, { method: 'POST', body: JSON.stringify({ status, reason }) });
      setToast({ text: `Restaurant updated to ${status} and owner notified.` });
      load();
      if (detail?.restaurant?._id === id) openDetails(id);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const openDetails = async (target) => {
    const row = typeof target === 'string' ? apps.find((a) => a._id === target) || { _id: target } : target;
    try {
      const res = await adminFetch(`/admin/applications/${row._id}/details`);
      setDetail(res);
    } catch {
      setDetail({
        restaurant: row,
        owner: { name: row.ownerName || 'Restaurant Owner', email: row.ownerEmail || row.contact?.email || '—' },
        branches: [],
        staff: [],
        ordersCount: 0,
        bookingsCount: 0,
        payments: [],
        subscriptions: [],
        logs: [],
      });
    }
  };

  const assignPlan = async (id, plan) => {
    try {
      await adminFetch(`/admin/applications/${id}/plan`, { method: 'PATCH', body: JSON.stringify({ plan }) });
      setToast({ text: `Assigned ${plan} subscription plan.` });
      load();
      if (detail?.restaurant?._id === id) openDetails(id);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const impersonate = async (id, name) => {
    try {
      await adminFetch(`/admin/applications/${id}/impersonate`, { method: 'POST' });
      setToast({ text: `Admin impersonation session logged in Audit Log for ${name}.` });
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const bulkAction = async (action) => {
    try {
      await adminFetch('/admin/applications/bulk', { method: 'POST', body: JSON.stringify({ ids: selectedIds, action }) });
      setToast({ text: `Applied "${action}" to ${selectedIds.length} restaurants.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const createRestaurant = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/applications', { method: 'POST', body: JSON.stringify(form) });
      setCreateOpen(false);
      setForm({ name: '', ownerName: '', ownerEmail: '', ownerPhone: '', city: 'Bengaluru', restaurantType: 'Casual Dining', cuisines: 'Indian, Continental', planName: 'Smooth' });
      setToast({ text: 'Restaurant created with owner account, main branch, and 14-day trial.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await adminFetch(`/admin/applications/${editItem._id}`, { method: 'PATCH', body: JSON.stringify(editItem) });
      setEditItem(null);
      setToast({ text: 'Restaurant profile updated.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const sendNotification = async (e) => {
    e.preventDefault();
    try {
      await adminFetch(`/admin/applications/${notifyTarget._id}/notify`, { method: 'POST', body: JSON.stringify(notifyForm) });
      setNotifyTarget(null);
      setNotifyForm({ title: '', message: '' });
      setToast({ text: `Notification delivered to ${notifyTarget.name}.` });
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const toggleArchive = async (r) => {
    try {
      await adminFetch(`/admin/applications/${r._id}`, { method: 'PATCH', body: JSON.stringify({ isArchived: !r.isArchived }) });
      setToast({ text: r.isArchived ? 'Restaurant restored.' : 'Restaurant archived.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  if (detail) {
    const r = detail.restaurant || detail;
    const stats = detail.stats || {};
    const setupSteps = [
      { label: 'Profile', done: Boolean(r.name) },
      { label: 'Branches', done: (stats.branches || 0) > 0 },
      { label: 'Menu', done: (stats.menuItems || 0) > 0 },
      { label: 'Tables', done: (stats.tables || 0) > 0 },
      { label: 'Staff', done: (stats.staff || 0) > 0 },
      { label: 'Tax & GST', done: Boolean(r.gstin) },
      { label: 'Published', done: r.status === 'Published' },
    ];
    const doneCount = setupSteps.filter((s) => s.done).length;
    const rawPhone = String(r.ownerPhone || r.phone || '9800000000');
    const maskedPhone = rawPhone.length >= 6 ? `${rawPhone.slice(0, 2)}XXX XXX${rawPhone.slice(-2)}` : rawPhone;

    return (
      <div className="space-y-5 pb-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 font-bold text-lg flex items-center justify-center">
              {(r.name || 'R').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900">{r.name}</h1>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Signed up {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} • Asia/Kolkata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setDetail(null); setShowPhone(false); }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            ← Back to Restaurants
          </button>
        </div>

        <ToastBanner toast={toast} onClear={() => setToast(null)} />

        {/* Setup Progress */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-800">Setup</span>
            <span className="text-slate-600">{doneCount} of {setupSteps.length} done</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${Math.round((doneCount / setupSteps.length) * 100)}%` }} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {setupSteps.map((s) => (
              <span key={s.label} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.done ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {s.done ? '✓' : '–'} {s.label}
              </span>
            ))}
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Staff</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.staff ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">1 owner • {Math.max(0, (stats.staff ?? 0) - 1)} staff</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Branches</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.branches ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">active locations</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Orders</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.orders ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">all time</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Tables</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.tables ?? 0}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">configured</div>
          </div>
        </div>

        {/* Restaurant Profile */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Restaurant profile</h2>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Owner</span><span className="font-semibold text-slate-900">{r.ownerName} • {r.ownerEmail}</span></div>
            <div className="py-3 flex justify-between gap-4">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-slate-900">
                {showPhone ? rawPhone : maskedPhone}{' '}
                <button type="button" onClick={() => setShowPhone((v) => !v)} className="text-indigo-600 font-semibold ml-1.5 hover:underline">
                  {showPhone ? 'Hide' : 'Show'}
                </button>
              </span>
            </div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Address</span><span className="font-semibold text-slate-900">{[r.address?.street, r.address?.city, r.address?.state, r.address?.pincode].filter(Boolean).join(', ') || r.address?.city || '—'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">GSTIN</span><span className="font-semibold text-slate-900">{r.gstin || 'Not added'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Plan</span><span className="font-semibold text-slate-900">{r.planName || 'Standard'}</span></div>
            <div className="py-3 flex justify-between gap-4"><span className="text-slate-500">Last active</span><span className="font-semibold text-slate-900">{r.updatedAt ? new Date(r.updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'}</span></div>
          </div>
        </div>

        {/* Restaurant Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Restaurant actions</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900">Approve &amp; Publish</div>
              <div className="text-[11px] text-slate-500">Activates the restaurant workspace and notifies the owner.</div>
            </div>
            <button type="button" onClick={() => updateStatus(r._id, 'Published')} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">
              Approve restaurant
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div>
              <div className="text-xs font-semibold text-slate-900">Send notification</div>
              <div className="text-[11px] text-slate-500">Send a direct message or welcome reminder to the owner.</div>
            </div>
            <button type="button" onClick={() => setNotifyTarget(r)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">
              Send message
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-rose-600">Danger zone</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900">{r.status === 'Suspended' ? 'Unsuspend restaurant' : 'Suspend restaurant'}</div>
              <div className="text-[11px] text-slate-500">Signs everyone in the restaurant out and pauses access until reactivated. No data is deleted.</div>
            </div>
            <button
              type="button"
              onClick={() => updateStatus(r._id, r.status === 'Suspended' ? 'Published' : 'Suspended')}
              className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
            >
              {r.status === 'Suspended' ? 'Reactivate' : 'Suspend restaurant'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Restaurants & Applications"
        subtitle="Manage partner onboarding, verification approvals, branch limits, subscriptions, and compliance."
        actions={
          <>
            <ExportDropdown
              baseName="restaurants"
              title="Restaurants & Applications"
              headers={['Name', 'Owner', 'Email', 'Plan', 'Branches', 'Status']}
              rows={filtered.map((r) => [r.name, r.ownerName || 'Owner', r.ownerEmail || r.contact?.email || '', r.currentPlanName || 'Smooth', r.branchCount ?? 0, r.status])}
            />
            <button onClick={() => setCreateOpen(true)} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold">
              + Add Restaurant
            </button>
          </>
        }
      />

      <ToastBanner toast={toast} onClear={() => setToast(null)} />
      <SummaryRow cards={summary} />

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search name, owner, email, city..."
        tabs={['All', 'Pending Review', 'Published', 'Needs Info', 'Suspended', 'Rejected', 'Archived']}
        activeTab={statusFilter}
        onTab={setStatusFilter}
      >
        <div className="w-40">
          <AdminDatePicker
            value={dateFrom}
            onChange={(val) => { setDateFrom(val); setDateTo(''); }}
            placeholder="dd-mm-yyyy"
            placement="bottom"
          />
        </div>
      </FilterBar>

      {selectedIds.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-orange-800">{selectedIds.length} restaurant(s) selected</span>
          <div className="flex gap-2">
            <button onClick={() => bulkAction('Activate')} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold">Activate</button>
            <button onClick={() => bulkAction('Suspended')} className="px-3 py-1 rounded-lg bg-amber-600 text-white font-semibold">Suspend</button>
            <button onClick={() => bulkAction('Archive')} className="px-3 py-1 rounded-lg bg-slate-700 text-white font-semibold">Archive</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {paged.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs text-slate-500 font-semibold">
              <tr>
                <th className="p-3.5 w-8">
                  <input
                    type="checkbox"
                    checked={paged.length > 0 && paged.every((r) => selectedIds.includes(r._id))}
                    onChange={(e) => setSelectedIds(e.target.checked ? paged.map((r) => r._id) : [])}
                  />
                </th>
                <th className="p-3.5">Restaurant</th>
                <th className="p-3.5">Owner & Contact</th>
                <th className="p-3.5">Branches</th>
                <th className="p-3.5">Plan & Expiry</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(r._id)}
                      onChange={(e) => setSelectedIds(e.target.checked ? [...selectedIds, r._id] : selectedIds.filter((id) => id !== r._id))}
                    />
                  </td>
                  <td className="p-3.5">
                    <button onClick={() => openDetails(r)} className="font-semibold text-slate-900 hover:text-orange-600 text-left">{r.name}</button>
                    <div className="text-xs text-slate-500">{r.restaurantType || 'Casual Dining'} • {r.address?.city || 'India'}</div>
                  </td>
                  <td className="p-3.5 text-xs">
                    <div className="font-semibold text-slate-800">{r.ownerName || r.contact?.email || 'Owner'}</div>
                    <div className="text-slate-500">{r.ownerEmail || r.contact?.email || '—'}</div>
                  </td>
                  <td className="p-3.5 text-xs font-semibold text-slate-700">{r.branchCount ?? 0} branch(es)</td>
                  <td className="p-3.5 text-xs">
                    <select value={r.currentPlanName || 'Smooth'} onChange={(e) => assignPlan(r._id, e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold bg-white">
                      {(plans.length ? plans : [{ name: 'Standard' }, { name: 'Smooth' }, { name: 'Booster' }]).map((p) => (
                        <option key={p.name} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                    <div className="text-[11px] text-slate-400 mt-0.5">{r.subscriptionExpiry ? `Exp: ${new Date(r.subscriptionExpiry).toLocaleDateString()}` : (r.subscriptionStatus || 'Active')}</div>
                  </td>
                  <td className="p-3.5"><StatusBadge status={r.isArchived ? 'Archived' : r.status} /></td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => openDetails(r)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PaginationBar page={page} totalPages={totalPages} onPage={setPage} totalItems={filtered.length} />
      </div>

      {/* Add Restaurant Modal */}
      <AdminModal open={createOpen} onClose={() => setCreateOpen(false)} title="Add New Restaurant" subtitle="Creates restaurant tenant, owner account, default branch, and trial subscription.">
        <form onSubmit={createRestaurant} className="space-y-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Restaurant Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input required placeholder="Owner Name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input required type="email" placeholder="Owner Email *" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input placeholder="Phone" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <select value={form.planName} onChange={(e) => setForm({ ...form, planName: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              <option value="Standard">Standard</option>
              <option value="Smooth">Smooth</option>
              <option value="Booster">Booster</option>
            </select>
          </div>
          <input placeholder="Cuisines (comma separated)" value={form.cuisines} onChange={(e) => setForm({ ...form, cuisines: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Create Restaurant</button>
          </div>
        </form>
      </AdminModal>

      {/* Edit Restaurant Modal */}
      <AdminModal open={Boolean(editItem)} onClose={() => setEditItem(null)} title="Edit Restaurant">
        {editItem && (
          <form onSubmit={saveEdit} className="space-y-3 text-sm">
            <input required value={editItem.name} onChange={(e) => setEditItem({ ...editItem, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" placeholder="Restaurant Name" />
            <div className="grid grid-cols-2 gap-3">
              <input value={editItem.restaurantType} onChange={(e) => setEditItem({ ...editItem, restaurantType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Category" />
              <input value={editItem.city} onChange={(e) => setEditItem({ ...editItem, city: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="City" />
              <input value={editItem.email} onChange={(e) => setEditItem({ ...editItem, email: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Email" />
              <input value={editItem.phone} onChange={(e) => setEditItem({ ...editItem, phone: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Phone" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditItem(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Save Changes</button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Send Owner Notification */}
      <AdminModal open={Boolean(notifyTarget)} onClose={() => setNotifyTarget(null)} title={`Notify ${notifyTarget?.name || ''}`}>
        <form onSubmit={sendNotification} className="space-y-3 text-sm">
          <input required placeholder="Notification Title" value={notifyForm.title} onChange={(e) => setNotifyForm({ ...notifyForm, title: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <textarea required rows={3} placeholder="Message for restaurant owner..." value={notifyForm.message} onChange={(e) => setNotifyForm({ ...notifyForm, message: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNotifyTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Send Notification</button>
          </div>
        </form>
      </AdminModal>

      {/* Full Restaurant Details Modal */}
      <AdminModal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.restaurant?.name || 'Restaurant Details'} subtitle={`Owner: ${detail?.owner?.name || 'N/A'} (${detail?.owner?.email || 'N/A'})`} maxWidth="max-w-4xl">
        {detail && (
          <div className="space-y-4 text-xs">
            {/* All Restaurant Management Actions inside View Modal */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-600">Quick Actions</span>
              <div className="flex flex-wrap gap-1.5">
                {detail.restaurant.status !== 'Published' && (
                  <button onClick={() => review(detail.restaurant._id, 'Approved')} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">Approve</button>
                )}
                {detail.restaurant.status === 'Pending Review' && (
                  <button onClick={() => review(detail.restaurant._id, 'Needs Info')} className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 font-semibold">Docs</button>
                )}
                {detail.restaurant.status === 'Pending Review' && (
                  <button onClick={() => review(detail.restaurant._id, 'Rejected')} className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-semibold">Reject</button>
                )}
                {detail.restaurant.status !== 'Suspended' ? (
                  <button onClick={() => review(detail.restaurant._id, 'Suspended')} className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold">Suspend</button>
                ) : (
                  <button onClick={() => review(detail.restaurant._id, 'Approved')} className="px-3 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 font-semibold">Activate</button>
                )}
                <button
                  onClick={() => {
                    const r = detail.restaurant;
                    setEditItem({ _id: r._id, name: r.name, restaurantType: r.restaurantType || 'Casual Dining', city: r.address?.city || '', phone: detail.owner?.mobile || r.contact?.phone || '', email: detail.owner?.email || r.contact?.email || '' });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                >
                  Edit
                </button>
                <button onClick={() => setNotifyTarget(detail.restaurant)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold">Notify</button>
                <button onClick={() => impersonate(detail.restaurant._id, detail.restaurant.name)} className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold">Access</button>
                <button
                  onClick={async () => { await toggleArchive(detail.restaurant); setDetail(null); }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold"
                >
                  {detail.restaurant.isArchived ? 'Restore' : 'Archive'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Status</div><div className="mt-1"><StatusBadge status={detail.restaurant.status} /></div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Branches</div><div className="text-base font-bold mt-0.5">{detail.branches.length}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Staff Members</div><div className="text-base font-bold mt-0.5">{detail.staff.length}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Orders / Bookings</div><div className="text-base font-bold mt-0.5">{detail.ordersCount} / {detail.bookingsCount}</div></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-slate-900">Branches & Locations</div>
                {detail.branches.map((b) => (
                  <div key={b._id} className="flex justify-between py-1 border-b border-slate-100 last:border-none">
                    <span className="font-semibold">{b.name}</span>
                    <span className="text-slate-500">{b.city} • {b.area || 'Main'}</span>
                  </div>
                ))}
              </div>
              <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-slate-900">Payment & Subscription History</div>
                {detail.payments.length === 0 && <div className="text-slate-400">No payments recorded yet.</div>}
                {detail.payments.map((p) => (
                  <div key={p._id} className="flex justify-between py-1 border-b border-slate-100 last:border-none">
                    <span>{p.transactionId} ({p.planName})</span>
                    <span className="font-bold">{formatPaise(p.amountPaise)} • {p.status}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="font-bold text-slate-900">Recent Platform Activity</div>
              {detail.logs.length === 0 && <div className="text-slate-400">No activity recorded yet.</div>}
              {detail.logs.map((l) => (
                <div key={l._id} className="flex justify-between py-1 border-b border-slate-100 last:border-none">
                  <span><span className="font-semibold">{l.action}</span> — {l.description}</span>
                  <span className="text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
