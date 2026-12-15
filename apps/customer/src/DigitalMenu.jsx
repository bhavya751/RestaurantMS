import React, { useState } from 'react';

export function DigitalMenu({ items = [], onAddToCart }) {
  const categories = ['All', ...new Set(items.map((i) => i.category || 'Mains'))];
  const [activeCat, setActiveCat] = useState('All');
  const [modalItem, setModalItem] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);

  const visible = activeCat === 'All' ? items : items.filter((i) => (i.category || 'Mains') === activeCat);

  const openModal = (item) => {
    setModalItem(item);
    setSelectedVariant(item.variants?.[0] || null);
    setSelectedAddons([]);
  };

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.name === addon.name) ? prev.filter((a) => a.name !== addon.name) : [...prev, addon]
    );
  };

  const livePrice = modalItem
    ? (selectedVariant?.pricePaise ?? modalItem.pricePaise) + selectedAddons.reduce((s, a) => s + a.pricePaise, 0)
    : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button key={c} onClick={() => setActiveCat(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium ${activeCat === c ? 'bg-orange-600 text-white' : 'bg-white border'}`}>
            {c}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visible.map((item) => (
          <div key={item._id} onClick={() => item.isAvailable && openModal(item)} className="p-4 bg-white rounded-xl border flex justify-between items-center cursor-pointer hover:shadow">
            <div>
              <div className="font-semibold flex items-center gap-2">
                {item.name}
                {!item.isAvailable && <span className="text-[10px] px-2 py-0.5 bg-rose-100 text-rose-700 rounded-full">Sold Out</span>}
              </div>
              <div className="flex gap-1 mt-1">
                {item.dietaryLabels?.map((d) => <span key={d} className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">{d}</span>)}
              </div>
            </div>
            <div className="font-semibold text-orange-600">₹{(item.pricePaise / 100).toFixed(0)}</div>
          </div>
        ))}
      </div>

      {modalItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold">{modalItem.name}</h3>
            {modalItem.variants?.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-semibold">Select Size / Variant</div>
                {modalItem.variants.map((v) => (
                  <label key={v.name} className="flex justify-between text-sm">
                    <span><input type="radio" name="variant" checked={selectedVariant?.name === v.name} onChange={() => setSelectedVariant(v)} className="mr-2" />{v.name}</span>
                    <span>₹{(v.pricePaise / 100).toFixed(0)}</span>
                  </label>
                ))}
              </div>
            )}
            {modalItem.addons?.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-semibold">Add-ons</div>
                {modalItem.addons.map((a) => (
                  <label key={a.name} className="flex justify-between text-sm">
                    <span><input type="checkbox" checked={selectedAddons.some((x) => x.name === a.name)} onChange={() => toggleAddon(a)} className="mr-2" />{a.name}</span>
                    <span>+₹{(a.pricePaise / 100).toFixed(0)}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t">
              <button onClick={() => setModalItem(null)} className="px-4 py-2 border rounded-lg text-sm">Close</button>
              <button onClick={() => { onAddToCart?.({ ...modalItem, selectedVariant, selectedAddons, finalPricePaise: livePrice }); setModalItem(null); }} className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium">
                Add • ₹{(livePrice / 100).toFixed(0)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
