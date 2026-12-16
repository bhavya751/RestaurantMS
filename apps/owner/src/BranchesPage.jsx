import React, { useState } from 'react';
import { apiFetch, formatRupees, useOwner } from './api.js';
import { PageHeader, StatCard, Modal, ConfirmDialog, StatusBadge } from './components/OwnerUI.jsx';

export function BranchesPage() {
  const { branches, activeBranchId, setActiveBranchId, refreshContext, notify } = useOwner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmArchive, setConfirmArchive] = useState(null);
  const [form, setForm] = useState({ name: '', address: '', city: '', area: '', phone: '', email: '', hours: '11:00 AM - 11:00 PM', managerName: '' });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', address: '', city: '', area: '', phone: '', email: '', hours: '11:00 AM - 11:00 PM', managerName: '' });
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      name: b.name || '',
      address: b.address || '',
      city: b.city || '',
      area: b.area || '',
      phone: b.phone || '',
      email: b.email || '',
      hours: b.hours || '11:00 AM - 11:00 PM',
      managerName: b.managerName || '',
    });
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiFetch(`/api/v1/branches/${editing._id}`, { method: 'PATCH', body: JSON.stringify(form) });
        notify('Branch updated');
      } else {
        await apiFetch('/api/v1/branches', { method: 'POST', body: JSON.stringify(form) });
        notify('Branch created');
      }
      setModalOpen(false);
      await refreshContext();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleActive = async (b) => {
    try {
      await apiFetch(`/api/v1/branches/${b._id}/toggle`, { method: 'PATCH' });
      notify(b.isActive === false ? 'Branch activated' : 'Branch deactivated');
      await refreshContext();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const archiveBranch = async () => {
    if (!confirmArchive) return;
    try {
      await apiFetch(`/api/v1/branches/${confirmArchive._id}/archive`, { method: 'PATCH' });
      notify('Branch archived');
      await refreshContext();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const totalRev = branches.reduce((s, b) => s + (b.stats?.revenuePaise || 0), 0);
  const totalOrders = branches.reduce((s, b) => s + (b.stats?.ordersCount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branch Management"
        subtitle="Manage multi-branch locations, managers, hours, and branch-wise performance."
        actions={
          <button type="button" onClick={openCreate} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm">
            + Add Branch
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Active Branches" value={branches.filter((b) => b.isActive !== false).length} sub={`${branches.length} total`} />
        <StatCard label="Consolidated Orders" value={totalOrders} />
        <StatCard label="Consolidated Revenue" value={formatRupees(totalRev)} accent="text-emerald-600" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {branches.map((b) => {
          const isSelected = activeBranchId === b._id;
          return (
            <div key={b._id} className={`bg-white rounded-2xl border p-5 shadow-xs space-y-4 ${isSelected ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200/80'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{b.name}</h3>
                    <StatusBadge label={b.isActive === false ? 'Inactive' : 'Active'} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{b.address}, {b.city} {b.area ? `• ${b.area}` : ''}</p>
                  <p className="text-[11px] text-slate-400 mt-1">Hours: {b.hours} • Manager: <strong className="text-slate-600">{b.managerName || 'Unassigned'}</strong></p>
                  {b.phone && <p className="text-[11px] text-slate-400">Phone: {b.phone}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBranchId(isSelected ? 'all' : b._id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${isSelected ? 'bg-sky-600 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  {isSelected ? 'Focused ✓' : 'Switch Here'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl"><div className="text-slate-400 text-[10px]">Orders</div><div className="font-bold mt-0.5">{b.stats?.ordersCount || 0}</div></div>
                <div className="p-2.5 bg-slate-50 rounded-xl"><div className="text-slate-400 text-[10px]">Revenue</div><div className="font-bold mt-0.5 text-emerald-600">{formatRupees(b.stats?.revenuePaise || 0)}</div></div>
                <div className="p-2.5 bg-slate-50 rounded-xl"><div className="text-slate-400 text-[10px]">Staff</div><div className="font-bold mt-0.5">{b.stats?.staffCount || 0}</div></div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => openEdit(b)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-50">Edit</button>
                <button type="button" onClick={() => toggleActive(b)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-50">
                  {b.isActive === false ? 'Activate' : 'Deactivate'}
                </button>
                <button type="button" onClick={() => setConfirmArchive(b)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-medium hover:bg-rose-50">Archive</button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Branch' : 'Add New Branch'}>
        <form onSubmit={save} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Branch Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">City *</label><input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div className="sm:col-span-2"><label className="block font-semibold mb-1">Address *</label><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Area / Locality</label><input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Opening Hours</label><input value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Branch Manager</label><input value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} placeholder="Manager name" className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">{editing ? 'Save Changes' : 'Create Branch'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmArchive)}
        onClose={() => setConfirmArchive(null)}
        onConfirm={archiveBranch}
        title="Archive Branch"
        message={`Archive "${confirmArchive?.name}"? Existing orders and bills will remain in reports.`}
        confirmLabel="Archive"
      />
    </div>
  );
}
