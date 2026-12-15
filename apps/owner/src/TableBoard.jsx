import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const STYLE = {
  Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Reserved: 'bg-amber-100 text-amber-800 border-amber-200',
  Occupied: 'bg-rose-100 text-rose-800 border-rose-200',
  Cleaning: 'bg-sky-100 text-sky-800 border-sky-200',
  Blocked: 'bg-slate-200 text-slate-800 border-slate-300',
  'Out of Service': 'bg-red-200 text-red-900 border-red-300',
};

export function TableBoard() {
  const [tables, setTables] = useState(
    Array.from({ length: 10 }, (_, i) => ({ _id: `t-${i + 1}`, code: `T${i + 1}`, capacity: i % 2 === 0 ? 4 : 2, status: i === 2 ? 'Occupied' : 'Available', mergedWith: [] }))
  );
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [moveTarget, setMoveTarget] = useState('');
  const [moveReason, setMoveReason] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');

  useEffect(() => {
    const socket = io('http://localhost:4000');
    socket.on('table:updated', ({ table }) => {
      if (table?._id) setTables((prev) => prev.map((t) => (t._id === table._id ? { ...t, ...table } : t)));
    });
    return () => socket.disconnect();
  }, []);

  const visible = filter === 'All' ? tables : tables.filter((t) => t.status === filter);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h1 className="text-2xl font-bold">Live Table Board (Published)</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-1.5 border rounded-lg bg-white text-sm">
          <option value="All">All States</option>
          {Object.keys(STYLE).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {visible.map((t) => (
          <button key={t._id} onClick={() => setSelected(t)} className={`p-4 rounded-xl border text-left ${STYLE[t.status]}`}>
            <div className="font-bold text-lg">{t.code}</div>
            <div className="text-xs font-medium">{t.status} • {t.capacity} seats</div>
            {t.mergedWith?.length > 0 && <div className="text-[11px] font-semibold mt-1">Merged: {t.mergedWith.join(', ')}</div>}
          </button>
        ))}
      </div>
      {selected && (
        <div className="p-4 bg-white rounded-xl border max-w-lg space-y-3">
          <div className="font-semibold">Manage {selected.code}</div>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(STYLE).map((st) => (
              <button key={st} onClick={() => { setTables(tables.map((t) => t._id === selected._id ? { ...t, status: st } : t)); setSelected(null); }} className="px-2.5 py-1 border rounded text-xs">
                {st}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <select value={moveTarget} onChange={(e) => setMoveTarget(e.target.value)} className="px-2 py-1 border rounded text-xs">
              <option value="">Move to...</option>
              {tables.filter((t) => t._id !== selected._id && t.status === 'Available').map((t) => <option key={t._id} value={t._id}>{t.code}</option>)}
            </select>
            <input value={moveReason} onChange={(e) => setMoveReason(e.target.value)} placeholder="Reason" className="flex-1 px-2 py-1 border rounded text-xs" />
            <button onClick={() => { if (!moveTarget || !moveReason.trim()) return; setTables(tables.map((t) => t._id === selected._id ? { ...t, status: 'Cleaning' } : t._id === moveTarget ? { ...t, status: 'Occupied' } : t)); setSelected(null); }} className="px-3 py-1 bg-orange-600 text-white rounded text-xs">Move</button>
          </div>
          <div className="flex gap-2 pt-2 border-t">
            <select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} className="px-2 py-1 border rounded text-xs">
              <option value="">Merge with...</option>
              {tables.filter((t) => t._id !== selected._id).map((t) => <option key={t._id} value={t.code}>{t.code}</option>)}
            </select>
            <button onClick={() => { if (!mergeTarget) return; setTables(tables.map((t) => t._id === selected._id ? { ...t, mergedWith: [...t.mergedWith, mergeTarget] } : t)); setSelected(null); }} className="px-3 py-1 bg-slate-800 text-white rounded text-xs">Merge</button>
            {selected.mergedWith?.length > 0 && <button onClick={() => { setTables(tables.map((t) => t._id === selected._id ? { ...t, mergedWith: [] } : t)); setSelected(null); }} className="px-3 py-1 border rounded text-xs">Unmerge</button>}
          </div>
        </div>
      )}
    </div>
  );
}
