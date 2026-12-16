import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export function DownloadShowcase({ dark }) {
  const [liveOrder, setLiveOrder] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveOrder((prev) => !prev);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const tables = [
    { id: 'T1', status: 'Busy', tone: 'bg-rose-50 border-rose-200 text-rose-700' },
    { id: 'T2', status: 'Free', tone: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    { id: 'T3', status: 'Reserved', tone: 'bg-amber-50 border-amber-200 text-amber-700' },
    { id: 'T4', status: 'Busy', tone: 'bg-rose-50 border-rose-200 text-rose-700' },
    liveOrder
      ? { id: 'T5', status: 'Busy', tone: 'bg-rose-50 border-rose-200 text-rose-700' }
      : { id: 'T5', status: 'Free', tone: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    { id: 'T6', status: 'Busy', tone: 'bg-rose-50 border-rose-200 text-rose-700' },
    { id: 'T7', status: 'Free', tone: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    { id: 'T8', status: 'Free', tone: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
  ];

  return (
    <section id="download" className="scroll-mt-28 pt-10 relative space-y-16">
      <div className="pointer-events-none absolute -top-10 -left-24 w-96 h-96 rounded-full bg-sky-200/45 blur-3xl -z-10" />
      <div className="pointer-events-none absolute top-20 -right-24 w-96 h-96 rounded-full bg-amber-100/55 blur-3xl -z-10" />

      <style>{`
        @keyframes dsSlideIn {
          from { opacity: 0; transform: translateY(-8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes dsFloat {
          0%, 100% { transform: translateY(-50%) translateX(0px); }
          50% { transform: translateY(calc(-50% - 6px)) translateX(2px); }
        }
        @keyframes dsPhoneFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes dsPop {
          0% { transform: scale(0.96); }
          50% { transform: scale(1.03); }
          100% { transform: scale(1); }
        }
      `}</style>

      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider ${dark ? 'bg-sky-950/70 text-sky-300 border border-sky-800/60' : 'bg-sky-100 text-sky-700'}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
          Nothing to install
        </span>
        <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.15]">
          Run your restaurant from the <span className="text-[#0277BD]">web</span> and your <span className="text-[#0277BD]">phone</span>
        </h2>
        <p className={`text-sm leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
          Open Apna Restaurant in any browser on your computer or phone. No download, no installation. One account, always in sync.
        </p>
        <div className={`flex flex-wrap justify-center gap-5 text-[11px] pt-1 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          <span>✓ No installation</span>
          <span>✓ Android &amp; iPhone</span>
          <span>✓ Live sync</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 relative">
          <div
            className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-lg absolute -left-5 top-1/2 z-10"
            style={{ animation: 'dsFloat 3s ease-in-out infinite' }}
          >
            <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
              ↗
            </span>
            <div>
              <div className="text-[10px] text-slate-400">Today&apos;s sales</div>
              <div className="text-xs font-bold text-slate-900">+12% vs yesterday</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="h-9 px-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="flex-1 max-w-xs mx-auto px-3 py-1 rounded-md bg-white border border-slate-200 text-[10px] text-slate-400 text-center truncate">
                app.apnarestaurant.in/owner
              </div>
              <span className="px-2.5 py-0.5 rounded-md bg-[#0277BD] text-white text-[10px] font-semibold">
                Install
              </span>
            </div>

            <div className="flex min-h-[380px]">
              <div className="w-32 bg-slate-900 text-slate-300 p-3 space-y-1.5 shrink-0 hidden sm:block">
                <div className="flex items-center gap-2 text-white font-bold text-xs pb-2">
                  <span className="w-5 h-5 rounded-md bg-sky-600 flex items-center justify-center text-[10px]">A</span>
                  Apna
                </div>
                {['Overview', 'Bookings', 'Table Board', 'Menu', 'Reports'].map((nav, i) => (
                  <div
                    key={nav}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium ${
                      i === 0 ? 'bg-sky-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    {nav}
                  </div>
                ))}
              </div>

              <div className="flex-1 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">Good evening, Rahul</div>
                  {liveOrder ? (
                    <div
                      key="toast-live"
                      className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-semibold"
                      style={{ animation: 'dsSlideIn 260ms ease-out both' }}
                    >
                      New order · Table 5
                    </div>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                      Main Branch · Open
                    </span>
                  )}
                </div>

                <div key={liveOrder ? 'kpi-live' : 'kpi-base'} className="grid grid-cols-3 gap-2.5" style={{ animation: 'dsPop 320ms ease-out both' }}>
                  <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50">
                    <div className="text-[10px] text-slate-400">Orders today</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveOrder ? '49' : '42'}</div>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50">
                    <div className="text-[10px] text-slate-400">Revenue</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveOrder ? '21,774' : '18,400'}</div>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50">
                    <div className="text-[10px] text-slate-400">Tables occupied</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{liveOrder ? '4 / 8' : '3 / 8'}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-slate-500">Live table board</div>
                  <div className="grid grid-cols-4 gap-2">
                    {tables.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-lg border py-2 px-1 text-center transition-all duration-300 ${t.tone} ${
                          liveOrder && t.id === 'T5' ? 'ring-2 ring-sky-400 scale-[1.03] shadow-sm' : ''
                        }`}
                      >
                        <div className="text-[11px] font-bold text-slate-900">{t.id}</div>
                        <div className="text-[10px] font-medium">{t.status}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex justify-center">
          <div
            className="w-64 rounded-[34px] border-[5px] border-slate-900 bg-white shadow-2xl overflow-hidden"
            style={{ animation: 'dsPhoneFloat 3.4s ease-in-out infinite' }}
          >
            <div className="pt-2 pb-1 flex justify-center">
              <div className="w-16 h-3.5 rounded-full bg-slate-900" />
            </div>
            <div className="p-4 space-y-3 min-h-[380px]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400">Main Branch</div>
                  <div className="text-sm font-bold text-slate-900">Live orders</div>
                </div>
                <span className={`w-6 h-6 rounded-full bg-sky-50 text-sky-600 text-[10px] font-bold flex items-center justify-center transition-transform duration-300 ${liveOrder ? 'scale-110 ring-2 ring-sky-200' : ''}`}>
                  {liveOrder ? '4' : '3'}
                </span>
              </div>

              <div className="flex gap-1.5 text-[10px] font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-slate-900 text-white">All</span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">New</span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">Cooking</span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">Ready</span>
              </div>

              <div className="space-y-2">
                {liveOrder && (
                  <div
                    className="p-2.5 rounded-xl border border-sky-300 bg-sky-50/70 space-y-0.5"
                    style={{ animation: 'dsSlideIn 260ms ease-out both' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-900">Table 5</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">NEW</span>
                    </div>
                    <div className="text-[10px] text-slate-500">2× Paneer Tikka, 1× Butter Naan</div>
                  </div>
                )}
                <div className="p-2.5 rounded-xl border border-slate-200 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-900">Table 8</span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 text-[9px] font-bold">COOKING</span>
                  </div>
                  <div className="text-[10px] text-slate-500">1× Veg Biryani, 2× Lassi</div>
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-900">Table 2</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">READY</span>
                  </div>
                  <div className="text-[10px] text-slate-500">3× Masala Dosa</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="install-steps" className="scroll-mt-24 space-y-8">
        <div className="text-center space-y-2">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase ${dark ? 'bg-sky-950/70 text-sky-300' : 'bg-sky-100 text-sky-700'}`}>
            • Get started
          </span>
          <h3 className="text-3xl font-bold">Works on every device</h3>
          <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Same website, same login. Open it on your computer or your phone. Nothing to download.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-7 shadow-sm flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div>
                <div className="text-base font-bold text-slate-900">On your computer</div>
                <div className="text-[11px] text-slate-400">Windows · Mac · Linux</div>
              </div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                NO DOWNLOAD NEEDED
              </span>
              <div className="space-y-3.5 text-xs pt-1">
                <div><span className="font-bold text-sky-600">1. Open the website</span><div className="text-[11px] text-slate-500">Go to <strong className="text-slate-700">apnarestaurant.in</strong> in any browser.</div></div>
                <div><span className="font-bold text-sky-600">2. Sign in</span><div className="text-[11px] text-slate-500">Use your owner, manager or staff email and password.</div></div>
                <div><span className="font-bold text-sky-600">3. Start managing</span><div className="text-[11px] text-slate-500">Tables, bookings, kitchen and billing in one dashboard.</div></div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Chrome', 'Edge', 'Safari', 'Firefox'].map((b) => (
                  <span key={b} className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">{b}</span>
                ))}
              </div>
            </div>
            <Link to="/login" className="w-full py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold text-center transition">
              Open website
            </Link>
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#073B5C] via-[#062C46] to-[#041E30] text-white p-7 shadow-xl grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-7 space-y-4">
              <div>
                <div className="text-base font-bold">On your phone</div>
                <div className="text-[11px] text-sky-200/75">Android &amp; iPhone browser</div>
              </div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/10 text-sky-200 text-[10px] font-bold">
                NO APP NEEDED
              </span>
              <div className="space-y-3.5 text-xs pt-1">
                <div><span className="font-bold text-sky-300">1. Open the website</span><div className="text-[11px] text-sky-100/75">Scan the QR code, or type apnarestaurant.in in Chrome or Safari.</div></div>
                <div><span className="font-bold text-sky-300">2. Sign in</span><div className="text-[11px] text-sky-100/75">Same login as on your computer. Your data is already there.</div></div>
                <div><span className="font-bold text-sky-300">3. Manage on the go</span><div className="text-[11px] text-sky-100/75">Check live orders, tables and bookings from anywhere.</div></div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Chrome', 'Safari', 'Firefox', 'Samsung Internet'].map((b) => (
                  <span key={b} className="px-2.5 py-1 rounded-full bg-white/10 text-sky-100 text-[10px] font-medium">{b}</span>
                ))}
              </div>
              <Link to="/login" className="block w-full py-2.5 rounded-full bg-white hover:bg-sky-50 text-slate-900 text-xs font-semibold text-center transition">
                Open on your phone
              </Link>
            </div>

            <div className="sm:col-span-5 flex flex-col items-center gap-3">
              <div className="bg-white rounded-2xl p-4 text-center shadow-lg w-full max-w-[180px] space-y-2">
                <svg className="w-28 h-28 mx-auto text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                  <rect x="6" y="6" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="14" y="14" width="12" height="12" rx="1" />
                  <rect x="66" y="6" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="74" y="14" width="12" height="12" rx="1" />
                  <rect x="6" y="66" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="14" y="74" width="12" height="12" rx="1" />
                  <rect x="44" y="10" width="8" height="8" /><rect x="44" y="24" width="8" height="8" />
                  <rect x="10" y="44" width="8" height="8" /><rect x="24" y="44" width="8" height="8" />
                  <rect x="42" y="42" width="16" height="16" rx="2" />
                  <rect x="66" y="44" width="8" height="8" /><rect x="82" y="44" width="8" height="8" />
                  <rect x="44" y="66" width="8" height="8" /><rect x="66" y="66" width="10" height="10" />
                  <rect x="82" y="66" width="10" height="10" /><rect x="66" y="82" width="10" height="10" />
                  <rect x="82" y="82" width="10" height="10" />
                </svg>
                <div className="text-[11px] font-bold text-slate-900 leading-tight">Scan to open on phone</div>
                <div className="text-[9px] text-slate-400">Point your phone camera here</div>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 text-[9px] text-sky-100/80">
                <span className="px-2 py-0.5 rounded-full bg-white/10">Android</span>
                <span className="px-2 py-0.5 rounded-full bg-white/10">iPhone</span>
                <span className="px-2 py-0.5 rounded-full bg-white/10">No app</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

