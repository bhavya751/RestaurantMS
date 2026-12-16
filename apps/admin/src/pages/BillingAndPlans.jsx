import React, { useEffect, useMemo, useState } from 'react';
import { adminFetch, formatInr, formatPaise } from '../api';
import { AdminDatePicker, AdminModal, EmptyState, ExportDropdown, FilterBar, PageHeader, PaginationBar, StatusBadge, SummaryRow, ToastBanner } from '../components/AdminUI';

const DEFAULT_TRIAL_MODULES = [
  '2D Floor Designer',
  'Table Reservations',
  'QR Digital Menu',
  'Kitchen Display (KDS)',
  'Billing & GST Invoices',
  'Inventory & Recipes',
  'Online Orders & Delivery',
  'Multi-Branch Switcher',
  'Staff & Roles (RBAC)',
  'Customers & Offers',
  'P&L Reports & Export',
  'Priority Support',
];

const DEFAULT_TRIAL_PACKAGE = {
  durationDays: 14,
  maxUsers: 5,
  graceDays: 7,
  modules: DEFAULT_TRIAL_MODULES,
};

export function AdminTrials() {
  const [trials, setTrials] = useState([]);
  const [activeTab, setActiveTab] = useState('ending7');
  const [toast, setToast] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [convertForm, setConvertForm] = useState({ planName: 'Smooth', billingCycle: 'Monthly', paymentMethod: 'Razorpay UPI' });
  const [pkgOpen, setPkgOpen] = useState(false);
  const [pkgEditMode, setPkgEditMode] = useState(false);
  const [pkgSaved, setPkgSaved] = useState(DEFAULT_TRIAL_PACKAGE);
  const [pkgDraft, setPkgDraft] = useState(DEFAULT_TRIAL_PACKAGE);
  const [pkgMenu, setPkgMenu] = useState(null);
  const [customInput, setCustomInput] = useState({ field: null, value: '' });

  const load = async () => {
    try {
      const res = await adminFetch('/admin/trials');
      setTrials(res.trials || []);
      if (res.trialPackageConfig) {
        const merged = {
          durationDays: res.trialPackageConfig.durationDays || 14,
          maxUsers: res.trialPackageConfig.maxUsers ?? 5,
          graceDays: res.trialPackageConfig.graceDays ?? 7,
          modules: res.trialPackageConfig.modules?.length ? res.trialPackageConfig.modules : DEFAULT_TRIAL_MODULES,
        };
        setPkgSaved(merged);
        setPkgDraft(merged);
      }
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, []);

  const ending7 = useMemo(
    () => trials.filter((t) => ['Trial', 'Expiring Soon'].includes(t.status) && Number(t.daysLeft ?? 0) <= 7),
    [trials]
  );
  const endedReadOnly = useMemo(
    () => trials.filter((t) => t.status === 'Expired' || (['Trial', 'Expiring Soon'].includes(t.status) && Number(t.daysLeft ?? 0) === 0)),
    [trials]
  );
  const extended = useMemo(
    () => trials.filter((t) => Boolean(t.isExtended) || (t.extensionRequests || []).some((e) => e.status === 'Approved') || (t.status === 'Trial' && Number(t.daysLeft ?? 0) > 7)),
    [trials]
  );

  const visibleTrials = activeTab === 'ending7' ? ending7 : activeTab === 'ended' ? endedReadOnly : extended;
  const emptyText = activeTab === 'ending7'
    ? 'No trial ends in the next 7 days.'
    : activeTab === 'ended'
      ? 'No expired read-only trials.'
      : 'No extended trials yet.';

  const extendTrial = async (id, days) => {
    try {
      await adminFetch(`/admin/trials/${id}/extend`, { method: 'POST', body: JSON.stringify({ days }) });
      setToast({ text: `Extended trial by ${days} days & notified owner.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const convertToPaid = async (e) => {
    e.preventDefault();
    try {
      await adminFetch(`/admin/trials/${convertTarget._id}/convert`, { method: 'POST', body: JSON.stringify(convertForm) });
      setConvertTarget(null);
      setToast({ text: `${convertTarget.restaurantName} converted to paid ${convertForm.planName} & invoice generated.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const updateTrial = async (id, payload, msg) => {
    try {
      await adminFetch(`/admin/trials/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      setToast({ text: msg });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const saveTrialPackage = async () => {
    try {
      await adminFetch('/admin/trials/package-config', { method: 'PUT', body: JSON.stringify(pkgDraft) }).catch(async () => {
        await adminFetch('/admin/settings', { method: 'PUT', body: JSON.stringify({ defaultTrialDays: pkgDraft.durationDays, trialPackageConfig: pkgDraft }) });
      });
      setPkgSaved(pkgDraft);
      setPkgEditMode(false);
      setPkgMenu(null);
      setToast({ text: 'Trial package policies saved.' });
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const selectPkgOption = (field, val) => {
    setPkgEditMode(true);
    if (val === 'Custom') {
      setCustomInput({ field, value: String(pkgDraft[field] || '') });
      setPkgMenu(null);
      return;
    }
    setPkgDraft((prev) => ({ ...prev, [field]: Number(val) }));
    setCustomInput({ field: null, value: '' });
    setPkgMenu(null);
  };

  const duration = Number(pkgDraft.durationDays || 14);
  const grace = Number(pkgDraft.graceDays || 7);
  const maxU = Number(pkgDraft.maxUsers || 5);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Trials</h1>
        <button
          type="button"
          onClick={() => { setPkgDraft(pkgSaved); setPkgEditMode(false); setPkgMenu(null); setPkgOpen(true); }}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-2 shadow-2xs transition"
        >
          <svg className="w-4 h-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.9 4.3L18.2 9l-4.3 1.9L12 15.2l-1.9-4.3L5.8 9l4.3-1.9L12 3z" />
            <path d="M5 18l.8 1.8L7.6 20.6 5.8 21.4 5 23.2l-.8-1.8-1.8-.8 1.8-.8L5 18z" />
          </svg>
          <span>Trial package</span>
        </button>
      </div>

      <ToastBanner toast={toast} onClear={() => setToast(null)} />

      {/* 3 Clean Filter Pills (matches reference screenshot) */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ending7', label: `Ending in 7 days · ${ending7.length}` },
          { id: 'ended', label: `Trial ended · read-only · ${endedReadOnly.length}` },
          { id: 'extended', label: `Extended · ${extended.length}` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main Container Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {visibleTrials.length === 0 ? (
          <div className="py-10 px-6 text-center text-xs text-slate-500">{emptyText}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-left text-xs text-slate-500 font-semibold">
              <tr>
                <th className="p-4">Restaurant</th>
                <th className="p-4">Plan & Limits</th>
                <th className="p-4">Period</th>
                <th className="p-4">Days Left</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleTrials.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50/60">
                  <td className="p-4">
                    <div className="font-semibold text-slate-900">{t.restaurantName}</div>
                    <div className="text-xs text-slate-400">{t.ownerEmail || '—'}</div>
                  </td>
                  <td className="p-4 text-xs">
                    <div className="font-semibold text-slate-800">{t.planName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Max {t.featureLimits?.maxBranches || 2} branches • {t.featureLimits?.maxStaff || 15} staff</div>
                  </td>
                  <td className="p-4 text-xs text-slate-600">{new Date(t.startDate).toLocaleDateString()} → {new Date(t.endDate).toLocaleDateString()}</td>
                  <td className="p-4 font-bold text-slate-800">{t.daysLeft}d</td>
                  <td className="p-4"><StatusBadge status={t.status} /></td>
                  <td className="p-4 text-right">
                    <div className="inline-flex flex-wrap gap-1.5 justify-end">
                      <button onClick={() => extendTrial(t._id, 7)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50">+7d Extend</button>
                      <button onClick={() => updateTrial(t._id, { remind: true }, `Sent expiry reminder to ${t.restaurantName}`)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50">Remind</button>
                      {t.status !== 'Converted' && (
                        <button onClick={() => { setConvertTarget(t); setConvertForm({ planName: t.planName, billingCycle: 'Monthly', paymentMethod: 'Razorpay UPI' }); }} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold">Convert</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Trial Package Modal (matches second & third reference screenshots) */}
      {pkgOpen && (
        <div className="fixed inset-0 z-50 !mt-0 bg-slate-900/40 flex items-center justify-center p-4" onClick={() => { setPkgMenu(null); setPkgOpen(false); }}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden" onClick={(e) => { e.stopPropagation(); if (pkgMenu) setPkgMenu(null); }}>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <svg className="w-4 h-4 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                </svg>
                <span>Trial Package — RMS</span>
              </div>
              <button type="button" onClick={() => setPkgOpen(false)} className="text-slate-400 hover:text-slate-700 text-sm font-bold px-1.5">✕</button>
            </div>

            <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
              {/* Top Feature Box */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 3l1.9 4.3L18.2 9l-4.3 1.9L12 15.2l-1.9-4.3L5.8 9l4.3-1.9L12 3z" />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{duration}-Day Full Access Free Trial</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Every new restaurant receives an automatic {duration}-day trial with full access to all features across the platform.
                  </div>
                </div>
              </div>

              {/* 3 Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    field: 'durationDays',
                    title: 'TRIAL DURATION',
                    display: `${duration} days`,
                    unit: 'days',
                    sub: 'Every restaurant on trial',
                    options: [
                      { label: '7 days', val: 7 },
                      { label: '14 days', val: 14 },
                      { label: '30 days', val: 30 },
                      { label: 'Custom', val: 'Custom' },
                    ],
                  },
                  {
                    field: 'maxUsers',
                    title: 'MAX STAFF',
                    display: maxU === 0 ? 'Unlimited' : `${maxU} users`,
                    unit: 'users',
                    sub: 'Every restaurant on trial',
                    options: [
                      { label: '5 users', val: 5 },
                      { label: '15 users', val: 15 },
                      { label: '30 users', val: 30 },
                      { label: 'Unlimited', val: 0 },
                      { label: 'Custom', val: 'Custom' },
                    ],
                  },
                  {
                    field: 'graceDays',
                    title: 'GRACE PERIOD',
                    display: `${grace} days`,
                    unit: 'days',
                    sub: 'Read-only buffer',
                    options: [
                      { label: '3 days', val: 3 },
                      { label: '7 days', val: 7 },
                      { label: '14 days', val: 14 },
                      { label: 'Custom', val: 'Custom' },
                    ],
                  },
                ].map((box) => (
                  <div key={box.field} className="rounded-xl border border-slate-200 p-3.5 text-center space-y-2 relative" onClick={(e) => e.stopPropagation()}>
                    <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">{box.title}</div>
                    {customInput.field === box.field ? (
                      <div className="flex items-center gap-1">
                        <input
                          autoFocus
                          type="number"
                          value={customInput.value}
                          onChange={(e) => setCustomInput({ ...customInput, value: e.target.value })}
                          className="w-full px-2.5 py-1.5 border border-indigo-400 rounded-xl text-xs font-bold text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setPkgDraft((prev) => ({ ...prev, [box.field]: Number(customInput.value || 0) }));
                            setCustomInput({ field: null, value: '' });
                          }}
                          className="px-2 py-1.5 rounded-xl bg-slate-900 text-white text-[10px] font-semibold"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setPkgMenu(pkgMenu === box.field ? null : box.field)}
                          className={`w-full px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                            pkgMenu === box.field ? 'border-indigo-500 ring-2 ring-indigo-100 text-slate-900' : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <span><strong className="font-bold">{box.display.split(' ')[0]}</strong> {box.display.split(' ').slice(1).join(' ')}</span>
                          <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${pkgMenu === box.field ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </button>
                        {pkgMenu === box.field && (
                          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-1 text-left space-y-0.5">
                            {box.options.map((opt) => {
                              const active = opt.val !== 'Custom' && Number(pkgDraft[box.field]) === Number(opt.val);
                              return (
                                <button
                                  key={opt.label}
                                  type="button"
                                  onClick={() => selectPkgOption(box.field, opt.val)}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                                    active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  {active && <span>✓</span>}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                    {pkgEditMode && <div className="text-[11px] text-slate-400">{box.sub}</div>}
                  </div>
                ))}
              </div>

              {/* Included Features & Modules */}
              <div className="space-y-2.5">
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">INCLUDED FEATURES &amp; MODULES</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-700">
                  {DEFAULT_TRIAL_MODULES.map((m) => {
                    const included = (pkgDraft.modules || []).includes(m);
                    return (
                      <label
                        key={m}
                        className={`flex items-center gap-2 ${pkgEditMode ? 'cursor-pointer' : ''}`}
                      >
                        {pkgEditMode ? (
                          <input
                            type="checkbox"
                            checked={included}
                            onChange={(e) => setPkgDraft((prev) => ({
                              ...prev,
                              modules: e.target.checked
                                ? [...(prev.modules || []), m]
                                : (prev.modules || []).filter((x) => x !== m),
                            }))}
                            className="w-3.5 h-3.5 accent-indigo-600 rounded"
                          />
                        ) : (
                          <span className={included ? 'text-emerald-600 font-bold' : 'text-slate-300'}>{included ? '✓' : '—'}</span>
                        )}
                        <span className={included ? 'text-slate-700' : 'text-slate-400 line-through'}>{m}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Trial Lifecycle & Policies */}
              <div className="space-y-2.5">
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">TRIAL LIFECYCLE &amp; POLICIES</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                    <div className="font-bold text-indigo-600">Days 1 – {duration}</div>
                    <div className="font-bold text-slate-900">Full Access</div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">All RMS modules enabled. Up to {maxU === 0 ? 'unlimited' : maxU} staff users and live KDS.</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                    <div className="font-bold text-indigo-600">Days {duration + 1} – {duration + grace}</div>
                    <div className="font-bold text-slate-900">Read-Only Grace</div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">Restaurant can view data, choose a paid plan, or admin can extend trial.</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                    <div className="font-bold text-indigo-600">Day {duration + grace + 1}+</div>
                    <div className="font-bold text-slate-900">Suspended</div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">Account paused if unpaid. All restaurant data safely kept in DB.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between">
              {pkgEditMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => { setPkgDraft(pkgSaved); setPkgEditMode(false); setPkgMenu(null); }}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveTrialPackage}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Save
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPkgEditMode(true)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <span>✎</span>
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPkgOpen(false)}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    Done
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <AdminModal open={Boolean(convertTarget)} onClose={() => setConvertTarget(null)} title={`Convert ${convertTarget?.restaurantName || ''} to Paid`}>
        <form onSubmit={convertToPaid} className="space-y-3 text-sm">
          <select value={convertForm.planName} onChange={(e) => setConvertForm({ ...convertForm, planName: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
            <option value="Standard">Standard</option>
            <option value="Smooth">Smooth</option>
            <option value="Booster">Booster</option>
          </select>
          <select value={convertForm.billingCycle} onChange={(e) => setConvertForm({ ...convertForm, billingCycle: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
            <option value="Monthly">Monthly</option>
            <option value="Yearly">Yearly</option>
          </select>
          <select value={convertForm.paymentMethod} onChange={(e) => setConvertForm({ ...convertForm, paymentMethod: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
            <option value="Razorpay UPI">Razorpay UPI</option>
            <option value="Card">Debit / Credit Card</option>
            <option value="NetBanking">NetBanking</option>
            <option value="Manual Cash / NEFT">Manual Cash / NEFT</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConvertTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Confirm Conversion & Invoice</button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}

export function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({});
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [form, setForm] = useState({ restaurantName: '', ownerEmail: '', planName: 'Smooth', amountInr: 1700, method: 'Manual Cash / NEFT', billingCycle: 'Monthly', status: 'Paid', gatewayVerified: true });

  const load = async () => {
    const qs = new URLSearchParams();
    if (statusFilter !== 'All') qs.set('status', statusFilter);
    if (methodFilter !== 'All') qs.set('method', methodFilter);
    try {
      const res = await adminFetch(`/admin/payments?${qs.toString()}`);
      setPayments(res.payments || []);
      setStats(res.stats || {});
      setPage(1);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [statusFilter, methodFilter]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return payments;
    return payments.filter((p) => [p.transactionId, p.invoiceNumber, p.restaurantName, p.method].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [payments, search]);
  const paged = filtered.slice((page - 1) * 8, page * 8);

  const action = async (url, body, msg) => {
    try {
      await adminFetch(url, { method: 'POST', body: JSON.stringify(body || {}) });
      setToast({ text: msg });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const verifyGateway = (p) => {
    const gatewayRef = window.prompt(`Enter verified gateway reference ID for ${p.transactionId}:`, `RZP-${Date.now().toString().slice(-6)}`);
    if (!gatewayRef) return;
    action(`/admin/payments/${p._id}/verify`, { gatewayRef }, `Payment ${p.transactionId} verified and subscription activated.`);
  };

  const refund = (p) => {
    const reason = window.prompt('Refund reason:');
    if (!reason) return;
    action(`/admin/payments/${p._id}/refund`, { reason }, `Refund processed for ${p.transactionId}.`);
  };

  const createPayment = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/payments', { method: 'POST', body: JSON.stringify(form) });
      setRecordOpen(false);
      setToast({ text: 'Payment transaction recorded.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Subscription Payments & Invoices"
        subtitle="Verify gateway settlements, record manual payments, calculate GST, issue refunds, and export invoices."
        actions={
          <>
            <ExportDropdown
              baseName="platform-payments"
              title="Subscription Payments & Invoices"
              headers={['TXN ID', 'Invoice', 'Restaurant', 'Plan', 'Amount INR', 'GST INR', 'Method', 'Status']}
              rows={filtered.map((p) => [p.transactionId, p.invoiceNumber, p.restaurantName, p.planName, Math.round(p.amountPaise / 100), Math.round((p.gstPaise || 0) / 100), p.method, p.status])}
            />
            <button onClick={() => setRecordOpen(true)} className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">+ Record Payment</button>
          </>
        }
      />

      <ToastBanner toast={toast} onClear={() => setToast(null)} />
      <SummaryRow cards={[
        { label: 'Collected Revenue', value: formatInr(stats.paidInr), color: 'text-emerald-600' },
        { label: 'GST Collected (18%)', value: formatInr(stats.gstInr), color: 'text-slate-800' },
        { label: 'Pending / Partial', value: stats.pendingCount ?? 0, color: 'text-amber-600' },
        { label: 'Failed Payments', value: stats.failedCount ?? 0, color: 'text-red-600' },
        { label: 'Refunded', value: formatInr(stats.refundedInr), color: 'text-slate-600' },
        { label: 'Total Transactions', value: payments.length },
      ]} />

      <FilterBar search={search} onSearch={setSearch} placeholder="Search PAY ID, INV, restaurant..." tabs={['All', 'Paid', 'Pending', 'Failed', 'Refunded', 'Partial']} activeTab={statusFilter} onTab={setStatusFilter}>
        <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
          <option value="All">All Methods</option>
          <option value="Razorpay UPI">Razorpay UPI</option>
          <option value="Card">Card</option>
          <option value="NetBanking">NetBanking</option>
          <option value="Manual Cash / NEFT">Manual Cash / NEFT</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {paged.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs text-slate-500 font-semibold">
              <tr>
                <th className="p-3.5">TXN / Invoice</th>
                <th className="p-3.5">Restaurant & Plan</th>
                <th className="p-3.5">Amount & GST</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/60">
                  <td className="p-3.5">
                    <div className="font-mono text-xs font-bold text-slate-900">{p.transactionId}</div>
                    <div className="text-[11px] text-slate-400">{p.invoiceNumber} • {new Date(p.paidAt || p.createdAt).toLocaleDateString()}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-slate-800">{p.restaurantName}</div>
                    <div className="text-xs text-slate-400">{p.planName} ({p.billingCycle || 'Monthly'})</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{formatPaise(p.amountPaise)}</div>
                    <div className="text-[11px] text-slate-400">GST: {formatPaise(p.gstPaise || 0)}</div>
                  </td>
                  <td className="p-3.5 text-xs text-slate-600">{p.method}</td>
                  <td className="p-3.5"><StatusBadge status={p.status} /></td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button onClick={() => setInvoiceModal(p)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold">Invoice</button>
                      {p.status === 'Pending' && <button onClick={() => verifyGateway(p)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Verify</button>}
                      {p.status === 'Failed' && <button onClick={() => action(`/admin/payments/${p._id}/retry`, {}, `Retried ${p.transactionId}`)} className="px-2.5 py-1 rounded-lg bg-orange-600 text-white text-xs font-semibold">Retry</button>}
                      {p.status === 'Paid' && <button onClick={() => refund(p)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-semibold">Refund</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PaginationBar page={page} totalPages={Math.max(1, Math.ceil(filtered.length / 8))} onPage={setPage} totalItems={filtered.length} />
      </div>

      <AdminModal open={recordOpen} onClose={() => setRecordOpen(false)} title="Record Subscription Payment">
        <form onSubmit={createPayment} className="space-y-3 text-sm">
          <input required placeholder="Restaurant Name *" value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.planName} onChange={(e) => setForm({ ...form, planName: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              <option value="Standard">Standard</option>
              <option value="Smooth">Smooth</option>
              <option value="Booster">Booster</option>
            </select>
            <input required type="number" placeholder="Amount INR" value={form.amountInr} onChange={(e) => setForm({ ...form, amountInr: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              <option value="Manual Cash / NEFT">Manual Cash / NEFT</option>
              <option value="Razorpay UPI">Razorpay UPI</option>
              <option value="Card">Card</option>
            </select>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              <option value="Paid">Paid (Verified)</option>
              <option value="Pending">Pending Verification</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRecordOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Save Payment</button>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={Boolean(invoiceModal)} onClose={() => setInvoiceModal(null)} title={`Tax Invoice ${invoiceModal?.invoiceNumber || ''}`}>
        {invoiceModal && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between font-bold text-slate-900 text-sm">
                <span>Apna Restaurant Platform</span>
                <span>{invoiceModal.invoiceNumber}</span>
              </div>
              <div className="flex justify-between text-slate-600"><span>Billed To: {invoiceModal.restaurantName}</span><span>TXN: {invoiceModal.transactionId}</span></div>
              <div className="flex justify-between text-slate-600"><span>Plan: {invoiceModal.planName} ({invoiceModal.billingCycle})</span><span>Method: {invoiceModal.method}</span></div>
              <div className="pt-2 border-t border-slate-200 flex justify-between"><span>Base Subscription Amount</span><span className="font-semibold">{formatPaise(invoiceModal.amountPaise)}</span></div>
              <div className="flex justify-between"><span>GST (18%)</span><span className="font-semibold">{formatPaise(invoiceModal.gstPaise || 0)}</span></div>
              <div className="flex justify-between font-bold text-slate-900 text-sm pt-1 border-t border-slate-200"><span>Total Billed</span><span>{formatPaise(invoiceModal.amountPaise + (invoiceModal.gstPaise || 0))}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Print / Save PDF</button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

const DEFAULT_FEATURE_MATRIX = [
  { key: 'floor-2d', name: '2D Floor Designer & Live Table Board', plans: { standard: true, smooth: true, booster: true } },
  { key: 'bookings', name: 'Table Reservations & Calendar Holds', plans: { standard: true, smooth: true, booster: true } },
  { key: 'billing-gst', name: 'Billing, GST Invoices & Split Payments', plans: { standard: true, smooth: true, booster: true } },
  { key: 'menu-basic', name: 'Digital Menu, Variants & Add-ons', plans: { standard: true, smooth: true, booster: true } },
  { key: 'staff-rbac', name: 'Staff, Attendance & Role Permissions', plans: { standard: true, smooth: true, booster: true } },
  { key: 'qr-ordering', name: 'Table QR Codes & Self-Ordering', plans: { standard: false, smooth: true, booster: true } },
  { key: 'kds-sync', name: 'Kitchen Display System (KDS Live Sync)', plans: { standard: false, smooth: true, booster: true } },
  { key: 'multi-branch', name: 'Multi-Branch Management & Switching', plans: { standard: false, smooth: true, booster: true } },
  { key: 'inventory', name: 'Inventory, Suppliers & Auto Recipe Deduct', plans: { standard: false, smooth: true, booster: true } },
  { key: 'crm-offers', name: 'Customers, Offers, Coupons & Loyalty', plans: { standard: false, smooth: true, booster: true } },
  { key: 'full-reports', name: 'Full Profit & Loss Reports + Excel/PDF Export', plans: { standard: false, smooth: true, booster: true } },
  { key: 'custom-api', name: 'Custom Webhooks, Dedicated Onboarding & 24x7 SLA', plans: { standard: false, smooth: false, booster: true } },
];

export function AdminPlans() {
  const [plans, setPlans] = useState([]);
  const [featureMatrix, setFeatureMatrix] = useState(DEFAULT_FEATURE_MATRIX);
  const [coupons, setCoupons] = useState([]);
  const [cycle, setCycle] = useState('Monthly');
  const [toast, setToast] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editingFeatureIdx, setEditingFeatureIdx] = useState(null);
  const [previewCouponCode, setPreviewCouponCode] = useState('');
  const [form, setForm] = useState({ name: '', description: '', monthlyPrice: 3000, yearlyPrice: 30000, trialDays: 14, maxBranches: 5, userLimit: 25, maxOrders: 5000, menuLimit: 300, storageLimitMb: 2000, supportLevel: 'Priority Chat & Email', discount: 10 });
  const [couponForm, setCouponForm] = useState({ code: '', discountValue: 200, discountType: '₹', allPlans: true, selectedPlans: [], validTill: '' });

  const planColKey = (p) => String(p.slug || p.name || p.id || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const load = async () => {
    try {
      const res = await adminFetch('/admin/plans');
      setPlans(res.plans || []);
      setFeatureMatrix(Array.isArray(res.featureMatrix) && res.featureMatrix.length > 0 ? res.featureMatrix : DEFAULT_FEATURE_MATRIX);
      setCoupons(res.coupons || []);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, []);

  const updatePlan = (idx, patch) => {
    setPlans((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const toggleMatrixCell = (rowIdx, planKey) => {
    setFeatureMatrix((prev) =>
      prev.map((row, i) =>
        i === rowIdx
          ? { ...row, plans: { ...(row.plans || {}), [planKey]: !row.plans?.[planKey] } }
          : row
      )
    );
  };

  const moveFeature = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= featureMatrix.length) return;
    setFeatureMatrix((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const addFeatureRow = () => {
    const newRow = {
      key: `feat-${Date.now()}`,
      name: 'New restaurant feature',
      plans: Object.fromEntries(plans.map((p) => [planColKey(p), true])),
    };
    setFeatureMatrix((prev) => [...prev, newRow]);
    setEditingFeatureIdx(featureMatrix.length);
  };

  const removeFeatureRow = (idx) => {
    setFeatureMatrix((prev) => prev.filter((_, i) => i !== idx));
    if (editingFeatureIdx === idx) setEditingFeatureIdx(null);
  };

  const saveAll = async () => {
    const emptyPlan = plans.find((p) => !p.name?.trim());
    if (emptyPlan) {
      setToast({ type: 'error', text: 'Please fill Plan name for all plan boxes before saving.' });
      return;
    }
    try {
      const normalizedPlans = plans.map((p) => ({
        ...p,
        monthlyPrice: Number(p.monthlyPrice || 0),
        yearlyPrice: Number(p.yearlyPrice || 0),
        userLimit: p.unlimited ? 0 : Number(p.userLimit || 0),
        discount: Number(p.discount || 0),
      }));
      await adminFetch('/admin/plans', { method: 'PUT', body: JSON.stringify({ plans: normalizedPlans, featureMatrix }) });
      setEditingFeatureIdx(null);
      setToast({ text: 'Plans, pricing, and feature matrix saved to MongoDB.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const createPlan = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/plans', { method: 'POST', body: JSON.stringify(form) });
      setCreateOpen(false);
      setToast({ text: `Created plan ${form.name}.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const addPlanBox = () => {
    if (plans.length >= 6) return;
    const slug = `plan-${Date.now()}-${plans.length + 1}`;
    setPlans((prev) => [
      ...prev,
      {
        slug,
        id: slug,
        name: '',
        description: '',
        monthlyPrice: '',
        yearlyPrice: '',
        trialDays: 14,
        maxBranches: 5,
        userLimit: '',
        unlimited: false,
        discount: '',
        discountType: '%',
        discountEnds: '',
        mostPopular: false,
        visible: true,
        count: 0,
        isNew: true,
      },
    ]);
  };

  const removePlanBox = async (idx) => {
    const target = plans[idx];
    if (!target) return;
    setPlans((prev) => prev.filter((_, i) => i !== idx));
    if (target._id) {
      try {
        await adminFetch(`/admin/plans/${target._id}`, { method: 'DELETE' });
        setToast({ text: `Removed plan ${target.name}.` });
      } catch (err) {
        setToast({ type: 'error', text: err.message });
      }
    }
  };

  const archivePlan = async (id) => {
    try {
      await adminFetch(`/admin/plans/${id}`, { method: 'DELETE' });
      setToast({ text: 'Plan archived.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const createCoupon = async (e) => {
    e.preventDefault();
    try {
      const plansLabel = couponForm.allPlans || couponForm.selectedPlans.length === 0
        ? 'All plans'
        : couponForm.selectedPlans.join(', ');
      await adminFetch('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: couponForm.code,
          discountValue: couponForm.discountValue,
          discountType: couponForm.discountType,
          plansLabel,
          applicablePlans: couponForm.allPlans ? [] : couponForm.selectedPlans,
          validTill: couponForm.validTill,
        }),
      });
      setCouponOpen(false);
      setCouponForm({ code: '', discountValue: 200, discountType: '₹', allPlans: true, selectedPlans: [], validTill: '' });
      setToast({ text: 'Coupon code created & activated.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const toggleCoupon = async (c) => {
    try {
      await adminFetch(`/admin/coupons/${c._id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !c.isActive }) });
      setToast({ text: `Coupon ${c.code} ${!c.isActive ? 'activated' : 'deactivated'}.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const deleteCoupon = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try {
      await adminFetch(`/admin/coupons/${c._id}`, { method: 'DELETE' });
      setToast({ text: `Coupon ${c.code} deleted.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const matchedPreviewCoupon = coupons.find((c) => c.isActive && c.code === previewCouponCode.trim().toUpperCase());

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Plans and pricing</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setPreviewOpen(true)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700">Preview pricing page</button>
          <button onClick={saveAll} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-800 text-white text-xs font-semibold">Save changes</button>
        </div>
      </div>

      <ToastBanner toast={toast} onClear={() => setToast(null)} />

      <div className="bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 flex items-center gap-2">
        <span className="w-4 h-4 rounded-full border border-slate-400 text-slate-500 flex items-center justify-center text-[10px] font-bold shrink-0">i</span>
        <span>New prices apply to <strong className="font-semibold text-slate-800">new purchases and the next renewal</strong>. Every change is saved in the audit log.</span>
      </div>

      {/* Plan Boxes (matches reference screenshot) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((p, idx) => {
          const monthlyNet = p.discount > 0
            ? Math.max(0, Math.round(p.discountType === '%' ? p.monthlyPrice * (1 - p.discount / 100) : p.monthlyPrice - p.discount))
            : p.monthlyPrice;
          return (
            <div key={p._id || p.slug || idx} className={`group relative bg-white rounded-2xl p-5 shadow-sm flex flex-col gap-3.5 ${p.mostPopular ? 'border-2 border-blue-600' : 'border border-slate-200'}`}>
              {plans.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePlanBox(idx)}
                  title="Remove plan"
                  className="absolute -top-2.5 -right-2.5 z-10 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-md ring-2 ring-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
              <div className="flex justify-between items-center gap-2">
                <h2 className="font-bold text-sm text-slate-900 truncate">{p.name || 'Untitled Plan'}</h2>
                <span className="text-xs text-slate-500 shrink-0">{p.count || 0} restaurants</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Plan name <span className="text-red-500">*</span></label>
                <input
                  value={p.name}
                  placeholder="Enter plan name"
                  onChange={(e) => updatePlan(idx, { name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Short description <span className="text-red-500">*</span></label>
                <input
                  value={p.description}
                  placeholder="Enter short description"
                  onChange={(e) => updatePlan(idx, { description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly price <span className="text-red-500">*</span></label>
                  <div className="flex items-center border border-slate-200 rounded-xl px-3 py-2 focus-within:border-blue-500">
                    <span className="text-xs text-slate-400 mr-1.5">₹</span>
                    <input
                      type="number"
                      placeholder="0"
                      value={p.monthlyPrice ?? ''}
                      onChange={(e) => updatePlan(idx, { monthlyPrice: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full text-xs text-slate-900 placeholder-slate-400 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Yearly price <span className="text-red-500">*</span></label>
                  <div className="flex items-center border border-slate-200 rounded-xl px-3 py-2 focus-within:border-blue-500">
                    <span className="text-xs text-slate-400 mr-1.5">₹</span>
                    <input
                      type="number"
                      placeholder="0"
                      value={p.yearlyPrice ?? ''}
                      onChange={(e) => updatePlan(idx, { yearlyPrice: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full text-xs text-slate-900 placeholder-slate-400 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">User limit</label>
                <div className="flex items-center gap-2.5">
                  <input
                    type={p.unlimited ? 'text' : 'number'}
                    disabled={Boolean(p.unlimited)}
                    placeholder="e.g. 25"
                    value={p.unlimited ? 'Unlimited' : (p.userLimit ?? '')}
                    onChange={(e) => updatePlan(idx, { userLimit: e.target.value === '' ? '' : Number(e.target.value) })}
                    className={`flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs placeholder-slate-400 outline-none ${p.unlimited ? 'bg-slate-50 text-slate-400' : 'text-slate-900 focus:border-blue-500'}`}
                  />
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(p.unlimited)}
                      onChange={(e) => updatePlan(idx, { unlimited: e.target.checked })}
                      className="w-4 h-4 accent-slate-900 rounded"
                    />
                    Unlimited
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Discount</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="0"
                      value={p.discount ?? ''}
                      onChange={(e) => updatePlan(idx, { discount: e.target.value === '' ? '' : Number(e.target.value) })}
                      className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500"
                    />
                    <select
                      value={p.discountType || '%'}
                      onChange={(e) => updatePlan(idx, { discountType: e.target.value })}
                      className="px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white font-semibold"
                    >
                      <option value="₹">₹</option>
                      <option value="%">%</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Discount ends</label>
                  <AdminDatePicker
                    value={p.discountEnds || ''}
                    onChange={(val) => updatePlan(idx, { discountEnds: val })}
                    placeholder="No end date"
                  />
                </div>
              </div>

              <div className={`text-xs font-semibold ${p.discount > 0 ? 'text-emerald-600' : 'text-slate-400 font-normal'}`}>
                {p.discount > 0 ? `Customers pay ${formatInr(monthlyNet)}/month` : 'No discount'}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 font-medium">Mark as "Most popular"</span>
                  <button
                    type="button"
                    onClick={() => updatePlan(idx, { mostPopular: !p.mostPopular })}
                    className={`w-9 h-5 rounded-full p-0.5 transition flex items-center ${p.mostPopular ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 font-medium">Show on pricing page</span>
                  <button
                    type="button"
                    onClick={() => updatePlan(idx, { visible: !p.visible })}
                    className={`w-9 h-5 rounded-full p-0.5 transition flex items-center ${p.visible ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {plans.length < 6 && (
        <div>
          <button type="button" onClick={addPlanBox} className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-blue-600">
            + Add plan
          </button>
        </div>
      )}

      {/* Feature Comparison Matrix (matches reference screenshot) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-xs text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Feature</th>
                {plans.map((p) => (
                  <th key={p._id || p.slug} className="py-3 px-4 text-center w-32">{p.name}</th>
                ))}
                <th className="py-3 px-4 w-20 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {featureMatrix.map((row, idx) => (
                <tr key={row.key || idx} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1 text-slate-400">
                        <button type="button" disabled={idx === 0} onClick={() => moveFeature(idx, -1)} title="Move up" className="hover:text-slate-700 disabled:opacity-30 text-xs px-1">∧</button>
                        <button type="button" disabled={idx === featureMatrix.length - 1} onClick={() => moveFeature(idx, 1)} title="Move down" className="hover:text-slate-700 disabled:opacity-30 text-xs px-1">∨</button>
                      </div>
                      {editingFeatureIdx === idx ? (
                        <input
                          autoFocus
                          value={row.name}
                          onChange={(e) => setFeatureMatrix((prev) => prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))}
                          onBlur={() => setEditingFeatureIdx(null)}
                          onKeyDown={(e) => { if (e.key === 'Enter') setEditingFeatureIdx(null); }}
                          className="flex-1 px-2.5 py-1 border border-orange-300 rounded-lg text-xs text-slate-900 outline-none"
                        />
                      ) : (
                        <span className="text-xs font-medium text-slate-800">{row.name}</span>
                      )}
                    </div>
                  </td>
                  {plans.map((p) => {
                    const key = planColKey(p);
                    const checked = Boolean(row.plans?.[key] ?? row.plans?.[p.slug] ?? row.plans?.[p.id]);
                    return (
                      <td key={key} className="py-2.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMatrixCell(idx, key)}
                          className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                        />
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2 text-slate-400">
                      <button type="button" onClick={() => setEditingFeatureIdx(editingFeatureIdx === idx ? null : idx)} title="Rename feature" className="hover:text-slate-700 text-xs">✎</button>
                      <button type="button" onClick={() => removeFeatureRow(idx)} title="Delete feature" className="hover:text-red-600 text-xs">✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-slate-100 flex items-center justify-between">
          <button type="button" onClick={addFeatureRow} className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700">
            + Add feature
          </button>
          <span className="text-[11px] text-slate-400">Click "Save changes" above to publish feature updates.</span>
        </div>
      </div>

      {/* Coupon Codes Card (matches reference screenshot) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Coupon codes</h2>
            <p className="text-xs text-slate-500">Create promotional discounts applicable across all or selected subscription plans.</p>
          </div>
          <button type="button" onClick={() => setCouponOpen(true)} className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
            + Create coupon
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-left text-xs text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Coupon code</th>
                <th className="py-3 px-4">Discount</th>
                <th className="py-3 px-4">Plans</th>
                <th className="py-3 px-4">Valid till</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.length === 0 && (
                <tr><td colSpan={6} className="p-6 text-center text-xs text-slate-400">No coupons created yet. Click "+ Create coupon" to add one.</td></tr>
              )}
              {coupons.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/60 text-xs">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{c.code}</td>
                  <td className="py-3 px-4 font-semibold text-slate-700">
                    {c.discountType === '%' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{c.plansLabel || 'All plans'}</td>
                  <td className="py-3 px-4 text-slate-600">{c.validTill ? new Date(c.validTill).toLocaleDateString() : 'No end date'}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleCoupon(c)}
                        className={`w-9 h-5 rounded-full p-0.5 transition flex items-center ${c.isActive ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
                        title="Toggle active"
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                      </button>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => deleteCoupon(c)} title="Delete coupon" className="text-slate-400 hover:text-red-600 font-bold px-2">🗑</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Plan Modal */}
      <AdminModal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Subscription Plan">
        <form onSubmit={createPlan} className="space-y-3 text-sm">
          <input required placeholder="Plan Name (e.g. Enterprise)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Monthly ₹" value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input type="number" placeholder="Yearly ₹" value={form.yearlyPrice} onChange={(e) => setForm({ ...form, yearlyPrice: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input type="number" placeholder="Max Branches" value={form.maxBranches} onChange={(e) => setForm({ ...form, maxBranches: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input type="number" placeholder="Max Staff" value={form.userLimit} onChange={(e) => setForm({ ...form, userLimit: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Create Plan</button>
          </div>
        </form>
      </AdminModal>

      {/* Create Coupon Modal */}
      <AdminModal open={couponOpen} onClose={() => setCouponOpen(false)} title="Create Coupon Code">
        <form onSubmit={createCoupon} className="space-y-3 text-sm">
          <input required placeholder="Coupon Code (e.g. ALL99, SAVE20)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono uppercase" />
          <div className="grid grid-cols-2 gap-3">
            <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              <option value="₹">Flat ₹ Discount</option>
              <option value="%">Percentage % Off</option>
            </select>
            <input required type="number" placeholder="Discount Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <div className="space-y-1.5 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input type="checkbox" checked={couponForm.allPlans} onChange={(e) => setCouponForm({ ...couponForm, allPlans: e.target.checked })} />
              Applicable to All Plans
            </label>
            {!couponForm.allPlans && (
              <div className="flex flex-wrap gap-3 pt-1">
                {plans.map((p) => (
                  <label key={p.name} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={couponForm.selectedPlans.includes(p.name)}
                      onChange={(e) => setCouponForm({
                        ...couponForm,
                        selectedPlans: e.target.checked
                          ? [...couponForm.selectedPlans, p.name]
                          : couponForm.selectedPlans.filter((x) => x !== p.name),
                      })}
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Valid Till (optional — leave blank for No end date)</label>
            <AdminDatePicker
              value={couponForm.validTill}
              onChange={(val) => setCouponForm({ ...couponForm, validTill: val })}
              placeholder="No end date"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCouponOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Create Coupon</button>
          </div>
        </form>
      </AdminModal>

      {/* Full-Screen Pricing Page Preview (matches reference screenshots) */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 !mt-0 bg-[#FDFBF7] overflow-y-auto text-slate-900">
          {/* White Brand Navbar */}
          <div className="sticky top-0 z-30 bg-white border-b border-slate-200/80 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">R</div>
              <span className="font-bold text-sm text-slate-900">RMS <span className="text-slate-400 font-normal">| Apna Restaurant</span></span>
            </div>
          </div>

          {/* Amber Preview Banner directly below navbar */}
          <div className="bg-[#FDE68A] border-b border-amber-300 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-900">
              <strong className="font-bold">Preview · not live yet.</strong> This is how restaurants will see the pricing page after you save.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-amber-400/70 bg-amber-100/70 hover:bg-amber-200 text-xs font-semibold text-slate-900"
              >
                Back to editing
              </button>
              <button
                type="button"
                onClick={async () => { await saveAll(); setPreviewOpen(false); }}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Save changes
              </button>
            </div>
          </div>

          {/* Centered Title & Monthly/Yearly Toggle */}
          <div className="max-w-6xl mx-auto px-6 pt-12 pb-8 text-center space-y-3">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Choose the plan that fits your restaurant</h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
              One price for your whole restaurant. Prices exclude 18% GST.<br />
              Start with a 14-day free trial with all features.
            </p>
            <div className="pt-3 flex flex-col items-center gap-2">
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setCycle('Monthly')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${cycle === 'Monthly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setCycle('Yearly')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-2 ${cycle === 'Yearly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                >
                  <span>Yearly</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">2 months free</span>
                </button>
              </div>
              <div className="text-[11px] text-slate-400">Sign in as your restaurant&apos;s Owner to buy a plan.</div>
            </div>
          </div>

          {/* 3 Pricing Cards */}
          <div className="max-w-6xl mx-auto px-6 pb-14 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {plans.filter((p) => p.visible).map((p, idx, visibleArr) => {
              const key = planColKey(p);
              const base = cycle === 'Yearly' ? p.yearlyPrice : p.monthlyPrice;
              let net = p.discount > 0 ? Math.max(0, Math.round(p.discountType === '%' ? base * (1 - p.discount / 100) : base - p.discount)) : base;
              if (matchedPreviewCoupon && (!matchedPreviewCoupon.applicablePlans?.length || matchedPreviewCoupon.applicablePlans.includes(p.name))) {
                net = matchedPreviewCoupon.discountType === '%'
                  ? Math.max(0, Math.round(net * (1 - matchedPreviewCoupon.discountValue / 100)))
                  : Math.max(0, net - matchedPreviewCoupon.discountValue);
              }
              const hasFeat = (f, planObj) => {
                if (!planObj) return false;
                const pk = planColKey(planObj);
                return Boolean(f.plans?.[pk] ?? f.plans?.[planObj.slug] ?? f.plans?.[planObj.id]);
              };
              const enabledFeatures = featureMatrix.filter((f) => hasFeat(f, p));
              const prevPlan = idx > 0 ? visibleArr[idx - 1] : null;
              const prevEnabled = prevPlan ? featureMatrix.filter((f) => hasFeat(f, prevPlan)) : [];
              const inheritsAllPrev = Boolean(prevPlan && prevEnabled.length > 0 && prevEnabled.every((f) => hasFeat(f, p)));
              const cardBullets = inheritsAllPrev
                ? [`Everything in ${prevPlan.name}`, ...enabledFeatures.filter((f) => !hasFeat(f, prevPlan)).map((f) => f.name)]
                : enabledFeatures.map((f) => f.name);

              return (
                <div
                  key={key}
                  className={`relative bg-white rounded-2xl p-6 flex flex-col justify-between shadow-sm ${p.mostPopular ? 'border-2 border-blue-600 shadow-md' : 'border border-slate-200'}`}
                >
                  {p.mostPopular && (
                    <span className="absolute -top-3 left-5 px-3 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tracking-wide uppercase">
                      MOST POPULAR
                    </span>
                  )}

                  <div className="space-y-4">
                    <div>
                      <div className="text-base font-bold text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{p.description}</div>
                    </div>

                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-slate-900">{formatInr(net)}</span>
                        {(p.discount > 0 || matchedPreviewCoupon) && net < base && (
                          <>
                            <span className="text-sm line-through text-slate-400">{formatInr(base)}</span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              {p.discountType === '%' ? `${p.discount}% OFF` : `₹${base - net} OFF`}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {cycle === 'Yearly' ? 'per year' : 'per month'} · {p.unlimited ? 'Unlimited staff' : `Up to ${p.userLimit || 5} staff`}
                      </div>
                      <div className="text-xs font-semibold text-emerald-600 mt-0.5">No commitment · cancel anytime</div>
                    </div>

                    <button
                      type="button"
                      className={`w-full py-2.5 rounded-xl text-xs font-semibold transition ${
                        p.mostPopular
                          ? 'bg-indigo-500 hover:bg-indigo-600 text-white'
                          : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      Get started
                    </button>

                    <div className="space-y-2.5 pt-3 text-xs text-slate-700">
                      {cardBullets.map((label, bIdx) => (
                        <div key={`${key}-${bIdx}`} className="flex items-start gap-2.5 leading-relaxed">
                          <svg className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6L9 17l-5-5" />
                          </svg>
                          <span className={inheritsAllPrev && bIdx === 0 ? 'font-semibold text-slate-900' : ''}>{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compare Plan Features Table */}
          <div className="max-w-5xl mx-auto px-6 pb-20">
            <h3 className="text-2xl font-bold text-slate-900 text-center mb-8">Compare plan features</h3>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <th className="py-4 px-6 text-left text-[11px] font-bold text-slate-400 uppercase tracking-wider w-[42%] min-w-[260px]">FEATURES</th>
                      {plans.filter((p) => p.visible).map((p) => (
                        <th
                          key={p._id || p.slug}
                          className={`py-4 px-4 text-center font-bold text-slate-900 ${p.mostPopular ? 'bg-indigo-50/60 border-t-2 border-t-blue-600' : ''}`}
                        >
                          <div className="text-sm">{p.name}</div>
                          {p.mostPopular && (
                            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-bold tracking-wide uppercase">
                              POPULAR
                            </span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50/30">
                      <td className="py-3.5 px-6 text-[13px] font-semibold text-slate-800">User limit</td>
                      {plans.filter((p) => p.visible).map((p) => (
                        <td key={p._id || p.slug} className={`py-3.5 px-4 text-center text-xs font-semibold text-slate-800 ${p.mostPopular ? 'bg-indigo-50/40' : ''}`}>
                          {p.unlimited ? 'Unlimited staff' : `Up to ${p.userLimit || 5} staff`}
                        </td>
                      ))}
                    </tr>
                    {featureMatrix.map((f) => (
                      <tr key={f.key || f.name} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-6 text-[13px] font-medium text-slate-700">{f.name}</td>
                        {plans.filter((p) => p.visible).map((p) => {
                          const key = planColKey(p);
                          const has = Boolean(f.plans?.[key] ?? f.plans?.[p.slug] ?? f.plans?.[p.id]);
                          return (
                            <td key={key} className={`py-3.5 px-4 text-center ${p.mostPopular ? 'bg-indigo-50/40' : ''}`}>
                              {has ? (
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-emerald-600">
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6L9 17l-5-5" />
                                  </svg>
                                </span>
                              ) : (
                                <span className="inline-flex items-center justify-center w-5 h-5 text-slate-300">
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 6L6 18M6 6l12 12" />
                                  </svg>
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
