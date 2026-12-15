import React, { useState } from 'react';

export function OwnerSettingsPage() {
  const [rules, setRules] = useState({
    slotIntervalMinutes: 30,
    diningDurationMinutes: 90,
    turnoverBufferMinutes: 15,
    minPartySize: 1,
    maxPartySize: 12,
    leadTimeMinutes: 30,
    maxAdvanceDays: 30,
    cancellationDeadlineMinutes: 60,
    depositPaise: 0,
    autoConfirm: true,
  });
  const [saved, setSaved] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={save} className="max-w-2xl bg-white p-6 rounded-xl border space-y-4">
      <h1 className="text-2xl font-bold">Booking Rules & Settings</h1>
      {saved && <div className="p-2 bg-emerald-50 text-emerald-700 rounded text-xs">Settings saved!</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <label className="block">Slot Interval (min)<input type="number" value={rules.slotIntervalMinutes} onChange={(e) => setRules({ ...rules, slotIntervalMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-1.5 border rounded" /></label>
        <label className="block">Dining Duration (min)<input type="number" value={rules.diningDurationMinutes} onChange={(e) => setRules({ ...rules, diningDurationMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-1.5 border rounded" /></label>
        <label className="block">Turnover Buffer (min)<input type="number" value={rules.turnoverBufferMinutes} onChange={(e) => setRules({ ...rules, turnoverBufferMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-1.5 border rounded" /></label>
        <label className="block">Cancellation Deadline (min)<input type="number" value={rules.cancellationDeadlineMinutes} onChange={(e) => setRules({ ...rules, cancellationDeadlineMinutes: Number(e.target.value) })} className="w-full mt-1 px-3 py-1.5 border rounded" /></label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rules.autoConfirm} onChange={(e) => setRules({ ...rules, autoConfirm: e.target.checked })} /> Auto-confirm online bookings</label>
      <button className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium">Save Rules</button>
    </form>
  );
}
