import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { apiFetch, formatRupees, useOwner } from './api.js';
import { PageHeader, StatCard, Modal, StatusBadge, LoadingSpinner } from './components/OwnerUI.jsx';

const STYLE = {
  Available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Reserved: 'bg-amber-50 text-amber-800 border-amber-200',
  Occupied: 'bg-rose-50 text-rose-800 border-rose-200',
  Cleaning: 'bg-sky-50 text-sky-800 border-sky-200',
  Blocked: 'bg-slate-200 text-slate-800 border-slate-300',
  'Out of Service': 'bg-red-100 text-red-900 border-red-200',
};

export function TableBoard() {
  const navigate = useNavigate();
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [moveTarget, setMoveTarget] = useState('');
  const [moveReason, setMoveReason] = useState('Guest request');
  const [mergeTarget, setMergeTarget] = useState('');
  const [orderModal, setOrderModal] = useState(false);
  const [orderItemId, setOrderItemId] = useState('');
  const [orderQty, setOrderQty] = useState(1);
  const [guestName, setGuestName] = useState('Walk-in Guest');
  const [waiterName, setWaiterName] = useState('ABC Waiter');

  const load = useCallback(async () => {
    if (!branchId) { setLoading(false); return; }
    try {
      const [tRes, mRes] = await Promise.all([
        apiFetch(`/api/v1/tables/branch/${branchId}`),
        apiFetch('/api/v1/menu').catch(() => ({ items: [] })),
      ]);
      setTables(tRes.tables || []);
      setMenuItems((mRes.items || []).filter((i) => i.isAvailable));
      if (!orderItemId && mRes.items?.length) setOrderItemId(mRes.items[0]._id);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [branchId, notify, orderItemId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const socket = io();
    socket.on('table:updated', () => load());
    socket.on('order:updated', () => load());
    return () => socket.disconnect();
  }, [load]);

  const setStatus = async (tableId, status) => {
    try {
      await apiFetch(`/api/v1/tables/${tableId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      notify(`Table marked ${status}`);
      setSelected(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const transferTable = async () => {
    if (!selected || !moveTarget) return;
    try {
      await apiFetch(`/api/v1/tables/${selected._id}/transfer`, {
        method: 'POST',
        body: JSON.stringify({ targetTableId: moveTarget, reason: moveReason }),
      });
      notify('Table transferred');
      setSelected(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const mergeTable = async () => {
    if (!selected || !mergeTarget) return;
    try {
      await apiFetch(`/api/v1/tables/${selected._id}/merge`, { method: 'POST', body: JSON.stringify({ targetCode: mergeTarget }) });
      notify(`Merged with ${mergeTarget}`);
      setSelected(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const unmergeTable = async () => {
    if (!selected) return;
    try {
      await apiFetch(`/api/v1/tables/${selected._id}/unmerge`, { method: 'POST' });
      notify('Tables unmerged');
      setSelected(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const placeTableOrder = async (e) => {
    e.preventDefault();
    const item = menuItems.find((m) => m._id === orderItemId);
    if (!selected || !item) return;
    try {
      await apiFetch('/api/v1/orders', {
        method: 'POST',
        body: JSON.stringify({
          branchId,
          orderType: 'Dine-in',
          tableId: selected._id,
          tableCode: selected.code,
          customerName: guestName,
          waiterName,
          status: 'Accepted',
          items: [{ menuItemId: item._id, name: item.name, qty: Number(orderQty), pricePaise: item.discountPricePaise || item.pricePaise, station: item.station || 'Main Kitchen' }],
        }),
      });
      notify(`Order placed for ${selected.code}`);
      setOrderModal(false);
      setSelected(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const visible = filter === 'All' ? tables : tables.filter((t) => t.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Table Board"
        subtitle="Real-time table occupancy, active orders, transfers, merging, and quick billing."
        actions={
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs font-semibold">
            <option value="All">All Statuses ({tables.length})</option>
            {Object.keys(STYLE).map((s) => (
              <option key={s} value={s}>{s} ({tables.filter((t) => t.status === s).length})</option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Available" value={tables.filter((t) => t.status === 'Available').length} accent="text-emerald-600" />
        <StatCard label="Occupied" value={tables.filter((t) => t.status === 'Occupied').length} accent="text-rose-600" />
        <StatCard label="Reserved" value={tables.filter((t) => t.status === 'Reserved').length} accent="text-amber-600" />
        <StatCard label="Cleaning" value={tables.filter((t) => t.status === 'Cleaning').length} accent="text-sky-600" />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {visible.map((t) => (
            <button
              key={t._id}
              type="button"
              onClick={() => setSelected(t)}
              className={`p-4 rounded-2xl border text-left transition hover:shadow-md ${STYLE[t.status] || STYLE.Available}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-base">{t.code}</span>
                <span className="text-[11px] font-semibold">{t.capacity} seats</span>
              </div>
              <div className="text-xs font-semibold mt-1">{t.status}</div>
              {t.customerName && <div className="text-[11px] opacity-80 truncate mt-1">Guest: {t.customerName}</div>}
              {t.activeOrdersCount > 0 && (
                <div className="text-[11px] font-bold mt-1">
                  {t.activeOrdersCount} order(s) • {formatRupees(t.activeTotalPaise)}
                </div>
              )}
              {t.mergedWith?.length > 0 && (
                <div className="text-[10px] font-semibold mt-1">Merged: {t.mergedWith.join(', ')}</div>
              )}
            </button>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Manage Table ${selected?.code || ''}`}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
              <div>
                <div className="font-bold text-slate-900">{selected.code} ({selected.capacity} seats)</div>
                <div className="text-slate-500">Active Orders: {selected.activeOrdersCount || 0} • Total: {formatRupees(selected.activeTotalPaise || 0)}</div>
              </div>
              <StatusBadge label={selected.status} />
            </div>

            <div>
              <div className="font-semibold mb-1.5">Quick Actions</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setOrderModal(true)} className="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-semibold">+ Add Dine-in Order</button>
                <button type="button" onClick={() => navigate('/owner/billing')} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-semibold">Go to Billing</button>
              </div>
            </div>

            <div>
              <div className="font-semibold mb-1.5">Update Status</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(STYLE).map((st) => (
                  <button key={st} type="button" onClick={() => setStatus(selected._id, st)} className={`px-2.5 py-1.5 rounded-lg border font-medium ${selected.status === st ? 'bg-slate-900 text-white' : 'hover:bg-slate-50'}`}>
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t space-y-2">
              <div className="font-semibold">Transfer Table</div>
              <div className="flex gap-2">
                <select value={moveTarget} onChange={(e) => setMoveTarget(e.target.value)} className="px-2.5 py-1.5 border rounded-xl bg-white">
                  <option value="">Move to...</option>
                  {tables.filter((t) => t._id !== selected._id && t.status === 'Available').map((t) => <option key={t._id} value={t._id}>{t.code}</option>)}
                </select>
                <input value={moveReason} onChange={(e) => setMoveReason(e.target.value)} placeholder="Reason" className="flex-1 px-2.5 py-1.5 border rounded-xl" />
                <button type="button" onClick={transferTable} className="px-3 py-1.5 bg-amber-600 text-white rounded-xl font-semibold">Transfer</button>
              </div>
            </div>

            <div className="pt-3 border-t space-y-2">
              <div className="font-semibold">Merge / Split Tables</div>
              <div className="flex gap-2">
                <select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} className="flex-1 px-2.5 py-1.5 border rounded-xl bg-white">
                  <option value="">Merge with...</option>
                  {tables.filter((t) => t._id !== selected._id).map((t) => <option key={t._id} value={t.code}>{t.code}</option>)}
                </select>
                <button type="button" onClick={mergeTable} className="px-3 py-1.5 bg-slate-800 text-white rounded-xl font-semibold">Merge</button>
                {selected.mergedWith?.length > 0 && (
                  <button type="button" onClick={unmergeTable} className="px-3 py-1.5 border rounded-xl font-semibold">Split / Unmerge</button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={orderModal} onClose={() => setOrderModal(false)} title={`New Order for ${selected?.code || ''}`}>
        <form onSubmit={placeTableOrder} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Guest Name</label><input value={guestName} onChange={(e) => setGuestName(e.target.value)} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Waiter</label><input value={waiterName} onChange={(e) => setWaiterName(e.target.value)} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-semibold mb-1">Menu Item</label>
              <select value={orderItemId} onChange={(e) => setOrderItemId(e.target.value)} className="w-full px-3 py-2 border rounded-xl bg-white">
                {menuItems.map((m) => <option key={m._id} value={m._id}>{m.name} ({formatRupees(m.discountPricePaise || m.pricePaise)})</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Qty</label>
              <input type="number" min="1" value={orderQty} onChange={(e) => setOrderQty(e.target.value)} className="w-full px-3 py-2 border rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOrderModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Send to Kitchen</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
