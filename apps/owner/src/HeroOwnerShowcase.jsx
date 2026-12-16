import React, { useEffect, useState } from 'react';

const TABS = [
  { id: 'overview', label: 'Overview', badge: 'Live' },
  { id: 'tables', label: 'Tables', badge: '14/18' },
  { id: 'kds', label: 'Kitchen KDS', badge: '6 Active' },
  { id: 'billing', label: 'Billing', badge: '₹48.9k' },
];

const LIVE_ORDERS = [
  { id: 'ORD-408', table: 'T4 • Dine-in', items: '2x Paneer Tikka, 3x Butter Naan', status: 'Preparing', time: '4m ago', amount: '₹840' },
  { id: 'ORD-407', table: 'T9 • Dine-in', items: '1x Dal Makhani, 2x Jeera Rice', status: 'Ready', time: '1m ago', amount: '₹620' },
  { id: 'ORD-406', table: 'Delivery • Swiggy', items: '2x Veg Biryani, 1x Raita', status: 'Completed', time: 'Just now', amount: '₹760' },
];

export function RevealSection({ children, className = '', delay = 0 }) {
  const [visible, setVisible] = useState(false);
  const ref = React.useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function HeroOwnerShowcase({ dark }) {
  const [activeTab, setActiveTab] = useState(0);
  const [pulseIndex, setPulseIndex] = useState(0);
  const [prepSeconds, setPrepSeconds] = useState(684); // 11m 24s

  useEffect(() => {
    const tabTimer = setInterval(() => {
      setActiveTab((prev) => (prev + 1) % TABS.length);
    }, 3600);
    const pulseTimer = setInterval(() => {
      setPulseIndex((prev) => (prev + 1) % 3);
    }, 1800);
    const clockTimer = setInterval(() => {
      setPrepSeconds((prev) => (prev > 0 ? prev - 1 : 720));
    }, 1000);
    return () => {
      clearInterval(tabTimer);
      clearInterval(pulseTimer);
      clearInterval(clockTimer);
    };
  }, []);

  const mins = String(Math.floor(prepSeconds / 60)).padStart(2, '0');
  const secs = String(prepSeconds % 60).padStart(2, '0');

  const currentTab = TABS[activeTab];

  return (
    <section className="max-w-5xl mx-auto">
      <div
        className={`rounded-3xl border shadow-2xl overflow-hidden transition-colors duration-300 ${
          dark ? 'bg-slate-900 border-slate-800 shadow-black/40' : 'bg-white border-slate-200/80 shadow-slate-200/70'
        }`}
      >
        {/* Top Browser Chrome */}
        <div
          className={`px-5 py-3 border-b flex items-center justify-between ${
            dark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-400" />
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
          </div>
          <div
            className={`px-4 py-1 rounded-full text-[11px] font-medium flex items-center gap-2 ${
              dark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            apnarestaurant.app/owner
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-600">
            <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping" />
            Live Sync
          </div>
        </div>

        {/* App Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[340px]">
          {/* Mini Sidebar */}
          <div
            className={`md:col-span-3 p-4 border-b md:border-b-0 md:border-r flex md:flex-col gap-2 overflow-x-auto ${
              dark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50/60 border-slate-100'
            }`}
          >
            <div className="hidden md:flex items-center gap-2 px-2 pb-3 mb-1 border-b border-slate-200/60">
              <div className="w-7 h-7 rounded-lg bg-sky-600 text-white text-xs font-bold flex items-center justify-center">
                AR
              </div>
              <div>
                <div className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>ABC Bistro</div>
                <div className="text-[10px] text-slate-400">Owner Portal</div>
              </div>
            </div>
            {TABS.map((tab, idx) => {
              const isActive = idx === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all shrink-0 ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/20'
                      : dark
                        ? 'text-slate-400 hover:bg-slate-800'
                        : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                      isActive ? 'bg-white/20 text-white' : dark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Main Animated Content */}
          <div className="md:col-span-9 p-5 md:p-6 space-y-5">
            {/* KPI Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Today's Revenue", value: '₹48,920', sub: '+18% vs yesterday', color: 'text-emerald-600' },
                { label: 'Active Tables', value: '14 / 18', sub: '4 tables free', color: 'text-sky-600' },
                { label: 'Kitchen Queue', value: `${mins}:${secs}`, sub: 'Live prep timer', color: 'text-amber-600', isClock: true },
                { label: 'Guest Rating', value: '4.9 ★', sub: '128 reviews', color: 'text-indigo-600' },
              ].map((kpi, i) => (
                <div
                  key={kpi.label}
                  className={`p-3.5 rounded-2xl border transition-all duration-500 ${
                    pulseIndex === i % 3 ? 'scale-[1.02] border-sky-300/80 shadow-sm' : ''
                  } ${dark ? 'bg-slate-800/60 border-slate-800' : 'bg-slate-50/70 border-slate-200/70'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] text-slate-400 font-medium">{kpi.label}</div>
                    {kpi.isClock && (
                      <svg className="w-4 h-4 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" className="origin-center animate-[spin_6s_linear_infinite]" />
                      </svg>
                    )}
                  </div>
                  <div className={`text-lg font-bold mt-0.5 ${kpi.color}`}>{kpi.value}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* Dynamic Tab View */}
            <div
              className={`rounded-2xl border p-4 transition-all duration-300 ${
                dark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50/50 border-slate-200/70'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`text-xs font-bold ${dark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {currentTab.label} — Live Activity
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                  Auto-updating
                </span>
              </div>

              <div className="space-y-2.5">
                {LIVE_ORDERS.map((ord, idx) => {
                  const highlighted = idx === pulseIndex;
                  return (
                    <div
                      key={ord.id}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-500 ${
                        highlighted
                          ? dark
                            ? 'bg-slate-800 border-sky-500/50 translate-x-1'
                            : 'bg-white border-sky-200 shadow-sm translate-x-1'
                          : dark
                            ? 'bg-slate-900/70 border-slate-800'
                            : 'bg-white/80 border-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>{ord.id}</span>
                          <span className="text-[11px] text-slate-400">{ord.table}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">{ord.items}</div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`text-xs font-bold ${dark ? 'text-slate-200' : 'text-slate-800'}`}>{ord.amount}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            ord.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : ord.status === 'Ready'
                                ? 'bg-sky-100 text-sky-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
