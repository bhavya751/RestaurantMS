import React, { useState } from 'react';

export function BranchesPage() {
  const [branches, setBranches] = useState([
    { _id: 'b1', name: 'ABC Indiranagar', address: '100 Feet Rd, Indiranagar', city: 'Bengaluru', hours: '11:00 AM - 11:00 PM' },
  ]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');

  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBranches([...branches, { _id: `b-${Date.now()}`, name, address, city, hours: '11:00 AM - 11:00 PM' }]);
    setName('');
    setAddress('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Branches Management</h1>
      <form onSubmit={add} className="p-4 bg-white rounded-xl border grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Branch Name" className="px-3 py-2 border rounded-lg text-sm" />
        <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" className="px-3 py-2 border rounded-lg text-sm" />
        <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="px-3 py-2 border rounded-lg text-sm" />
        <button className="py-2 bg-orange-600 text-white rounded-lg text-sm font-medium">+ Add Branch</button>
      </form>
      <div className="space-y-2">
        {branches.map((b) => (
          <div key={b._id} className="p-4 bg-white rounded-xl border flex justify-between items-center">
            <div><div className="font-semibold">{b.name}</div><div className="text-xs text-slate-500">{b.address}, {b.city} • {b.hours}</div></div>
            <button onClick={() => setBranches(branches.filter((x) => x._id !== b._id))} className="px-3 py-1 border rounded text-xs text-rose-600">Archive</button>
          </div>
        ))}
      </div>
    </div>
  );
}
