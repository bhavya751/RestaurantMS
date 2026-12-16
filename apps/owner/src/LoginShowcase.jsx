import React, { useState, useEffect } from 'react';

const MODULES = [
  {
    id: 'floorplan',
    title: 'Floorplan',
    subtitle: "Every table's status, live",
    headerTitle: 'Floorplan',
    greeting: 'Good afternoon, Owner',
    activeTables: '4 tables active',
    bookings: '18',
    orders: '7',
    occupancy: '78%',
  },
  {
    id: 'bookings',
    title: 'Bookings',
    subtitle: 'Reservations and wait list in order',
    headerTitle: 'Bookings',
    greeting: 'Good afternoon, Owner',
    activeTables: '5 tables active',
    bookings: '18',
    orders: '5',
    occupancy: '78%',
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    subtitle: 'Orders reach the kitchen screen instantly',
    headerTitle: 'Kitchen',
    greeting: 'Good afternoon, Owner',
    activeTables: '6 tables active',
    bookings: '18',
    orders: '9',
    occupancy: '78%',
  },
  {
    id: 'billing',
    title: 'Billing',
    subtitle: 'Bills, tax and payment in a few taps',
    headerTitle: 'Billing',
    greeting: 'Good afternoon, Owner',
    activeTables: '3 tables active',
    bookings: '18',
    orders: '8',
    occupancy: '78%',
  },
];

