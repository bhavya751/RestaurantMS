import React, { useState } from 'react';

const CYCLE_MS = 4500;

const FEATURES = [
  {
    id: 'floors',
    label: 'Floor and tables',
    title: 'Floor and tables',
    desc: 'Design your floor in 2D, merge tables for large parties and see live occupancy in real time.',
    windowSubtitle: 'Floor • Ground floor',
    windowTitle: 'Tables',
    navIndex: 0,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'reservations',
    label: 'Reservations and holds',
    title: 'Reservations and holds',
    desc: 'Prevent double-bookings with atomic slot locks, 10-minute holds and a walk-in waitlist.',
    windowSubtitle: 'Today • 8:00 PM',
    windowTitle: 'Reservations',
    navIndex: 1,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    id: 'kds',
    label: 'QR ordering and live KDS',
    title: 'QR ordering and live KDS',
    desc: 'Guests scan the table QR to order directly while kitchen stations update tickets live.',
    windowSubtitle: 'Kitchen • Live tickets',
    windowTitle: 'Kitchen display',
    navIndex: 2,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z" />
      </svg>
    ),
  },
  {
    id: 'menu',
    label: 'Menu and stock',
    title: 'Menu and stock',
    desc: 'Variants, add-ons and one-click out-of-stock, with raw material alerts before you run out.',
    windowSubtitle: 'Menu • Main course',
    windowTitle: 'Menu and stock',
    navIndex: 3,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
      </svg>
    ),
  },
  {
    id: 'billing',
    label: 'Billing and GST',
    title: 'Billing and GST',
    desc: 'GST invoices, split bills, discounts and UPI, card or cash payments in a few taps.',
    windowSubtitle: 'Table T10 • Invoice',
    windowTitle: 'Bill #2087',
    navIndex: 4,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2-3-2z" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    ),
  },
  {
    id: 'staff',
    label: 'Staff and shifts',
    title: 'Staff and shifts',
    desc: 'Roles, attendance and shifts, so you know who is on duty and who has not started.',
    windowSubtitle: 'Staff • Today',
    windowTitle: 'Staff on duty',
    navIndex: 5,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    id: 'analytics',
    label: 'Sales analytics',
    title: 'Sales analytics',
    desc: 'Daily sales, peak hours and top dishes, with reports you can export for your accountant.',
    windowSubtitle: 'Reports • This week',
    windowTitle: 'Sales',
    navIndex: 6,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V10M12 20V4M6 20v-6" />
      </svg>
    ),
  },
];

const TABLES_DATA = [
  { id: 'T1', status: 'Free · 2 seats', tone: 'free' },
  { id: 'T2', status: 'Busy · 35 min', tone: 'busy' },
  { id: 'T3', status: 'Busy · 12 min', tone: 'busy' },
  { id: 'T4', status: 'Booked 8:30', tone: 'booked' },
  { id: 'T5', status: 'Free · 4 seats', tone: 'free' },
  { id: 'T6', status: 'Busy · 55 min', tone: 'busy' },
  { id: 'T7', status: 'Free · 6 seats', tone: 'free' },
  { id: 'T8', status: 'Booked 8:00', tone: 'booked' },
  { id: 'T9', status: 'Free · 2 seats', tone: 'free' },
  { id: 'T10', status: 'Bill pending', tone: 'bill' },
  { id: 'T11', status: 'Free · 4 seats', tone: 'free' },
  { id: 'T12', status: 'Busy · 20 min', tone: 'busy' },
];

const RESERVATIONS_DATA = [
  { name: 'Mehta family', meta: '4 guests · T3 + T4', badge: 'Confirmed · 8:00', tone: 'emerald' },
  { name: 'Priya Shah', meta: '2 guests · T1', badge: 'Slot held · 8:30', tone: 'sky' },
  { name: 'Anil Verma', meta: '6 guests · T7', badge: 'Confirmed · 8:30', tone: 'emerald' },
  { name: 'Walk-in waitlist', meta: '2 parties waiting', badge: '+12 min', tone: 'amber' },
];

