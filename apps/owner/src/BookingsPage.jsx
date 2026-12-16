import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, useOwner } from './api.js';
import { PageHeader, DataTable, Modal, StatusBadge, LoadingSpinner } from './components/OwnerUI.jsx';

const STATUS_TABS = ['All', 'Pending', 'Confirmed', 'Checked In', 'Seated', 'Completed', 'Cancelled', 'No Show'];

export function BookingsPage() {
  const { restaurant, branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [bookings, setBookings] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [viewMode, setViewMode] = useState('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [waitModal, setWaitModal] = useState(false);
  const [form, setForm] = useState({ guestName: '', guestPhone: '', partySize: 2, slotStart: new Date(Date.now() + 3600000).toISOString().slice(0, 16), specialRequest: '', tableId: '' });
  const [waitForm, setWaitForm] = useState({ guestName: '', guestPhone: '', partySize: 2 });

  const load = useCallback(async () => {
    if (!branchId) { setLoading(false); return; }
    setLoading(true);
    try {
      const [bRes, wRes, tRes] = await Promise.all([
        apiFetch(`/api/v1/bookings/branch/${activeBranchId === 'all' ? 'all' : branchId}`),
        apiFetch(`/api/v1/bookings/waitlist/${activeBranchId === 'all' ? 'all' : branchId}`),
        apiFetch(`/api/v1/tables/branch/${branchId}`).catch(() => ({ tables: [] })),
      ]);
      setBookings(bRes.bookings || []);
      setWaitlist(wRes.waitlist || []);
      setTables(tRes.tables || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [branchId, activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  const createBooking = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/bookings', {
        method: 'POST',
        body: JSON.stringify({ ...form, restaurantId: restaurant?._id, branchId, partySize: Number(form.partySize) }),
      });
      notify('Booking created');
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const addWaitlist = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/bookings/waitlist', {
        method: 'POST',
        body: JSON.stringify({ ...waitForm, branchId, partySize: Number(waitForm.partySize) }),
      });
      notify('Added to waitlist');
      setWaitModal(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await apiFetch(`/api/v1/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      notify(`Booking marked ${status}`);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const assignTable = async (id, tableId) => {
    try {
      await apiFetch(`/api/v1/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ tableId }) });
      notify('Table assigned');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const filtered = tab === 'All' ? bookings : bookings.filter((b) => b.status === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings & Reservations"
        subtitle="Manage online bookings, walk-in waitlist, table assignments, and no-shows."
        actions={
          <>
            <button type="button" onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : 'list')} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
              {viewMode === 'list' ? 'Calendar View' : 'List View'}
            </button>
            <button type="button" onClick={() => setWaitModal(true)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
              + Walk-in Waitlist
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">
              + New Booking
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${tab === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t} ({t === 'All' ? bookings.length : bookings.filter((b) => b.status === t).length})
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filtered.map((b) => (
            <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm">{new Date(b.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <StatusBadge label={b.status} />
              </div>
              <div className="text-sm font-semibold">{b.guestName} ({b.partySize} guests)</div>
              <div className="text-xs text-slate-500">{new Date(b.slotStart).toLocaleDateString()} • {b.guestPhone}</div>
              {b.tableIds?.length > 0 && <div className="text-xs text-sky-600 font-medium">Table: {b.tableIds.map((t) => t.code || t).join(', ')}</div>}
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          rows={filtered}
          searchKeys={['guestName', 'guestPhone', 'status']}
          columns={[
            {
              key: 'guestName',
              label: 'Guest',
              render: (b) => (
                <div>
                  <div className="font-semibold text-slate-900">{b.guestName} ({b.partySize} guests)</div>
                  <div className="text-[11px] text-slate-400">{b.guestPhone} {b.specialRequest ? `• "${b.specialRequest}"` : ''}</div>
                </div>
              ),
            },
            {
              key: 'slotStart',
              label: 'Date & Time',
              render: (b) => <span className="text-xs">{new Date(b.slotStart).toLocaleString()}</span>,
            },
            {
              key: 'tableIds',
              label: 'Table',
              render: (b) => (
                <select
                  value={b.tableIds?.[0]?._id || b.tableIds?.[0] || ''}
                  onChange={(e) => assignTable(b._id, e.target.value)}
                  className="px-2 py-1 border rounded-lg text-xs bg-white"
                >
                  <option value="">Assign table...</option>
                  {tables.map((t) => <option key={t._id} value={t._id}>{t.code} ({t.capacity}p)</option>)}
                </select>
              ),
            },
            { key: 'status', label: 'Status', render: (b) => <StatusBadge label={b.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (b) => (
                <div className="flex flex-wrap justify-end gap-1">
                  {b.status === 'Pending' && <button type="button" onClick={() => updateStatus(b._id, 'Confirmed')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]">Confirm</button>}
                  {b.status === 'Confirmed' && <button type="button" onClick={() => updateStatus(b._id, 'Seated')} className="px-2 py-1 rounded bg-sky-600 text-white text-[11px]">Seat Guest</button>}
                  {b.status === 'Seated' && <button type="button" onClick={() => updateStatus(b._id, 'Completed')} className="px-2 py-1 rounded bg-slate-800 text-white text-[11px]">Complete</button>}
                  {['Pending', 'Confirmed'].includes(b.status) && (
                    <>
                      <button type="button" onClick={() => updateStatus(b._id, 'No Show')} className="px-2 py-1 border rounded text-[11px]">No Show</button>
                      <button type="button" onClick={() => updateStatus(b._id, 'Cancelled')} className="px-2 py-1 border border-rose-200 text-rose-600 rounded text-[11px]">Cancel</button>
                    </>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      {waitlist.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold">Walk-in Waitlist ({waitlist.filter((w) => w.status === 'Waiting').length} waiting)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {waitlist.map((w) => (
              <div key={w._id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold">{w.guestName} ({w.partySize}p)</div>
                  <div className="text-slate-400">{w.guestPhone}</div>
                </div>
                <StatusBadge label={w.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Reservation">
        <form onSubmit={createBooking} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Guest Name *</label><input required value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Phone *</label><input required value={form.guestPhone} onChange={(e) => setForm({ ...form, guestPhone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Guests *</label><input required type="number" min="1" value={form.partySize} onChange={(e) => setForm({ ...form, partySize: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div><label className="block font-semibold mb-1">Date & Time *</label><input required type="datetime-local" value={form.slotStart} onChange={(e) => setForm({ ...form, slotStart: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div><label className="block font-semibold mb-1">Preferred Table</label><select value={form.tableId} onChange={(e) => setForm({ ...form, tableId: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option value="">Auto-assign</option>{tables.map((t) => <option key={t._id} value={t._id}>{t.code} ({t.capacity} seats)</option>)}</select></div>
          <div><label className="block font-semibold mb-1">Special Request</label><input value={form.specialRequest} onChange={(e) => setForm({ ...form, specialRequest: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Book Table</button>
          </div>
        </form>
      </Modal>

      <Modal open={waitModal} onClose={() => setWaitModal(false)} title="Add to Walk-in Waitlist">
        <form onSubmit={addWaitlist} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Guest Name *</label><input required value={waitForm.guestName} onChange={(e) => setWaitForm({ ...waitForm, guestName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Phone *</label><input required value={waitForm.guestPhone} onChange={(e) => setWaitForm({ ...waitForm, guestPhone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Party Size *</label><input required type="number" min="1" value={waitForm.partySize} onChange={(e) => setWaitForm({ ...waitForm, partySize: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setWaitModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Add Waitlist</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
