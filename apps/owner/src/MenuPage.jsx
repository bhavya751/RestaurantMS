import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, exportCsv, formatRupees, useOwner } from './api.js';
import { PageHeader, DataTable, Modal, StatusBadge, LoadingSpinner } from './components/OwnerUI.jsx';

const CATEGORIES = ['Starters', 'Mains', 'Breads', 'Rice & Biryani', 'Beverages', 'Desserts'];
const FOOD_TYPES = ['Veg', 'Non-Veg', 'Egg', 'Vegan'];

export function MenuPage() {
  const { notify } = useOwner();
  const [items, setItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Starters',
    subcategory: '',
    description: '',
    priceRupees: 250,
    discountPriceRupees: '',
    taxRateBps: 500,
    station: 'Main Kitchen',
    foodType: 'Veg',
    prepTimeMinutes: 15,
    tags: '',
    ingredientsInfo: '',
    images: [],
    variants: [],
    addons: [],
    recipe: [],
    scheduleStart: '',
    scheduleEnd: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [menuRes, invRes] = await Promise.all([
        apiFetch('/api/v1/menu'),
        apiFetch('/api/v1/ops/ingredients').catch(() => ({ ingredients: [] })),
      ]);
      setItems(menuRes.items || []);
      setIngredients(invRes.ingredients || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '', category: 'Starters', subcategory: '', description: '', priceRupees: 250,
      discountPriceRupees: '', taxRateBps: 500, station: 'Main Kitchen', foodType: 'Veg',
      prepTimeMinutes: 15, tags: '', ingredientsInfo: '', images: [], variants: [], addons: [], recipe: [],
      scheduleStart: '', scheduleEnd: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name || '',
      category: item.category || 'Mains',
      subcategory: item.subcategory || '',
      description: item.description || '',
      priceRupees: Math.round((item.pricePaise || 0) / 100),
      discountPriceRupees: item.discountPricePaise ? Math.round(item.discountPricePaise / 100) : '',
      taxRateBps: item.taxRateBps ?? 500,
      station: item.station || 'Main Kitchen',
      foodType: item.foodType || (item.dietaryLabels?.[0] === 'Non-Veg' ? 'Non-Veg' : 'Veg'),
      prepTimeMinutes: item.prepTimeMinutes || 15,
      tags: (item.tags || []).join(', '),
      ingredientsInfo: item.ingredientsInfo || '',
      images: item.images || [],
      variants: item.variants || [],
      addons: item.addons || [],
      recipe: item.recipe || [],
      scheduleStart: item.schedule?.startTime || '',
      scheduleEnd: item.schedule?.endTime || '',
    });
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('image', file);
      const data = await apiFetch('/api/v1/upload', { method: 'POST', body: fd });
      if (data.url) setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }));
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      category: form.category,
      subcategory: form.subcategory,
      description: form.description,
      pricePaise: Math.round(Number(form.priceRupees) * 100),
      discountPricePaise: form.discountPriceRupees ? Math.round(Number(form.discountPriceRupees) * 100) : null,
      taxRateBps: Number(form.taxRateBps),
      station: form.station,
      foodType: form.foodType,
      dietaryLabels: [form.foodType],
      prepTimeMinutes: Number(form.prepTimeMinutes),
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      ingredientsInfo: form.ingredientsInfo,
      images: form.images,
      variants: form.variants,
      addons: form.addons,
      recipe: form.recipe.filter((r) => r.ingredientId && r.qty > 0),
      schedule: (form.scheduleStart || form.scheduleEnd) ? { startTime: form.scheduleStart, endTime: form.scheduleEnd, days: [] } : undefined,
    };
    try {
      if (editing) {
        await apiFetch(`/api/v1/menu/${editing._id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        notify('Menu item updated');
      } else {
        await apiFetch('/api/v1/menu', { method: 'POST', body: JSON.stringify(payload) });
        notify('Menu item added');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleAvail = async (item) => {
    try {
      await apiFetch(`/api/v1/menu/${item._id}`, { method: 'PATCH', body: JSON.stringify({ isAvailable: !item.isAvailable }) });
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const duplicateItem = async (item) => {
    try {
      await apiFetch(`/api/v1/menu/${item._id}/duplicate`, { method: 'POST' });
      notify('Item duplicated');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteItem = async (item) => {
    try {
      await apiFetch(`/api/v1/menu/${item._id}`, { method: 'DELETE' });
      notify('Item deleted');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleBulkExport = () => {
    exportCsv(
      'menu-items.csv',
      ['Name', 'Category', 'Food Type', 'Price (INR)', 'Station', 'Available'],
      items.map((i) => [i.name, i.category, i.foodType || i.dietaryLabels?.[0] || 'Veg', (i.pricePaise / 100).toFixed(0), i.station, i.isAvailable ? 'Yes' : 'No'])
    );
  };

  const visible = items.filter((i) => {
    if (catFilter !== 'All' && i.category !== catFilter) return false;
    const ft = i.foodType || i.dietaryLabels?.[0] || 'Veg';
    if (typeFilter !== 'All' && ft !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Management"
        subtitle="Manage categories, pricing, variants, add-ons, recipe ingredients, and availability."
        actions={
          <>
            <button type="button" onClick={handleBulkExport} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold hover:bg-slate-50">
              Export CSV
            </button>
            <button type="button" onClick={openCreate} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm">
              + Add Menu Item
            </button>
          </>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={visible}
          searchKeys={['name', 'category', 'station']}
          toolbar={
            <>
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white">
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white">
                <option value="All">All Food Types</option>
                {FOOD_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </>
          }
          columns={[
            {
              key: 'name',
              label: 'Dish',
              render: (r) => (
                <div>
                  <div className="font-semibold text-slate-900 flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${r.foodType === 'Non-Veg' || r.dietaryLabels?.[0] === 'Non-Veg' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                    {r.name}
                    {(r.tags || []).map((t) => <span key={t} className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px]">{t}</span>)}
                  </div>
                  <div className="text-[11px] text-slate-400">{r.category}{r.subcategory ? ` • ${r.subcategory}` : ''} • {r.station} • {r.prepTimeMinutes || 15} min</div>
                </div>
              ),
            },
            {
              key: 'pricePaise',
              label: 'Price',
              render: (r) => (
                <div>
                  <span className="font-semibold">{formatRupees(r.discountPricePaise || r.pricePaise)}</span>
                  {r.discountPricePaise && <span className="ml-1.5 text-[11px] line-through text-slate-400">{formatRupees(r.pricePaise)}</span>}
                </div>
              ),
            },
            {
              key: 'recipe',
              label: 'Recipe / Variants',
              render: (r) => (
                <div className="text-[11px] text-slate-500">
                  {(r.variants?.length || 0)} variants • {(r.addons?.length || 0)} add-ons • {(r.recipe?.length || 0)} ingredients
                </div>
              ),
            },
            {
              key: 'isAvailable',
              label: 'Status',
              render: (r) => (
                <button type="button" onClick={() => toggleAvail(r)}>
                  <StatusBadge label={r.isAvailable ? 'Active' : 'Out of Stock'} />
                </button>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1.5">
                  <button type="button" onClick={() => openEdit(r)} className="px-2.5 py-1 border rounded-lg text-xs hover:bg-slate-50">Edit</button>
                  <button type="button" onClick={() => duplicateItem(r)} className="px-2.5 py-1 border rounded-lg text-xs hover:bg-slate-50">Copy</button>
                  <button type="button" onClick={() => deleteItem(r)} className="px-2.5 py-1 border border-rose-200 text-rose-600 rounded-lg text-xs hover:bg-rose-50">Delete</button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Menu Item' : 'Add Menu Item'} maxWidth="max-w-2xl">
        <form onSubmit={save} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2"><label className="block font-semibold mb-1">Dish Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Food Type</label><select value={form.foodType} onChange={(e) => setForm({ ...form, foodType: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{FOOD_TYPES.map((f) => <option key={f}>{f}</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Category</label><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="block font-semibold mb-1">Subcategory</label><input value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="e.g. Tandoor" className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Prep Station</label><input value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Price (₹) *</label><input required type="number" min="1" value={form.priceRupees} onChange={(e) => setForm({ ...form, priceRupees: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Discounted Price (₹)</label><input type="number" value={form.discountPriceRupees} onChange={(e) => setForm({ ...form, discountPriceRupees: e.target.value })} placeholder="Optional" className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Prep Time (mins)</label><input type="number" value={form.prepTimeMinutes} onChange={(e) => setForm({ ...form, prepTimeMinutes: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div className="sm:col-span-2"><label className="block font-semibold mb-1">Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-xl" /></div>
            <div><label className="block font-semibold mb-1">Tags (comma separated)</label><input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Best Seller, Popular" className="w-full px-3 py-2 border rounded-xl" /></div>
          </div>

          {/* Recipe linking for auto stock deduction */}
          <div className="p-3 bg-slate-50 rounded-xl space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Recipe Ingredients (Auto-deducted on Order)</span>
              <button type="button" onClick={() => setForm((f) => ({ ...f, recipe: [...f.recipe, { ingredientId: ingredients[0]?._id || '', name: ingredients[0]?.name || '', qty: 0.2, unit: ingredients[0]?.unit || 'kg' }] }))} className="px-2.5 py-1 bg-white border rounded-lg text-[11px] font-semibold">
                + Link Ingredient
              </button>
            </div>
            {form.recipe.map((rec, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <select
                  value={rec.ingredientId}
                  onChange={(e) => {
                    const ing = ingredients.find((x) => x._id === e.target.value);
                    const next = [...form.recipe];
                    next[idx] = { ...next[idx], ingredientId: e.target.value, name: ing?.name || '', unit: ing?.unit || 'kg' };
                    setForm({ ...form, recipe: next });
                  }}
                  className="flex-1 px-2 py-1.5 border rounded-lg bg-white"
                >
                  <option value="">Select ingredient...</option>
                  {ingredients.map((ing) => <option key={ing._id} value={ing._id}>{ing.name} ({ing.unit})</option>)}
                </select>
                <input
                  type="number"
                  step="0.05"
                  value={rec.qty}
                  onChange={(e) => {
                    const next = [...form.recipe];
                    next[idx] = { ...next[idx], qty: Number(e.target.value) };
                    setForm({ ...form, recipe: next });
                  }}
                  className="w-24 px-2 py-1.5 border rounded-lg bg-white"
                  placeholder="Qty"
                />
                <button type="button" onClick={() => setForm({ ...form, recipe: form.recipe.filter((_, i) => i !== idx) })} className="text-rose-600 font-bold px-2">×</button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="text-xs" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-sky-600 text-white rounded-xl font-semibold">{editing ? 'Save Item' : 'Create Item'}</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
