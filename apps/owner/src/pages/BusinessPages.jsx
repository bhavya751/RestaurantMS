import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, formatRupees, useOwner } from '../api.js';
import { PageHeader, StatCard, DataTable, Modal, StatusBadge, LoadingSpinner, CustomDatePicker } from '../components/OwnerUI.jsx';

export function CustomersPage() {
  const { notify } = useOwner();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [historyModal, setHistoryModal] = useState(null);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', email: '', group: 'Regular', notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/crm/customers');
      setCustomers(res.customers || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const addCustomer = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/crm/customers', { method: 'POST', body: JSON.stringify(form) });
      notify('Customer added');
      setModalOpen(false);
      setForm({ name: '', phone: '', email: '', group: 'Regular', notes: '' });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const viewHistory = async (cust) => {
    setHistoryModal(cust);
    try {
      const res = await apiFetch(`/api/v1/crm/customers/${cust._id}/orders`);
      setHistoryOrders(res.orders || []);
    } catch {
      setHistoryOrders([]);
    }
  };

  const visible = group === 'All' ? customers : customers.filter((c) => c.group === group);
  const repeatCount = customers.filter((c) => (c.ordersCount || 0) > 1).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Management"
        subtitle="Track customer profiles, spending, repeat visits, groups, and order history."
        actions={<button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ Add Customer</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Customers" value={customers.length} />
        <StatCard label="Repeat Customers" value={repeatCount} accent="text-emerald-600" />
        <StatCard label="Total Lifetime Spend" value={formatRupees(customers.reduce((s, c) => s + (c.totalSpentPaise || 0), 0))} accent="text-sky-600" />
      </div>

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={visible}
          searchKeys={['name', 'phone', 'email', 'group']}
          toolbar={
            <select value={group} onChange={(e) => setGroup(e.target.value)} className="px-3 py-1.5 border rounded-xl text-xs bg-white">
              <option value="All">All Groups</option>
              {['Regular', 'VIP', 'Corporate', 'New'].map((g) => <option key={g}>{g}</option>)}
            </select>
          }
          columns={[
            { key: 'name', label: 'Customer', render: (c) => <div><div className="font-semibold">{c.name}</div><div className="text-[11px] text-slate-400">{c.phone} {c.email ? `• ${c.email}` : ''}</div></div> },
            { key: 'group', label: 'Group', render: (c) => <StatusBadge label={c.group} /> },
            { key: 'ordersCount', label: 'Orders', render: (c) => <span className="font-semibold">{c.ordersCount || 0}</span> },
            { key: 'totalSpentPaise', label: 'Total Spent', render: (c) => <span className="font-bold text-emerald-600">{formatRupees(c.totalSpentPaise)}</span> },
            { key: 'loyaltyPoints', label: 'Points', render: (c) => <span>{c.loyaltyPoints || 0} pts</span> },
            { key: 'actions', label: 'History', align: 'right', render: (c) => <button type="button" onClick={() => viewHistory(c)} className="px-3 py-1 border rounded-lg text-xs">Orders</button> },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Customer">
        <form onSubmit={addCustomer} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Full Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Phone *</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Group</label><select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{['Regular', 'VIP', 'Corporate', 'New'].map((g) => <option key={g}>{g}</option>)}</select></div>
          </div>
          <div><label className="block font-semibold mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Save Customer</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyModal)} onClose={() => setHistoryModal(null)} title={`Order History • ${historyModal?.name || ''}`}>
        <div className="space-y-2 text-xs">
          {historyOrders.length === 0 ? <div className="text-slate-400">No orders found for this customer.</div> : historyOrders.map((o) => (
            <div key={o._id} className="p-3 rounded-xl border flex justify-between items-center">
              <div><div className="font-bold">{o.orderNumber}</div><div className="text-slate-400">{new Date(o.createdAt).toLocaleString()}</div></div>
              <div className="text-right"><div className="font-bold">{formatRupees(o.totalPaise)}</div><StatusBadge label={o.status} /></div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export function InventoryPage() {
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [ingredients, setIngredients] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [moveModal, setMoveModal] = useState(null);
  const [moveForm, setMoveForm] = useState({ type: 'in', qty: 5, reason: 'Restock' });
  const [form, setForm] = useState({ name: '', category: 'Produce', unit: 'kg', stockQty: 10, minThreshold: 5, costRupees: 200, expiryDate: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const res = await apiFetch(`/api/v1/ops/ingredients${q}`);
      setIngredients(res.ingredients || []);
      setLogs(res.logs || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  const addIngredient = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/ops/ingredients', {
        method: 'POST',
        body: JSON.stringify({
          branchId,
          name: form.name,
          category: form.category,
          unit: form.unit,
          stockQty: Number(form.stockQty),
          minThreshold: Number(form.minThreshold),
          costPerUnitPaise: Math.round(Number(form.costRupees) * 100),
          expiryDate: form.expiryDate || null,
        }),
      });
      notify('Ingredient added');
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const moveStock = async (e) => {
    e.preventDefault();
    if (!moveModal) return;
    try {
      await apiFetch(`/api/v1/ops/ingredients/${moveModal._id}/move`, {
        method: 'POST',
        body: JSON.stringify({ type: moveForm.type, qty: Number(moveForm.qty), reason: moveForm.reason }),
      });
      notify('Stock updated');
      setMoveModal(null);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const lowCount = ingredients.filter((i) => i.stockQty <= i.minThreshold).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Management"
        subtitle="Track ingredients, stock-in/out, wastage, expiry dates, and automatic low-stock alerts."
        actions={<button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ Add Ingredient</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Ingredients" value={ingredients.length} />
        <StatCard label="Low Stock Alerts" value={lowCount} accent={lowCount > 0 ? 'text-rose-600' : 'text-emerald-600'} />
        <StatCard label="Recent Stock Movements" value={logs.length} />
      </div>

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={ingredients}
          searchKeys={['name', 'category']}
          columns={[
            { key: 'name', label: 'Ingredient', render: (i) => <div><div className="font-semibold">{i.name}</div><div className="text-[11px] text-slate-400">{i.category} {i.expiryDate ? `• Exp: ${new Date(i.expiryDate).toLocaleDateString()}` : ''}</div></div> },
            { key: 'stockQty', label: 'Current Stock', render: (i) => <span className="font-bold">{i.stockQty} {i.unit}</span> },
            { key: 'minThreshold', label: 'Threshold', render: (i) => <span>{i.minThreshold} {i.unit}</span> },
            { key: 'status', label: 'Health', render: (i) => <StatusBadge label={i.stockQty <= i.minThreshold ? 'Low Stock' : 'Active'} /> },
            {
              key: 'actions',
              label: 'Stock Move',
              align: 'right',
              render: (i) => (
                <button type="button" onClick={() => { setMoveModal(i); setMoveForm({ type: 'in', qty: 5, reason: 'Restock' }); }} className="px-3 py-1 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                  Stock In / Out
                </button>
              ),
            },
          ]}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
        <h2 className="text-sm font-bold">Ingredient Usage &amp; Wastage Log</h2>
        <div className="divide-y divide-slate-100 text-xs max-h-52 overflow-y-auto">
          {logs.map((l) => (
            <div key={l._id} className="py-2 flex justify-between items-center">
              <span><strong>{l.ingredientName}</strong> ({l.type.toUpperCase()} {l.qty}) • <span className="text-slate-500">{l.reason}</span></span>
              <span className="text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Ingredient">
        <form onSubmit={addIngredient} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Ingredient Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Unit (kg, L, pcs)</label><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Initial Stock</label><input type="number" step="0.1" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Min Threshold</label><input type="number" step="0.1" value={form.minThreshold} onChange={(e) => setForm({ ...form, minThreshold: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Expiry Date</label><CustomDatePicker value={form.expiryDate} onChange={(val) => setForm({ ...form, expiryDate: val })} placeholder="dd-mm-yyyy" placement="top" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Add Ingredient</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(moveModal)} onClose={() => setMoveModal(null)} title={`Update Stock • ${moveModal?.name || ''}`}>
        <form onSubmit={moveStock} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Movement Type</label><select value={moveForm.type} onChange={(e) => setMoveForm({ ...moveForm, type: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option value="in">Stock In (+)</option><option value="out">Stock Out (-)</option><option value="wastage">Wastage (-)</option><option value="adjustment">Set Exact Qty</option></select></div>
          <div><label className="block font-semibold mb-1">Quantity ({moveModal?.unit})</label><input required type="number" step="0.1" value={moveForm.qty} onChange={(e) => setMoveForm({ ...moveForm, qty: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div><label className="block font-semibold mb-1">Reason</label><input value={moveForm.reason} onChange={(e) => setMoveForm({ ...moveForm, reason: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMoveModal(null)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Update Stock</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SuppliersPage() {
  const { notify } = useOwner();
  const [suppliers, setSuppliers] = useState([]);
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supModal, setSupModal] = useState(false);
  const [poModal, setPoModal] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', contactPerson: '', phone: '', email: '', category: 'Groceries' });
  const [poForm, setPoForm] = useState({ supplierId: '', itemName: 'Cooking Oil (15L)', qty: 2, totalRupees: 4500 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/ops/suppliers');
      setSuppliers(res.suppliers || []);
      setPos(res.purchaseOrders || []);
      if (!poForm.supplierId && res.suppliers?.length) setPoForm((p) => ({ ...p, supplierId: res.suppliers[0]._id }));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, poForm.supplierId]);

  useEffect(() => { load(); }, [load]);

  const addSupplier = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/ops/suppliers', { method: 'POST', body: JSON.stringify(supForm) });
      notify('Supplier added');
      setSupModal(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const createPo = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/ops/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({ supplierId: poForm.supplierId, items: [{ name: poForm.itemName, qty: Number(poForm.qty), unit: 'unit', costPaise: Math.round(Number(poForm.totalRupees) * 100) }], totalPaise: Math.round(Number(poForm.totalRupees) * 100) }),
      });
      notify('Purchase order created');
      setPoModal(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const updatePoStatus = async (id, status) => {
    try {
      await apiFetch(`/api/v1/ops/purchase-orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      notify(`PO marked ${status}`);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier Management"
        subtitle="Manage suppliers, purchase orders, invoices, and pending payments."
        actions={
          <>
            <button type="button" onClick={() => setPoModal(true)} className="px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold">+ Create PO</button>
            <button type="button" onClick={() => setSupModal(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ Add Supplier</button>
          </>
        }
      />

      {loading ? <LoadingSpinner /> : (
        <>
          <DataTable
            rows={suppliers}
            searchKeys={['name', 'contactPerson', 'category']}
            columns={[
              { key: 'name', label: 'Supplier', render: (s) => <div><div className="font-semibold">{s.name}</div><div className="text-[11px] text-slate-400">{s.contactPerson} • {s.phone}</div></div> },
              { key: 'category', label: 'Category' },
              { key: 'totalPurchasedPaise', label: 'Total Purchased', render: (s) => formatRupees(s.totalPurchasedPaise) },
              { key: 'pendingBalancePaise', label: 'Pending Due', render: (s) => <span className="font-bold text-rose-600">{formatRupees(s.pendingBalancePaise)}</span> },
            ]}
          />

          <DataTable
            rows={pos}
            searchKeys={['poNumber', 'supplierName', 'status']}
            columns={[
              { key: 'poNumber', label: 'PO #', render: (p) => <span className="font-bold">{p.poNumber}</span> },
              { key: 'supplierName', label: 'Supplier' },
              { key: 'totalPaise', label: 'Total', render: (p) => <span className="font-semibold">{formatRupees(p.totalPaise)}</span> },
              { key: 'status', label: 'Status', render: (p) => <StatusBadge label={p.status} /> },
              {
                key: 'actions',
                label: 'Actions',
                align: 'right',
                render: (p) => (
                  <div className="flex justify-end gap-1.5">
                    {p.status === 'Ordered' && <button type="button" onClick={() => updatePoStatus(p._id, 'Received')} className="px-2.5 py-1 bg-sky-600 text-white rounded text-xs">Receive</button>}
                    {p.status !== 'Paid' && <button type="button" onClick={() => updatePoStatus(p._id, 'Paid')} className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs">Mark Paid</button>}
                  </div>
                ),
              },
            ]}
          />
        </>
      )}

      <Modal open={supModal} onClose={() => setSupModal(false)} title="Add Supplier">
        <form onSubmit={addSupplier} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Supplier Name *</label><input required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Contact Person</label><input value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Phone *</label><input required value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Email</label><input value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Category</label><input value={supForm.category} onChange={(e) => setSupForm({ ...supForm, category: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSupModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Save Supplier</button>
          </div>
        </form>
      </Modal>

      <Modal open={poModal} onClose={() => setPoModal(false)} title="Create Purchase Order">
        <form onSubmit={createPo} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Supplier *</label><select required value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
          <div><label className="block font-semibold mb-1">Items Description *</label><input required value={poForm.itemName} onChange={(e) => setPoForm({ ...poForm, itemName: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Quantity</label><input type="number" min="1" value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Total Cost (₹) *</label><input required type="number" min="1" value={poForm.totalRupees} onChange={(e) => setPoForm({ ...poForm, totalRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPoModal(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Create PO</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ExpensesPage() {
  const { branches, activeBranchId, notify } = useOwner();
  const branchId = activeBranchId !== 'all' ? activeBranchId : (branches[0]?._id || '');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Rent', amountRupees: '', paymentMethod: 'Bank Transfer', notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = activeBranchId && activeBranchId !== 'all' ? `?branchId=${activeBranchId}` : '';
      const res = await apiFetch(`/api/v1/ops/expenses${q}`);
      setExpenses(res.expenses || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeBranchId, notify]);

  useEffect(() => { load(); }, [load]);

  const addExpense = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/ops/expenses', {
        method: 'POST',
        body: JSON.stringify({ branchId, title: form.title, category: form.category, amountPaise: Math.round(Number(form.amountRupees) * 100), paymentMethod: form.paymentMethod, notes: form.notes }),
      });
      notify('Expense recorded');
      setModalOpen(false);
      setForm({ title: '', category: 'Rent', amountRupees: '', paymentMethod: 'Bank Transfer', notes: '' });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteExpense = async (id) => {
    try {
      await apiFetch(`/api/v1/ops/expenses/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const visible = catFilter === 'All' ? expenses : expenses.filter((e) => e.category === catFilter);
  const totalPaise = visible.reduce((s, e) => s + (e.amountPaise || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Management"
        subtitle="Record rent, electricity, staff salaries, food purchases, and maintenance expenses."
        actions={<button type="button" onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">+ Add Expense</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard label="Total Recorded Expenses" value={formatRupees(totalPaise)} accent="text-rose-600" />
        <StatCard label="Entries" value={visible.length} />
      </div>

      {loading ? <LoadingSpinner /> : (
        <DataTable
          rows={visible}
          searchKeys={['title', 'category', 'paymentMethod']}
          toolbar={
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-1.5 border rounded-xl text-xs bg-white">
              <option value="All">All Categories</option>
              {['Rent', 'Electricity', 'Salaries', 'Food Purchases', 'Maintenance', 'Other'].map((c) => <option key={c}>{c}</option>)}
            </select>
          }
          columns={[
            { key: 'title', label: 'Expense', render: (e) => <div><div className="font-semibold">{e.title}</div><div className="text-[11px] text-slate-400">{new Date(e.expenseDate || e.createdAt).toLocaleDateString()} • {e.paymentMethod}</div></div> },
            { key: 'category', label: 'Category', render: (e) => <StatusBadge label={e.category} /> },
            { key: 'amountPaise', label: 'Amount', render: (e) => <span className="font-bold text-rose-600">{formatRupees(e.amountPaise)}</span> },
            { key: 'actions', label: 'Action', align: 'right', render: (e) => <button type="button" onClick={() => deleteExpense(e._id)} className="px-2.5 py-1 border border-rose-200 text-rose-600 rounded text-xs">Delete</button> },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Expense">
        <form onSubmit={addExpense} className="space-y-3 text-xs">
          <div><label className="block font-semibold mb-1">Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Electricity Bill Dec" className="w-full px-3 py-2 border rounded-xl" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block font-semibold mb-1">Category</label><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{['Rent', 'Electricity', 'Salaries', 'Food Purchases', 'Maintenance', 'Other'].map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Amount (₹) *</label><input required type="number" min="1" value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>
          <div><label className="block font-semibold mb-1">Payment Method</label><select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white"><option>Bank Transfer</option><option>UPI</option><option>Cash</option><option>Card</option></select></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">Save Expense</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