const STAFF_DATA = [
  { name: 'Rohan Mehta', meta: 'Waiter · 11 AM – 8 PM', badge: 'Working', tone: 'emerald' },
  { name: 'Sneha Pillai', meta: 'Waiter · 12 PM – 9 PM', badge: 'Working', tone: 'emerald' },
  { name: 'Chef Arjun', meta: 'Kitchen · 10 AM – 7 PM', badge: 'On break', tone: 'amber' },
  { name: 'Farhan Siddiqui', meta: 'Cashier · 2 PM – 10 PM', badge: 'Not started', tone: 'rose' },
];

const BILL_LINES = [
  { label: '2× Paneer Tikka', amount: '₹520' },
  { label: '1× Dal Makhani', amount: '₹260' },
  { label: '3× Butter Naan', amount: '₹150' },
  { label: 'GST 5%', amount: '₹47', muted: true },
];

const SALES_BARS = [
  { day: 'Mon', height: 34, light: 'bg-sky-200', dark: 'bg-sky-900/60' },
  { day: 'Tue', height: 48, light: 'bg-sky-300/80', dark: 'bg-sky-800/70' },
  { day: 'Wed', height: 42, light: 'bg-sky-200', dark: 'bg-sky-900/60' },
  { day: 'Thu', height: 64, light: 'bg-sky-300/80', dark: 'bg-sky-800/70' },
  { day: 'Fri', height: 74, light: 'bg-sky-300', dark: 'bg-sky-700' },
  { day: 'Sat', height: 92, light: 'bg-sky-600', dark: 'bg-sky-500' },
  { day: 'Sun', height: 56, light: 'bg-amber-400', dark: 'bg-amber-400' },
];

function badgeClasses(tone, dark) {
  if (tone === 'emerald') return dark ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/60' : 'bg-emerald-50 text-emerald-700';
  if (tone === 'sky') return dark ? 'bg-sky-950/70 text-sky-300 border border-sky-800/60' : 'bg-sky-50 text-sky-700';
  if (tone === 'amber') return dark ? 'bg-amber-950/70 text-amber-300 border border-amber-800/60' : 'bg-amber-50 text-amber-700';
  return dark ? 'bg-rose-950/70 text-rose-300 border border-rose-800/60' : 'bg-rose-50 text-rose-700';
}

function tableToneClasses(tone, dark) {
  if (dark) {
    if (tone === 'free') return 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300';
    if (tone === 'busy') return 'bg-amber-950/40 border-amber-800/50 text-amber-300';
    if (tone === 'booked') return 'bg-sky-950/40 border-sky-800/50 text-sky-300';
    return 'bg-rose-950/40 border-rose-800/50 text-rose-300';
  }
  if (tone === 'free') return 'bg-emerald-50/70 border-emerald-200/80 text-emerald-700';
  if (tone === 'busy') return 'bg-amber-50/80 border-amber-200/80 text-amber-700';
  if (tone === 'booked') return 'bg-sky-50/80 border-sky-200/80 text-sky-700';
  return 'bg-rose-50/80 border-rose-200/80 text-rose-700';
}

