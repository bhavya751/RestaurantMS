import React, { useState } from 'react';

export function MenuPage() {
  const [items, setItems] = useState([
    { _id: '1', category: 'Starters', name: 'Paneer Tikka', pricePaise: 32000, taxRateBps: 500, station: 'Tandoor', dietaryLabels: ['Veg'], images: [], variants: [{ name: 'Regular', pricePaise: 32000 }], addons: [{ name: 'Extra Mint Chutney', pricePaise: 3000, required: false, maxQty: 2 }], isAvailable: true },
  ]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pricePaise, setPricePaise] = useState(25000);
  const [taxRateBps, setTaxRateBps] = useState(500);
  const [category, setCategory] = useState('Starters');
  const [station, setStation] = useState('Main Kitchen');
  const [images, setImages] = useState([]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch('/api/v1/upload', { method: 'POST', credentials: 'include', body: fd });
    const data = await res.json();
    if (res.ok && data.url) setImages((prev) => [...prev, data.url]);
  };

  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setItems([...items, { _id: `${Date.now()}`, category, name, description, pricePaise: Number(pricePaise), taxRateBps: Number(taxRateBps), station, dietaryLabels: ['Veg'], images, variants: [], addons: [], isAvailable: true }]);
    setName('');
    setDescription('');
    setImages([]);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Menu Management</h1>
      <form onSubmit={add} className="p-4 bg-white rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Item Name" className="px-3 py-2 border rounded-lg text-sm" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="px-3 py-2 border rounded-lg text-sm" />
        <input required type="number" value={pricePaise} onChange={(e) => setPricePaise(e.target.value)} placeholder="Price (paise)" className="px-3 py-2 border rounded-lg text-sm" />
        <input type="number" value={taxRateBps} onChange={(e) => setTaxRateBps(e.target.value)} placeholder="Tax (bps, e.g. 500)" className="px-3 py-2 border rounded-lg text-sm" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="Starters">Starters</option>
          <option value="Mains">Mains</option>
          <option value="Beverages">Beverages</option>
        </select>
        <input value={station} onChange={(e) => setStation(e.target.value)} placeholder="Prep Station" className="px-3 py-2 border rounded-lg text-sm" />
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="text-xs sm:col-span-2" />
        <button className="py-2 bg-orange-600 text-white rounded-lg text-sm font-medium">+ Add Item</button>
      </form>
      <div className="space-y-2">
        {items.map((i) => (
          <div key={i._id} className="p-4 bg-white rounded-xl border flex justify-between items-center">
            <div><div className="font-semibold">{i.name}</div><div className="text-xs text-slate-500">{i.category} • {i.station} • ₹{(i.pricePaise / 100).toFixed(0)}</div></div>
            <div className="flex gap-2">
              <button onClick={() => setItems([...items, { ...i, _id: `${Date.now()}`, name: `${i.name} (Copy)` }])} className="px-3 py-1 border rounded text-xs">Duplicate</button>
              <button onClick={() => setItems(items.map((x) => x._id === i._id ? { ...x, isAvailable: !x.isAvailable } : x))} className={`px-3 py-1 rounded text-xs ${i.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {i.isAvailable ? 'Available' : 'Sold Out'}
              </button>
              <button onClick={() => setItems(items.filter((x) => x._id !== i._id))} className="px-3 py-1 border rounded text-xs text-rose-600">Archive</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
