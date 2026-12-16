import React, { useState, useEffect, useCallback } from 'react';
import { ROLES } from '@restaurant-ms/shared';
import { apiFetch, formatRupees, useOwner } from '../api.js';
import { PageHeader, StatCard, DataTable, Modal, StatusBadge, LoadingSpinner } from '../components/OwnerUI.jsx';

export function BillingPage() {
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [bills, setBills] = useState([]);
  const [closings, setClosings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [selectedIds, setSelectedIds] = useState([]);
  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ method: 'UPI', amountRupees: '', tipRupees: 0 });
  const [newBillModal, setNewBillModal] = useState(false);
  const [billForm, setBillForm] = useState({ customerName: 'Walk-in Guest', tableCode: 'T1', itemName: 'Special Thali', qty: 1, priceRupees: 350, discountRupees: 0 });
  const [closingModal, setClosingModal] = useState(false);
  const [actualCashRupees, setActualCashRupees] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const [bRes, cRes] = await Promise.all([
        apiFetch(`/api/v1/billing${q}`),
        apiFetch('/api/v1/billing/cash-closings').catch(() => ({ closings: [] })),
      ]);
      setBills(bRes.bills || []);
      setClosings(cRes.closings || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  const createBill = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/billing', {
        method: 'POST',
        body: JSON.stringify({
          branchId,
          customerName: billForm.customerName,
          tableCode: billForm.tableCode,
          discountPaise: Math.round(Number(billForm.discountRupees || 0) * 100),
          lineItems: [{ name: billForm.itemName, qty: Number(billForm.qty), pricePaise: Math.round(Number(billForm.priceRupees) * 100) }],
        }),
      });
      notify('Invoice created');
      setNewBillModal(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const collectPayment = async (e) => {
    e.preventDefault();
    if (!payModal) return;
    try {
      await apiFetch(`/api/v1/billing/${payModal._id}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          method: payForm.method,
          amountPaise: Math.round(Number(payForm.amountRupees) * 100),
          tipPaise: Math.round(Number(payForm.tipRupees || 0) * 100),
        }),
      });
      notify('Payment recorded');
      setPayModal(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const mergeBills = async () => {
    if (selectedIds.length < 2) return notify('Select at least 2 pending bills to merge', 'error');
    try {
      await apiFetch('/api/v1/billing/merge', { method: 'POST', body: JSON.stringify({ billIds: selectedIds }) });
      setSelectedIds([]);
      notify('Bills merged');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const refundBill = async (bill) => {
    try {
      await apiFetch(`/api/v1/billing/${bill._id}/refund`, { method: 'POST', body: JSON.stringify({ amountPaise: bill.paidPaise, reason: 'Owner approved refund' }) });
      notify('Bill refunded');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const submitCashClosing = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/billing/cash-closings', {
        method: 'POST',
        body: JSON.stringify({ branchId, expectedCashPaise: cashTotalPaise, actualCashPaise: Math.round(Number(actualCashRupees) * 100) }),
      });
      notify('Daily cash closing saved');
      setClosingModal(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const paidTotal = bills.filter((b) => b.status === 'Paid').reduce((s, b) => s + (b.totalPaise || 0), 0);
  const pendingTotal = bills.filter((b) => ['Pending', 'Partial'].includes(b.status)).reduce((s, b) => s + ((b.totalPaise || 0) - (b.paidPaise || 0)), 0);
  const cashTotalPaise = bills.flatMap((b) => b.payments || []).filter((p) => p.method === 'Cash').reduce((s, p) => s + (p.amountPaise || 0), 0);
  const visible = tab === 'All' ? bills : bills.filter((b) => b.status === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Payments"
        subtitle="GST invoices, Cash/UPI/Card/Online payments, partial & split bills, refunds, and daily cash closing."
        actions={
          <>
            {selectedIds.length >= 2 && (
              <button type="button" onClick={mergeBills} className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold">
                Merge Selected ({selectedIds.length})
              </button>
            )}
            <button type="button" onClick={() => { setActualCashRupees(Math.round(cashTotalPaise / 100)); setClosingModal(true); }} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
              Daily Cash Closing
            </button>
            <button type="button" onClick={() => setNewBillModal(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">
              + Create Bill
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Collected Revenue" value={formatRupees(paidTotal)} accent="text-emerald-600" />
        <StatCard label="Pending / Partial Due" value={formatRupees(pendingTotal)} accent="text-amber-600" />
        <StatCard label="Cash Collected" value={formatRupees(cashTotalPaise)} sub={`${closings.length} closings logged`} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['All', 'Pending', 'Partial', 'Paid', 'Refunded', 'Cancelled'].map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${tab === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={visible}
          searchKeys={['billNumber', 'customerName', 'tableCode']}
          columns={[
            {
              key: 'billNumber',
              label: 'Invoice #',
              render: (b) => (
                <div className="flex items-center gap-2">
                  {['Pending', 'Partial'].includes(b.status) && (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(b._id)}
                      onChange={(e) => setSelectedIds(e.target.checked ? [...selectedIds, b._id] : selectedIds.filter((id) => id !== b._id))}
                    />
                  )}
                  <div>
                    <div className="font-bold">{b.billNumber}</div>
                    <div className="text-[11px] text-slate-400">{b.tableCode ? `Table ${b.tableCode} • ` : ''}{new Date(b.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              ),
            },
            { key: 'customerName', label: 'Customer' },
            { key: 'totalPaise', label: 'Amount', render: (b) => <div><div className="font-bold">{formatRupees(b.totalPaise)}</div><div className="text-[10px] text-slate-400">Paid: {formatRupees(b.paidPaise)}</div></div> },
            { key: 'status', label: 'Status', render: (b) => <StatusBadge label={b.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (b) => (
                <div className="flex justify-end gap-1.5">
                  {['Pending', 'Partial'].includes(b.status) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayModal(b);
                        setPayForm({ method: 'UPI', amountRupees: Math.round((b.totalPaise - b.paidPaise) / 100), tipRupees: 0 });
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Collect
                    </button>
                  )}
                  {b.status === 'Paid' && (
                    <button type="button" onClick={() => refundBill(b)} className="px-2.5 py-1 border border-rose-200 text-rose-600 rounded text-xs">Refund</button>
                  )}
                  <button type="button" onClick={() => window.print()} className="px-2.5 py-1 border rounded text-xs">Print</button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal open={Boolean(payModal)} onClose={() => setPayModal(null)} title={`Collect Payment • ${payModal?.billNumber || ''}`}>
        <form onSubmit={collectPayment} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Payment Method</label><select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option>UPI</option><option>Cash</option><option>Card</option><option>Online</option></select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Amount (₹)</label><input required type="number" min="1" value={payForm.amountRupees} onChange={(e) => setPayForm({ ...payForm, amountRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Tip (₹)</label><input type="number" min="0" value={payForm.tipRupees} onChange={(e) => setPayForm({ ...payForm, tipRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayModal(null)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-semibold">Record Payment</button>
          </div>
        </form>
      </Modal>

      <Modal open={newBillModal} onClose={() => setNewBillModal(false)} title="Create New Invoice">
        <form onSubmit={createBill} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Customer Name</label><input value={billForm.customerName} onChange={(e) => setBillForm({ ...billForm, customerName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Table Code</label><input value={billForm.tableCode} onChange={(e) => setBillForm({ ...billForm, tableCode: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Item Name</label><input required value={billForm.itemName} onChange={(e) => setBillForm({ ...billForm, itemName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Price (₹)</label><input required type="number" value={billForm.priceRupees} onChange={(e) => setBillForm({ ...billForm, priceRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Qty</label><input type="number" min="1" value={billForm.qty} onChange={(e) => setBillForm({ ...billForm, qty: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Discount (₹)</label><input type="number" min="0" value={billForm.discountRupees} onChange={(e) => setBillForm({ ...billForm, discountRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewBillModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Generate Bill</button>
          </div>
        </form>
      </Modal>

      <Modal open={closingModal} onClose={() => setClosingModal(false)} title="Daily Cash Closing">
        <form onSubmit={submitCashClosing} className="space-y-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl flex justify-between"><span>Expected System Cash:</span><strong>{formatRupees(cashTotalPaise)}</strong></div>
          <div><label className="block font-semibold mb-1">Actual Counted Cash (₹)</label><input type="number" value={actualCashRupees} onChange={(e) => setActualCashRupees(e.target.value)} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setClosingModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl font-semibold">Close Register</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StaffPage() {
  const { branches, activeBranchId, notify } = useOwner();
  const [staff, setStaff] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [rolePerms, setRolePerms] = useState({});
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: ROLES.WAITER, department: 'Service', branchId: '', salaryRupees: 18000, shiftSlot: '11:00 AM - 8:00 PM' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const res = await apiFetch(`/api/v1/staff${q}`);
      setStaff(res.staff || []);
      setAttendance(res.attendance || []);
      setLeaves(res.leaves || []);
      setRolePerms(res.rolePermissions || {});
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  const addStaff = async (e) => {
    e.preventDefault();
    try {
      const br = branches.find((b) => b._id === (form.branchId || branches[0]?._id));
      await apiFetch('/api/v1/staff', {
        method: 'POST',
        body: JSON.stringify({ ...form, branchId: br?._id || null, branchName: br?.name || 'Main Branch', salaryPaise: Number(form.salaryRupees) * 100 }),
      });
      notify('Staff member added & role login created');
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const markAttendance = async (member, status = 'Present') => {
    try {
      await apiFetch('/api/v1/staff/attendance', { method: 'POST', body: JSON.stringify({ staffId: member._id, staffName: member.name, status }) });
      notify(`${member.name} marked ${status}`);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const removeStaff = async (id) => {
    try {
      await apiFetch(`/api/v1/staff/${id}`, { method: 'DELETE' });
      notify('Staff removed');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Role Permissions"
        subtitle="Manage team members, branches, shifts, attendance, leaves, salary, and role-based access control."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">
            + Add Staff Member
          </button>
        }
      />

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={staff}
          searchKeys={['name', 'email', 'role', 'department']}
          columns={[
            { key: 'name', label: 'Staff', render: (s) => <div><div className="font-semibold">{s.name}</div><div className="text-[11px] text-slate-400">{s.email} • {s.branchName}</div></div> },
            { key: 'role', label: 'Role / Dept', render: (s) => <div><StatusBadge label={s.role} /><div className="text-[11px] text-slate-400 mt-0.5">{s.department} • {s.shiftSlot}</div></div> },
            { key: 'salaryPaise', label: 'Salary', render: (s) => <span className="font-semibold">{formatRupees(s.salaryPaise)}/mo</span> },
            { key: 'ordersHandled', label: 'Performance', render: (s) => <span className="text-xs">{s.ordersHandled || 0} orders • ★ {s.rating || 4.8}</span> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (s) => (
                <div className="flex justify-end gap-1.5">
                  <button type="button" onClick={() => markAttendance(s, 'Present')} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded text-xs font-semibold">Check In</button>
                  <button type="button" onClick={() => removeStaff(s._id)} className="px-2.5 py-1 border border-rose-200 text-rose-600 rounded text-xs">Remove</button>
                </div>
              ),
            },
          ]}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold">Recent Attendance ({attendance.length})</h2>
          <div className="divide-y divide-slate-100 text-xs max-h-56 overflow-y-auto">
            {attendance.map((a) => (
              <div key={a._id} className="py-2 flex justify-between items-center">
                <span><strong>{a.staffName}</strong> • {a.date} ({a.checkIn})</span>
                <StatusBadge label={a.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold">Role-Based Access Matrix</h2>
          <div className="space-y-2 text-xs max-h-56 overflow-y-auto">
            {Object.entries(rolePerms).filter(([r]) => r !== 'SUPER_ADMIN' && r !== 'CUSTOMER').map(([r, perms]) => (
              <div key={r} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-bold text-slate-800">{r}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{(perms || []).slice(0, 6).join(', ')}{perms?.length > 6 ? ` +${perms.length - 6} more` : ''}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Staff Member">
        <form onSubmit={addStaff} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Full Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Email *</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Role</label><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{[ROLES.OWNER, ROLES.MANAGER, ROLES.WAITER, ROLES.KITCHEN, ROLES.CASHIER, ROLES.RECEPTIONIST, ROLES.DELIVERY].map((r) => <option key={r}>{r}</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Department</label><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Branch</label><select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Monthly Salary (₹)</label><input type="number" value={form.salaryRupees} onChange={(e) => setForm({ ...form, salaryRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div className="col-span-2"><label className="block font-semibold mb-1">Shift Timing</label><input value={form.shiftSlot} onChange={(e) => setForm({ ...form, shiftSlot: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Add Staff</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
