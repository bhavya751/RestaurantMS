import React, { useState, useEffect } from 'react';
import { apiFetch, useOwner } from './api.js';
import { PageHeader } from './components/OwnerUI.jsx';

const TABS = [
  'General & Profile',
  'Business & Hours',
  'Tax & GST',
  'Currency & Invoice',
  'Payment Settings',
  'Booking Rules',
  'Notifications',
  'Security',
  'Integrations',
];

export function OwnerSettingsPage() {
  const { restaurant, branches, activeBranchId, refreshContext, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [tab, setTab] = useState(TABS[0]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    restaurantType: 'Casual Dining',
    currency: 'INR',
    contact: { phone: '', email: '', website: '' },
    address: { line1: '', city: '', state: '', pincode: '' },
    hours: { openTime: '11:00', closeTime: '23:00', weeklyHolidays: [] },
    taxConfig: { gstNumber: '', fssaiNumber: '', defaultGstBps: 500, serviceChargeBps: 0, invoicePrefix: 'INV', invoiceFooter: '' },
    paymentConfig: { acceptCash: true, acceptUpi: true, acceptCard: true, acceptOnline: true, upiId: '', razorpayKeyId: '' },
    notificationPrefs: { newOrderSound: true, lowStockAlert: true, bookingAlert: true, emailReports: false },
    securityPrefs: { requirePinForRefund: true, sessionTimeoutMins: 720, twoFactorEnabled: false },
    integrations: { whatsappEnabled: false, whatsappNumber: '', zomatoSync: false, swiggySync: false, thermalPrinterIp: '' },
  });
  const [rules, setRules] = useState({
    slotIntervalMinutes: 30,
    diningDurationMinutes: 90,
    turnoverBufferMinutes: 15,
    cancellationDeadlineMinutes: 60,
    autoConfirm: true,
  });

  useEffect(() => {
    if (restaurant) {
      setForm((prev) => ({
        ...prev,
        name: restaurant.name || '',
        description: restaurant.description || '',
        restaurantType: restaurant.restaurantType || 'Casual Dining',
        currency: restaurant.currency || 'INR',
        contact: { ...prev.contact, ...(restaurant.contact || {}) },
        address: { ...prev.address, ...(restaurant.address || {}) },
        hours: { ...prev.hours, ...(restaurant.hours || {}) },
        taxConfig: { ...prev.taxConfig, ...(restaurant.taxConfig || {}) },
        paymentConfig: { ...prev.paymentConfig, ...(restaurant.paymentConfig || {}) },
        notificationPrefs: { ...prev.notificationPrefs, ...(restaurant.notificationPrefs || {}) },
        securityPrefs: { ...prev.securityPrefs, ...(restaurant.securityPrefs || {}) },
        integrations: { ...prev.integrations, ...(restaurant.integrations || {}) },
      }));
    }
  }, [restaurant]);

  useEffect(() => {
    if (!branchId) return;
    apiFetch(`/api/v1/bookings/rules/${branchId}`).then((d) => {
      if (d.rule && Object.keys(d.rule).length) setRules((prev) => ({ ...prev, ...d.rule }));
    }).catch(() => {});
  }, [branchId]);

  const saveRestaurant = async (e) => {
    e.preventDefault();
    if (!restaurant?._id) return;
    try {
      await apiFetch(`/api/v1/tenants/${restaurant._id}`, { method: 'PATCH', body: JSON.stringify(form) });
      notify('Settings saved');
      await refreshContext();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveBookingRules = async (e) => {
    e.preventDefault();
    if (!branchId) return;
    try {
      await apiFetch(`/api/v1/bookings/rules/${branchId}`, { method: 'PUT', body: JSON.stringify(rules) });
      notify('Booking rules saved');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Configure restaurant profile, GST, invoices, payments, notifications, security and integrations." />

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${tab === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Booking Rules' ? (
        <form onSubmit={saveBookingRules} className="max-w-2xl bg-white p-6 rounded-2xl border border-slate-200 space-y-4 text-xs">
          <h2 className="text-base font-bold">Reservation & Slot Rules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold">Slot Interval (min)<input type="number" value={rules.slotIntervalMinutes} onChange={(e) => setRules({ ...rules, slotIntervalMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 border rounded-xl font-normal" /></label>
            <label className="block font-semibold">Dining Duration (min)<input type="number" value={rules.diningDurationMinutes} onChange={(e) => setRules({ ...rules, diningDurationMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 border rounded-xl font-normal" /></label>
            <label className="block font-semibold">Turnover Buffer (min)<input type="number" value={rules.turnoverBufferMinutes} onChange={(e) => setRules({ ...rules, turnoverBufferMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 border rounded-xl font-normal" /></label>
            <label className="block font-semibold">Cancellation Deadline (min)<input type="number" value={rules.cancellationDeadlineMinutes} onChange={(e) => setRules({ ...rules, cancellationDeadlineMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 border rounded-xl font-normal" /></label>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={rules.autoConfirm} onChange={(e) => setRules({ ...rules, autoConfirm: e.target.checked })} /> Auto-confirm online bookings</label>
          <button className="px-5 py-2 bg-sky-600 text-white rounded-xl font-semibold">Save Booking Rules</button>
        </form>
      ) : (
        <form onSubmit={saveRestaurant} className="max-w-3xl bg-white p-6 rounded-2xl border border-slate-200 space-y-4 text-xs">
          {tab === 'General & Profile' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Restaurant Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Restaurant Type</label><input value={form.restaurantType} onChange={(e) => setForm({ ...form, restaurantType: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Description</label><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {tab === 'Business & Hours' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Phone</label><input value={form.contact.phone} onChange={(e) => setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Business Email</label><input value={form.contact.email} onChange={(e) => setForm({ ...form, contact: { ...form.contact, email: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Address</label><input value={form.address.line1} onChange={(e) => setForm({ ...form, address: { ...form.address, line1: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">City</label><input value={form.address.city} onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Pincode</label><input value={form.address.pincode} onChange={(e) => setForm({ ...form, address: { ...form.address, pincode: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Opening Time</label><input type="time" value={form.hours.openTime} onChange={(e) => setForm({ ...form, hours: { ...form.hours, openTime: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Closing Time</label><input type="time" value={form.hours.closeTime} onChange={(e) => setForm({ ...form, hours: { ...form.hours, closeTime: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {tab === 'Tax & GST' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">GSTIN</label><input value={form.taxConfig.gstNumber} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, gstNumber: e.target.value } })} placeholder="24AABCU9603R1Z5" className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">FSSAI License</label><input value={form.taxConfig.fssaiNumber} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, fssaiNumber: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Default GST (bps, 500 = 5%)</label><input type="number" value={form.taxConfig.defaultGstBps} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, defaultGstBps: Number(e.target.value) } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div><label className="block font-semibold mb-1">Service Charge (bps)</label><input type="number" value={form.taxConfig.serviceChargeBps} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, serviceChargeBps: Number(e.target.value) } })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {tab === 'Currency & Invoice' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Currency</label><select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option>INR</option><option>USD</option><option>AED</option></select></div>
              <div><label className="block font-semibold mb-1">Invoice Prefix</label><input value={form.taxConfig.invoicePrefix} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, invoicePrefix: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              <div className="sm:col-span-2"><label className="block font-semibold mb-1">Invoice Footer Message</label><input value={form.taxConfig.invoiceFooter} onChange={(e) => setForm({ ...form, taxConfig: { ...form.taxConfig, invoiceFooter: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {tab === 'Payment Settings' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-4">
                {[['acceptCash', 'Cash'], ['acceptUpi', 'UPI'], ['acceptCard', 'Cards'], ['acceptOnline', 'Online / Razorpay']].map(([k, lbl]) => (
                  <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={form.paymentConfig[k]} onChange={(e) => setForm({ ...form, paymentConfig: { ...form.paymentConfig, [k]: e.target.checked } })} /> {lbl}</label>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block font-semibold mb-1">Merchant UPI ID</label><input value={form.paymentConfig.upiId} onChange={(e) => setForm({ ...form, paymentConfig: { ...form.paymentConfig, upiId: e.target.value } })} placeholder="restaurant@okaxis" className="w-full px-3 py-2 border rounded-xl" /></div>
                <div><label className="block font-semibold mb-1">Razorpay Key ID</label><input value={form.paymentConfig.razorpayKeyId} onChange={(e) => setForm({ ...form, paymentConfig: { ...form.paymentConfig, razorpayKeyId: e.target.value } })} className="w-full px-3 py-2 border rounded-xl" /></div>
              </div>
            </div>
          )}

          {tab === 'Notifications' && (
            <div className="space-y-2.5">
              {[['newOrderSound', 'Play sound on new order'], ['lowStockAlert', 'Notify on low ingredient stock'], ['bookingAlert', 'Notify on new table booking'], ['emailReports', 'Send daily sales summary email']].map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={form.notificationPrefs[k]} onChange={(e) => setForm({ ...form, notificationPrefs: { ...form.notificationPrefs, [k]: e.target.checked } })} /> {lbl}</label>
              ))}
            </div>
          )}

          {tab === 'Security' && (
            <div className="space-y-3">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.securityPrefs.requirePinForRefund} onChange={(e) => setForm({ ...form, securityPrefs: { ...form.securityPrefs, requirePinForRefund: e.target.checked } })} /> Require manager confirmation for refunds</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.securityPrefs.twoFactorEnabled} onChange={(e) => setForm({ ...form, securityPrefs: { ...form.securityPrefs, twoFactorEnabled: e.target.checked } })} /> Enable 2FA for Owner sign-in</label>
              <div><label className="block font-semibold mb-1">Session Timeout (minutes)</label><input type="number" value={form.securityPrefs.sessionTimeoutMins} onChange={(e) => setForm({ ...form, securityPrefs: { ...form.securityPrefs, sessionTimeoutMins: Number(e.target.value) } })} className="w-44 px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          {tab === 'Integrations' && (
            <div className="space-y-3">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.integrations.whatsappEnabled} onChange={(e) => setForm({ ...form, integrations: { ...form.integrations, whatsappEnabled: e.target.checked } })} /> WhatsApp Booking & Bill Alerts</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.integrations.zomatoSync} onChange={(e) => setForm({ ...form, integrations: { ...form.integrations, zomatoSync: e.target.checked } })} /> Zomato Order Sync</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.integrations.swiggySync} onChange={(e) => setForm({ ...form, integrations: { ...form.integrations, swiggySync: e.target.checked } })} /> Swiggy Order Sync</label>
              <div><label className="block font-semibold mb-1">Thermal KOT Printer IP</label><input value={form.integrations.thermalPrinterIp} onChange={(e) => setForm({ ...form, integrations: { ...form.integrations, thermalPrinterIp: e.target.value } })} placeholder="192.168.1.50" className="w-64 px-3 py-2 border rounded-xl" /></div>
            </div>
          )}

          <div className="pt-2">
            <button type="submit" className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold">Save Settings</button>
          </div>
        </form>
      )}
    </div>
  );
}