export function FeaturesShowcase({ dark }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [payMethod, setPayMethod] = useState('Pay by UPI');
  const [menuToggles, setMenuToggles] = useState([true, true, false, false]);

  const active = FEATURES[activeIndex];

  const handleSelect = (idx) => {
    setActiveIndex(idx);
  };

  const toggleMenuStock = (idx) => {
    setMenuToggles((prev) => prev.map((val, i) => (i === idx ? !val : val)));
  };

  return (
    <section
      id="features"
      className="scroll-mt-24 space-y-8"
    >
      <style>{`
        @keyframes featureProgress {
          from { width: 0%; }
          to { width: 100%; }
        }
        @keyframes featureFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes featureBarGrow {
          from { transform: scaleY(0); opacity: 0.35; }
          to { transform: scaleY(1); opacity: 1; }
        }
      `}</style>

      <div className="space-y-3 max-w-2xl">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase ${dark ? 'bg-sky-950/70 text-sky-300 border border-sky-800/60' : 'bg-sky-100/80 text-sky-700'}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
          Features
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          Everything to run your restaurant
        </h2>
        <p className={`text-sm leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
          Seven features in one system, each with its own screen. Choose one to see it at work.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-2">
          {FEATURES.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`relative w-full text-left px-4 py-3.5 rounded-xl border transition-all duration-200 overflow-hidden flex items-center gap-3 ${
                  isActive
                    ? dark
                      ? 'bg-slate-900 border-sky-700/70 text-white shadow-md'
                      : 'bg-white border-sky-200 text-slate-900 shadow-sm'
                    : dark
                      ? 'bg-transparent border-transparent text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                      : 'bg-transparent border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900'
                }`}
              >
                <span className={`transition-colors ${isActive ? 'text-sky-600' : 'opacity-65'}`}>
                  {item.icon}
                </span>
                <span className={`text-sm ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span
                    key={`prog-${activeIndex}`}
                    onAnimationEnd={() => setActiveIndex((prev) => (prev + 1) % FEATURES.length)}
                    className="absolute left-0 bottom-0 h-[2.5px] bg-sky-600 rounded-full"
                    style={{
                      animation: `featureProgress ${CYCLE_MS}ms linear forwards`,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div key={`head-${active.id}`} style={{ animation: 'featureFadeUp 280ms ease-out both' }}>
            <div className="text-lg font-bold tracking-tight">{active.title}</div>
            <p className={`text-xs sm:text-sm mt-0.5 leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
              {active.desc}
            </p>
          </div>

          <div className={`rounded-2xl border overflow-hidden shadow-lg ${dark ? 'bg-slate-900 border-slate-800 shadow-black/40' : 'bg-white border-slate-200/90 shadow-slate-200/70'}`}>
            <div className={`h-8 px-3.5 flex items-center justify-between border-b ${dark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50/90 border-slate-100'}`}>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
              </div>
              <div className={`text-[10px] font-medium ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
                Apna Restaurant · Live Preview
              </div>
              <div className="w-10" />
            </div>

            <div className="flex min-h-[340px]">
              <div className={`w-10 shrink-0 py-3 flex flex-col items-center gap-3 ${dark ? 'bg-slate-950 border-r border-slate-800' : 'bg-slate-900'}`}>
                <div className="w-6 h-6 rounded-full bg-sky-600 text-white text-[11px] font-bold flex items-center justify-center">
                  A
                </div>
                <div className="flex flex-col items-center gap-2 pt-1">
                  {FEATURES.map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-label={f.label}
                      onClick={() => handleSelect(idx)}
                      className={`w-4 h-1.5 rounded-full transition-all ${
                        idx === activeIndex ? 'bg-sky-400 w-5' : 'bg-slate-700 hover:bg-slate-500'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div key={active.id} className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className={`text-[11px] font-medium ${dark ? 'text-slate-400' : 'text-slate-400'}`}>
                    {active.windowSubtitle}
                  </div>
                  <div className={`text-base font-bold mt-0.5 ${dark ? 'text-white' : 'text-slate-900'}`}>
                    {active.windowTitle}
                  </div>
                </div>

                {active.id === 'floors' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {TABLES_DATA.map((t, i) => (
                        <div
                          key={t.id}
                          className={`rounded-xl border px-3 py-2.5 text-center transition hover:scale-[1.02] ${tableToneClasses(t.tone, dark)}`}
                          style={{ animation: `featureFadeUp 320ms ease-out ${i * 35}ms both` }}
                        >
                          <div className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{t.id}</div>
                          <div className="text-[10px] font-medium mt-0.5">{t.status}</div>
                        </div>
                      ))}
                    </div>
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-[11px] font-medium ${dark ? 'bg-amber-950/50 text-amber-200 border border-amber-800/50' : 'bg-orange-50 text-orange-800 border border-orange-100'}`}
                      style={{ animation: 'featureFadeUp 320ms ease-out 420ms both' }}
                    >
                      T7 + T11 can be merged for a party of 8.
                    </div>
                  </div>
                )}

                {active.id === 'reservations' && (
                  <div className="space-y-2.5">
                    {RESERVATIONS_DATA.map((r, i) => (
                      <div
                        key={r.name}
                        className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/70'}`}
                        style={{ animation: `featureFadeUp 300ms ease-out ${i * 75}ms both` }}
                      >
                        <div>
                          <div className={`text-xs font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>{r.name}</div>
                          <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{r.meta}</div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 ${badgeClasses(r.tone, dark)}`}>
                          {r.badge}
                        </span>
                      </div>
                    ))}
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-[11px] font-medium ${dark ? 'bg-amber-950/50 text-amber-200 border border-amber-800/50' : 'bg-orange-50 text-orange-800 border border-orange-100'}`}
                      style={{ animation: 'featureFadeUp 300ms ease-out 320ms both' }}
                    >
                      Priya&apos;s hold ends in 6 minutes, then the slot reopens.
                    </div>
                  </div>
                )}

                {active.id === 'kds' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                    <div className="space-y-2">
                      <div className={`text-[11px] font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>New</div>
                      <div
                        className={`rounded-xl border p-3 space-y-1 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/80'}`}
                        style={{ animation: 'featureFadeUp 300ms ease-out 40ms both' }}
                      >
                        <div className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>T3 · #1042</div>
                        <div className={`text-[11px] ${dark ? 'text-slate-300' : 'text-slate-600'}`}>2× Paneer Tikka</div>
                        <div className={`text-[11px] ${dark ? 'text-slate-300' : 'text-slate-600'}`}>1× Butter Naan</div>
                      </div>
                      <div
                        className={`rounded-xl border p-3 space-y-1 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/80'}`}
                        style={{ animation: 'featureFadeUp 300ms ease-out 130ms both' }}
                      >
                        <div className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>QR · T12</div>
                        <div className={`text-[11px] ${dark ? 'text-slate-300' : 'text-slate-600'}`}>1× Veg Biryani</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className={`text-[11px] font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Cooking</div>
                      <div
                        className={`rounded-xl border p-3 space-y-1.5 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/80'}`}
                        style={{ animation: 'featureFadeUp 300ms ease-out 210ms both' }}
                      >
                        <div className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>T2 · #1041</div>
                        <div className={`text-[11px] ${dark ? 'text-slate-300' : 'text-slate-600'}`}>1× Masala Dosa</div>
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold ${badgeClasses('amber', dark)}`}>
                          12 min
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className={`text-[11px] font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Ready</div>
                      <div
                        className={`rounded-xl border p-3 space-y-1.5 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/80'}`}
                        style={{ animation: 'featureFadeUp 300ms ease-out 290ms both' }}
                      >
                        <div className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>T4 · #1038</div>
                        <div className={`text-[11px] ${dark ? 'text-slate-300' : 'text-slate-600'}`}>2× Cold Coffee</div>
                        <div className="text-[11px] font-semibold text-emerald-600">Serve now</div>
                      </div>
                    </div>
                  </div>
                )}

                {active.id === 'menu' && (
                  <div className="space-y-2.5">
                    {[
                      { name: 'Paneer Butter Masala', meta: '₹280 · Half / Full', alert: null },
                      { name: 'Veg Biryani', meta: '₹240 · Reg / Lrg', alert: null },
                      { name: 'Paneer (raw)', meta: '2 kg left', alert: { text: 'Low stock', tone: 'amber' } },
                      { name: 'Rasmalai', meta: '₹120', alert: { text: 'Out of stock', tone: 'rose' } },
                    ].map((dish, i) => {
                      const on = menuToggles[i];
                      return (
                        <div
                          key={dish.name}
                          className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/70'}`}
                          style={{ animation: `featureFadeUp 300ms ease-out ${i * 75}ms both` }}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-semibold truncate ${dark ? 'text-white' : 'text-slate-900'}`}>{dish.name}</div>
                            <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{dish.meta}</div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {dish.alert && (
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${badgeClasses(dish.alert.tone, dark)}`}>
                                {on ? 'In stock' : dish.alert.text}
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label={`Toggle ${dish.name}`}
                              onClick={() => toggleMenuStock(i)}
                              className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${on ? 'bg-sky-600 justify-end' : dark ? 'bg-slate-700 justify-start' : 'bg-slate-300 justify-start'}`}
                            >
                              <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {active.id === 'billing' && (
                  <div className="space-y-4">
                    <div className={`rounded-xl border divide-y ${dark ? 'bg-slate-800/50 border-slate-700/70 divide-slate-700/60' : 'bg-slate-50/40 border-slate-200/70 divide-slate-200/70'}`}>
                      {BILL_LINES.map((line, i) => (
                        <div
                          key={line.label}
                          className="px-4 py-2.5 flex items-center justify-between text-xs"
                          style={{ animation: `featureFadeUp 280ms ease-out ${i * 70}ms both` }}
                        >
                          <span className={line.muted ? (dark ? 'text-slate-400' : 'text-slate-500') : (dark ? 'text-slate-200' : 'text-slate-700')}>
                            {line.label}
                          </span>
                          <span className={`font-semibold ${line.muted ? (dark ? 'text-slate-400' : 'text-slate-500') : (dark ? 'text-white' : 'text-slate-900')}`}>
                            {line.amount}
                          </span>
                        </div>
                      ))}
                      <div
                        className="px-4 py-3 flex items-center justify-between text-sm font-bold"
                        style={{ animation: 'featureFadeUp 280ms ease-out 300ms both' }}
                      >
                        <span className={dark ? 'text-white' : 'text-slate-900'}>Total</span>
                        <span className={dark ? 'text-white' : 'text-slate-900'}>₹977</span>
                      </div>
                    </div>
                    <div
                      className="flex flex-wrap gap-2"
                      style={{ animation: 'featureFadeUp 280ms ease-out 360ms both' }}
                    >
                      {['Pay by UPI', 'Card', 'Cash', 'Split bill'].map((btn) => {
                        const selected = payMethod === btn;
                        return (
                          <button
                            key={btn}
                            type="button"
                            onClick={() => setPayMethod(btn)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                              selected
                                ? dark
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-slate-900 text-white'
                                : dark
                                  ? 'border border-slate-700 text-slate-300 hover:bg-slate-800'
                                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {btn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {active.id === 'staff' && (
                  <div className="space-y-2.5">
                    {STAFF_DATA.map((member, i) => (
                      <div
                        key={member.name}
                        className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/70'}`}
                        style={{ animation: `featureFadeUp 300ms ease-out ${i * 75}ms both` }}
                      >
                        <div>
                          <div className={`text-xs font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>{member.name}</div>
                          <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{member.meta}</div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 ${badgeClasses(member.tone, dark)}`}>
                          {member.badge}
                        </span>
                      </div>
                    ))}
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-[11px] font-medium ${dark ? 'bg-amber-950/50 text-amber-200 border border-amber-800/50' : 'bg-orange-50 text-orange-800 border border-orange-100'}`}
                      style={{ animation: 'featureFadeUp 300ms ease-out 320ms both' }}
                    >
                      Farhan has not checked in yet. Send a reminder.
                    </div>
                  </div>
                )}

                {active.id === 'analytics' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'TODAY', value: '₹48,250' },
                        { label: 'ORDERS', value: '136' },
                        { label: 'AVG BILL', value: '₹355' },
                      ].map((kpi, i) => (
                        <div
                          key={kpi.label}
                          className={`rounded-xl border p-3 ${dark ? 'bg-slate-800/60 border-slate-700/70' : 'bg-slate-50/70 border-slate-200/70'}`}
                          style={{ animation: `featureFadeUp 280ms ease-out ${i * 70}ms both` }}
                        >
                          <div className={`text-[10px] font-semibold tracking-wider ${dark ? 'text-slate-400' : 'text-slate-400'}`}>
                            {kpi.label}
                          </div>
                          <div className={`text-base sm:text-lg font-bold mt-1 ${dark ? 'text-white' : 'text-slate-900'}`}>
                            {kpi.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className={`rounded-xl border p-4 ${dark ? 'bg-slate-800/30 border-slate-800' : 'bg-slate-50/40 border-slate-100'}`}>
                      <div className="h-32 flex items-end gap-2.5 sm:gap-3.5 pt-2">
                        {SALES_BARS.map((bar, i) => (
                          <div key={bar.day} className="flex-1 h-full flex flex-col justify-end items-center gap-1.5">
                            <div
                              className={`w-full rounded-t-md origin-bottom ${dark ? bar.dark : bar.light}`}
                              style={{
                                height: `${bar.height}%`,
                                animation: `featureBarGrow 460ms cubic-bezier(0.22, 1, 0.36, 1) ${120 + i * 55}ms both`,
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
