import React, { useState, useEffect } from 'react';

const INITIAL_FIELDS = [
  { key: 'gstin', label: 'GSTIN', masked: '24AABCU••••1Z5', value: '24AABCU9603R1Z5', revealed: false },
  { key: 'bank', label: 'Bank account', masked: '•••• •••• 4321', value: '9182 4401 4321', revealed: false },
  { key: 'fssai', label: 'FSSAI License', masked: '1072 •••• ••12', value: '1072 4026 0012', revealed: true },
];

const INITIAL_LOGS = [
  { actor: 'Ananya (Manager)', action: 'viewed FSSAI License', time: '10:49 AM' },
  { actor: 'Ananya (Manager)', action: 'viewed Bank account', time: '10:48 AM' },
  { actor: 'Ananya (Manager)', action: 'viewed GSTIN', time: '10:46 AM' },
];

const PILLARS = [
  {
    title: 'Made in India',
    desc: 'Built for restaurants in India, with GST-ready invoices.',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
  {
    title: 'Encrypted data',
    desc: 'Billing, staff and guest records are encrypted and shown masked.',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0110 0v4" />
      </svg>
    ),
  },
  {
    title: 'Roles decide',
    desc: 'Each person sees only what their role allows.',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    title: 'Privacy-first',
    desc: 'Every time private details are shown, it is recorded.',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
];

export function AboutShowcase({ dark }) {
  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [paused, setPaused] = useState(false);
  const [activeKey, setActiveKey] = useState('fssai');

  useEffect(() => {
    if (paused) return;
    const order = ['gstin', 'bank', 'fssai'];
    const timer = setInterval(() => {
      setActiveKey((prevKey) => {
        const nextKey = order[(order.indexOf(prevKey) + 1) % order.length];
        const target = INITIAL_FIELDS.find((f) => f.key === nextKey);
        setFields((prev) => prev.map((f) => ({ ...f, revealed: f.key === nextKey })));
        if (target) {
          const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setLogs((old) => [
            { actor: 'Ananya (Manager)', action: `viewed ${target.label}`, time: now },
            ...old.slice(0, 2),
          ]);
        }
        return nextKey;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [paused]);

  const toggleField = (key) => {
    setActiveKey(key);
    setFields((prev) =>
      prev.map((f) => {
        if (f.key !== key) return f;
        const nextRevealed = !f.revealed;
        if (nextRevealed) {
          const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setLogs((old) => [
            { actor: 'Owner (You)', action: `viewed ${f.label}`, time: now },
            ...old.slice(0, 2),
          ]);
        }
        return { ...f, revealed: nextRevealed };
      })
    );
  };

  return (
    <section
      id="about"
      className="scroll-mt-24 pt-16 space-y-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <style>{`
        @keyframes aboutFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div className="space-y-3 max-w-2xl">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase ${dark ? 'bg-sky-950/70 text-sky-300 border border-sky-800/60' : 'bg-sky-100/80 text-sky-700'}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
          Apna Restaurant
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          About us
        </h2>
        <p className={`text-sm leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
          Apna Restaurant is an online restaurant management system for restaurants in India.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className={`text-xl sm:text-2xl font-bold leading-snug tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
            It keeps tables, bookings, kitchen and billing in one place, and each person sees only what their role allows.
          </p>

          <div className={`border-t pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 ${dark ? 'border-slate-800' : 'border-slate-200/80'}`}>
            {PILLARS.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${dark ? 'bg-sky-950/70 text-sky-400 border border-sky-800/60' : 'bg-sky-50 text-sky-600 border border-sky-100'}`}>
                  {item.icon}
                </div>
                <div className="space-y-1">
                  <div className={`text-sm font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{item.title}</div>
                  <p className={`text-xs leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className={`rounded-3xl border p-5 sm:p-6 shadow-xl space-y-4 ${dark ? 'bg-slate-900 border-slate-800 shadow-black/40' : 'bg-white border-slate-200/90 shadow-slate-200/70'}`}>
            <div className={`flex items-center justify-between gap-3 pb-3 border-b ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  RM
                </div>
                <div>
                  <div className={`text-sm font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Rohan Mehta</div>
                  <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Billing &amp; tax details</div>
                </div>
              </div>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${dark ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/60' : 'bg-emerald-50 text-emerald-700'}`}>
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
                Encrypted
              </span>
            </div>

            <div className={`divide-y ${dark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {fields.map((f) => (
                <div
                  key={f.key}
                  className={`py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 transition-colors duration-300 ${
                    f.revealed && activeKey === f.key
                      ? dark
                        ? 'bg-sky-950/30'
                        : 'bg-sky-50/70'
                      : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 grid grid-cols-12 items-center gap-2">
                    <span className={`col-span-4 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{f.label}</span>
                    <span className={`col-span-8 text-xs font-mono font-semibold truncate ${f.revealed ? 'text-sky-600' : dark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {f.revealed ? f.value : f.masked}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleField(f.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold transition shrink-0 ${
                      f.revealed
                        ? 'bg-sky-600 text-white hover:bg-sky-700'
                        : dark
                          ? 'border border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    {f.revealed ? 'Hide' : 'Show'}
                  </button>
                </div>
              ))}
            </div>

            <div className={`pt-3 border-t space-y-2 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className={`flex items-center gap-1.5 text-xs font-semibold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                <svg className="w-3.5 h-3.5 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                Access log
              </div>
              <div className="space-y-1.5">
                {logs.map((log, idx) => (
                  <div
                    key={`${log.actor}-${log.action}-${log.time}-${idx}`}
                    className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-[11px] ${dark ? 'bg-slate-800/60 text-slate-300' : 'bg-slate-50 text-slate-600'}`}
                    style={idx === 0 ? { animation: 'aboutFadeUp 200ms ease-out both' } : undefined}
                  >
                    <span>
                      <strong className={dark ? 'text-white' : 'text-slate-800'}>{log.actor}</strong> {log.action}
                    </span>
                    <span className={`shrink-0 ${dark ? 'text-slate-400' : 'text-slate-400'}`}>{log.time}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`text-[10px] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
              Sample data. Not a real restaurant.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