export function LoginShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [counts, setCounts] = useState({ bookings: 0, orders: 0, occupancy: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % MODULES.length);
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  const mod = MODULES[activeIdx];

  useEffect(() => {
    const targetBookings = Number(mod.bookings);
    const targetOrders = Number(mod.orders);
    const targetOccupancy = parseInt(mod.occupancy, 10);
    const start = { ...counts };
    const startTime = performance.now();
    const duration = 550;
    let rafId;

    const tick = (now) => {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setCounts({
        bookings: Math.round(start.bookings + (targetBookings - start.bookings) * eased),
        orders: Math.round(start.orders + (targetOrders - start.orders) * eased),
        occupancy: Math.round(start.occupancy + (targetOccupancy - start.occupancy) * eased),
      });
      if (t < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx]);

  return (
    <div className="hidden lg:flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white p-8 xl:p-10 overflow-hidden relative shadow-2xl gap-6">
      <style>{`
        @keyframes loginFadeUp {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes loginProgress {
          from { width: 0%; }
          to { width: 100%; }
        }
        @keyframes loginPhoneFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
      `}</style>

      <div className="space-y-4 z-10">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-sky-300">
          One place for your restaurant
        </div>
        <h2 className="text-3xl font-bold leading-tight text-white">
          Tables, bookings, kitchen and billing, together.
        </h2>
        <div className="flex flex-wrap gap-3 text-[11px] text-sky-100/90 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-sky-500/20 text-sky-300 flex items-center justify-center text-[10px]">✓</span>
            Live 2D floor plan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-sky-500/20 text-sky-300 flex items-center justify-center text-[10px]">✓</span>
            Instant reservations &amp; waitlist
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-sky-500/20 text-sky-300 flex items-center justify-center text-[10px]">✓</span>
            QR ordering &amp; Kitchen Display
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5 items-center z-10">
        {/* Left 4 Interactive Tabs */}
        <div className="col-span-6 space-y-2.5">
          {MODULES.map((m, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`relative w-full text-left px-4 py-3 rounded-xl border transition-all overflow-hidden ${
                  active
                    ? 'bg-white/10 border-sky-400/50 shadow-lg'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                }`}
              >
                <div className={`text-xs font-bold ${active ? 'text-white' : 'text-slate-300'}`}>
                  {m.title}
                </div>
                <div className={`text-[11px] mt-0.5 ${active ? 'text-sky-200' : 'text-slate-400'}`}>
                  {m.subtitle}
                </div>
                {active && (
                  <span
                    key={`bar-${activeIdx}`}
                    className="absolute left-0 bottom-0 h-[2px] bg-sky-400"
                    style={{ animation: 'loginProgress 2200ms linear forwards' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right Animated Phone Screen */}
        <div className="col-span-6 flex justify-center">
          <div
            className="w-64 rounded-[38px] p-1.5 bg-slate-950 ring-1 ring-white/15 shadow-2xl"
            style={{ animation: 'loginPhoneFloat 3s ease-in-out infinite' }}
          >
            <div className="rounded-[32px] bg-white text-slate-900 overflow-hidden flex flex-col">
              <div className="bg-[#0277BD] text-white px-4 pt-2.5 pb-3.5">
                <div className="flex items-center justify-between text-[9px] text-sky-100/90 mb-2">
                  <span className="font-semibold">9:41</span>
                  <div className="w-16 h-3.5 rounded-full bg-slate-950" />
                  <span>5G</span>
                </div>
                <div className="text-sm font-bold leading-tight">{mod.headerTitle}</div>
                <div className="text-[10px] text-sky-100">Overview</div>
              </div>

              <div key={mod.id} className="p-4 min-h-[380px] flex-1 bg-slate-50/70 flex flex-col justify-between" style={{ animation: 'loginFadeUp 220ms ease-out both' }}>
                {mod.id === 'floorplan' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      ['T1', 'Dining', 'bg-sky-50 border-sky-200 text-sky-700'],
                      ['T2', 'Cooking', 'bg-amber-50 border-amber-200 text-amber-700'],
                      ['T3', 'Reserved', 'bg-indigo-50 border-indigo-200 text-indigo-700'],
                      ['T4', 'Free', 'bg-white border-slate-200 text-slate-500'],
                      ['T5', 'Cooking', 'bg-amber-50 border-amber-200 text-amber-700'],
                      ['T6', 'Free', 'bg-white border-slate-200 text-slate-500'],
                    ].map(([id, status, cls], i) => (
                      <div
                        key={id}
                        className={`rounded-xl border py-3 px-2 text-center ${cls}`}
                        style={{ animation: `loginFadeUp 200ms ease-out ${i * 35}ms both` }}
                      >
                        <div className="text-xs font-bold text-slate-900">{id}</div>
                        <div className="text-[10px] font-semibold mt-0.5">{status}</div>
                      </div>
                    ))}
                  </div>
                )}

                {mod.id === 'bookings' && (
                  <div className="space-y-2.5">
                    {[
                      ['Sharma Family', '4 guests', 'Confirmed', 'bg-emerald-50 text-emerald-700'],
                      ['Mehta', '2 guests', 'Waitlist', 'bg-amber-50 text-amber-700'],
                      ['Patel', '6 guests · Table 2', 'Confirmed', 'bg-emerald-50 text-emerald-700'],
                    ].map(([name, meta, badge, cls], i) => (
                      <div
                        key={name}
                        className="rounded-xl bg-white border border-slate-200/80 p-3 flex items-center justify-between gap-2"
                        style={{ animation: `loginFadeUp 200ms ease-out ${i * 45}ms both` }}
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">{name}</div>
                          <div className="text-[10px] text-slate-400">{meta}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold shrink-0 ${cls}`}>
                          {badge}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {mod.id === 'kitchen' && (
                  <div className="space-y-2.5">
                    {[
                      ['Table 4', '2× Paneer Tikka', 'Cooking', 'bg-amber-50 text-amber-700'],
                      ['Table 1', '1× Veg Biryani × 2', 'Cooking', 'bg-amber-50 text-amber-700'],
                      ['Table 6', '3× Butter Naan', 'Ready', 'bg-emerald-50 text-emerald-700'],
                    ].map(([tbl, items, status, cls], i) => (
                      <div
                        key={tbl}
                        className="rounded-xl bg-white border border-slate-200/80 p-3 flex items-center justify-between gap-2"
                        style={{ animation: `loginFadeUp 200ms ease-out ${i * 45}ms both` }}
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">{tbl}</div>
                          <div className="text-[10px] text-slate-400">{items}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold shrink-0 ${cls}`}>
                          {status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {mod.id === 'billing' && (
                  <div className="space-y-3">
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3 space-y-2 text-[11px]">
                      <div className="flex justify-between font-bold text-slate-900 pb-1.5 border-b border-slate-100">
                        <span>Table 2</span>
                        <span className="text-slate-400 font-normal">Bill #1042</span>
                      </div>
                      <div className="flex justify-between text-slate-600"><span>Paneer Tikka</span><span>₹360</span></div>
                      <div className="flex justify-between text-slate-600"><span>Dal Makhani</span><span>₹260</span></div>
                      <div className="flex justify-between text-slate-600"><span>Butter Naan × 4</span><span>₹160</span></div>
                      <div className="flex justify-between text-slate-400"><span>GST 5%</span><span>₹39</span></div>
                      <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-100 text-xs">
                        <span>Total</span>
                        <span>₹872</span>
                      </div>
                    </div>
                    <div className="w-full py-2 rounded-xl bg-[#0277BD] text-white text-[11px] font-semibold text-center shadow-sm">
                      Collect payment
                    </div>
                  </div>
                )}

                <div className="pt-3 flex justify-center">
                  <div className="w-20 h-1 rounded-full bg-slate-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Live Overview Card (fixed container, counting numbers) */}
      <div className="bg-white text-slate-900 rounded-2xl shadow-2xl p-4 sm:p-5 border border-white/20 z-10">
        <div className="flex justify-between items-center mb-3">
          <div>
            <div className="text-sm font-bold">{mod.greeting}</div>
            <div className="text-[11px] text-slate-400">Live restaurant overview</div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
            ● {mod.activeTables}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-slate-400 text-[11px]">Today&apos;s Bookings</div>
            <div className="text-lg font-bold mt-0.5 tabular-nums">{counts.bookings}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-slate-400 text-[11px]">Active Orders</div>
            <div className="text-lg font-bold mt-0.5 tabular-nums">{counts.orders}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl">
            <div className="text-slate-400 text-[11px]">Occupancy</div>
            <div className="text-lg font-bold mt-0.5 text-blue-600 tabular-nums">{counts.occupancy}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
