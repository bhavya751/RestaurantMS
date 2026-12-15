import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = typeof data?.error === 'string' ? data.error : data?.error?.message || 'Invalid credentials or MFA code';
        return setError(msg);
      }
      window.location.href = '/admin';
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('superadmin@xyz.com');
    setPassword('Demo@1234');
    setMfaCode('123456');
  };

  return (
    <div className="min-h-screen bg-stone-200 grid grid-cols-1 lg:grid-cols-2 p-4 sm:p-6 lg:p-10 gap-6">
      <div className="hidden lg:block relative h-[calc(100vh-5rem)] w-full overflow-hidden rounded-3xl shadow-xl bg-stone-300">
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/restaurant-3d.jpg"
          className="w-full h-full object-cover rounded-3xl transition-transform duration-500 hover:scale-105"
        >
          <source src="/restaurant-3d.mp4" type="video/mp4" />
        </video>
      </div>

      <div className="flex items-center justify-center p-6 rounded-3xl bg-gradient-to-br from-stone-200 via-amber-50 to-stone-200">
        <div className="w-full max-w-md bg-stone-100/95 backdrop-blur border border-stone-300 rounded-2xl shadow-xl p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-orange-500/15 text-orange-700 rounded-full mb-2">
              XYZ Restaurant Management
            </span>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Super Admin Login Portal</h1>
            <p className="text-sm text-stone-600 mt-0.5">Restaurant Management Platform • MFA Required</p>
          </div>
          <button
            type="button"
            onClick={fillDemo}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 border border-stone-300 transition"
          >
            Fill Demo
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-100 border border-rose-300 text-rose-800 text-sm rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">Admin Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="superadmin@xyz.com"
              className="w-full px-3.5 py-2.5 bg-amber-50/70 border border-stone-300 focus:border-orange-500 focus:outline-none rounded-xl text-stone-900 text-sm placeholder-stone-400"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">Password</label>
            <div className="relative">
              <input
                required
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-amber-50/70 border border-stone-300 focus:border-orange-500 focus:outline-none rounded-xl text-stone-900 text-sm placeholder-stone-400 pr-16"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-500 hover:text-stone-800"
              >
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">MFA Code</label>
            <input
              required
              type="text"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="6-digit code (dev: 123456)"
              className="w-full px-3.5 py-2.5 bg-amber-50/70 border border-stone-300 focus:border-orange-500 focus:outline-none rounded-xl text-stone-900 text-sm placeholder-stone-400 tracking-widest"
            />
          </div>

          <button
            disabled={loading}
            className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white rounded-xl font-semibold text-sm shadow-lg shadow-orange-600/20 transition"
          >
            {loading ? 'Signing in...' : 'Sign In to Portal'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);
  const sections = [
    {
      title: 'GROWTH',
      items: [
        { to: '/admin', label: 'Overview', end: true, icon: 'M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z' },
        { to: '/admin/applications', label: 'Restaurants', icon: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2M7 2v20M21 15V2v0a5 5 0 00-5 5v6c0 1.1.9 2 2 2h3zm0 0v7' },
        { to: '/admin/trials', label: 'Trials', icon: 'M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z' },
        { to: '/admin/payments', label: 'Payments', icon: 'M3 10h18M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z' },
        { to: '/admin/plans', label: 'Plans', icon: 'M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z' },
      ],
    },
    {
      title: 'OPERATIONS',
      items: [
        { to: '/admin/support', label: 'Support', icon: 'M12 22a10 10 0 100-20 10 10 0 000 20zm0-6a4 4 0 100-8 4 4 0 000 8z' },
        { to: '/admin/audit', label: 'Audit log', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
        { to: '/admin/integrations', label: 'Integrations', icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' },
        { to: '/admin/apps', label: 'Apps', icon: 'M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z' },
      ],
    },
    {
      title: 'TEAM',
      items: [
        { to: '/admin/users', label: 'Platform team', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
        { to: '/admin/contact', label: 'Contact us', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
        { to: '/admin/feedback', label: 'Feedback', icon: 'M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z' },
      ],
    },
  ];

  const logout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    navigate('/login');
  };

  return (
    <div className="h-screen overflow-hidden flex bg-sky-50 text-slate-900">
      {mobileOpen && <div className="fixed inset-0 z-30 bg-slate-900/40 md:hidden" onClick={() => setMobileOpen(false)} />}
      <div className={`${mobileOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden md:flex'} relative shrink-0 p-3`}>
        <aside className={`${collapsed ? 'w-20 px-2.5 py-4' : 'w-64 p-4'} transition-all duration-200 h-[calc(100vh-1.5rem)] sticky top-3 bg-sky-100 text-slate-800 border border-sky-200 rounded-3xl shadow-xl shadow-sky-900/5 flex flex-col justify-between overflow-y-auto`}>
          <div className="space-y-6">
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5 px-2'} pt-1`}>
              <div className="w-8 h-8 shrink-0 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-sm shadow-sm">R</div>
              {!collapsed && (
                <>
                  <span className="text-lg font-bold text-slate-900 tracking-tight">RMS</span>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-600/10 text-blue-700 border border-blue-200 rounded-full">ADMIN</span>
                </>
              )}
            </div>

            <nav className="space-y-5">
              {sections.map((sec) => (
                <div key={sec.title}>
                  {!collapsed && (
                    <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{sec.title}</div>
                  )}
                  <div className="space-y-1">
                    {sec.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        title={item.label}
                        className={({ isActive }) =>
                          `flex items-center ${collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'} rounded-xl text-sm font-medium transition ${
                            isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-700 hover:bg-sky-100/80 hover:text-slate-900'
                          }`
                        }
                      >
                        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d={item.icon} />
                        </svg>
                        {!collapsed && <span>{item.label}</span>}
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          <div className={`pt-4 border-t border-sky-200/80 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-2'}`}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 shrink-0 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">SA</div>
              {!collapsed && (
                <div>
                  <div className="text-xs font-semibold text-slate-900">Super Admin</div>
                  <div className="text-[11px] text-slate-500">Platform</div>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                onClick={() => setLogoutModal(true)}
                title="Sign Out"
                className="p-2 rounded-lg bg-white hover:bg-sky-200/60 text-slate-600 border border-sky-200 transition"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
              </button>
            )}
          </div>
        </aside>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Open sidebar' : 'Collapse sidebar'}
          style={{ top: '59px', right: '-2px' }}
          className="absolute z-20 w-7 h-7 rounded-full bg-white hover:bg-sky-100 text-slate-700 border border-sky-200 shadow-md flex items-center justify-center transition"
        >
          {collapsed ? (
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7M7 7h10v10" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 7L7 17M17 17H7V7" />
            </svg>
          )}
        </button>
      </div>
      <div className="flex-1 h-screen flex flex-col overflow-hidden">
        <header className="h-14 shrink-0 bg-sky-50/95 border-b border-sky-200/80 px-4 sm:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-1.5 rounded-lg border border-sky-200 bg-white text-slate-700">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <div className="text-sm text-slate-500">
              Platform / <span className="font-semibold text-slate-800 capitalize">{location.pathname.replace('/admin/', '').replace('/admin', '') || 'Overview'}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-sky-200 rounded-xl text-xs text-slate-400 w-64">
              <svg className="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
              <span className="flex-1 truncate">Search restaurants, owners...</span>
              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-medium">Ctrl K</span>
            </div>
            <button type="button" title="Notifications" className="p-2 rounded-xl hover:bg-sky-100 text-slate-600">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" /></svg>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center ring-2 ring-sky-200 hover:ring-blue-400 transition"
              >
                SA
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-30">
                  <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">SA</div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Super Admin</div>
                      <span className="inline-block px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-semibold rounded-full">Super Admin</span>
                    </div>
                  </div>
                  <div className="py-1">
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/admin/settings'); }} className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5">
                      Profile
                    </button>
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/admin/audit'); }} className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5">
                      Security
                    </button>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button type="button" onClick={() => { setProfileOpen(false); setLogoutModal(true); }} className="w-full px-4 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
                      </svg>
                      Sign out
                    </button>
                  </div>
                </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full"><Outlet /></main>
      </div>
      {logoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setLogoutModal(false)}>
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Are you sure want to logout</h3>
              <button
                type="button"
                onClick={() => setLogoutModal(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center text-sm"
              >
                ×
              </button>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Are you sure want to logout? You will need to sign in again to access the platform.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={() => setLogoutModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button type="button" onClick={logout} className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold">
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminDashboard() {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState(null);
  const [apps, setApps] = useState([]);
  const [weeks, setWeeks] = useState(8);

  useEffect(() => {
    fetch('/api/v1/admin/kpis', { credentials: 'include' }).then((r) => r.json()).then((d) => setKpis(d.kpis)).catch(() => {});
    fetch('/api/v1/admin/applications?status=Pending%20Review', { credentials: 'include' }).then((r) => r.json()).then((d) => setApps(d.applications || [])).catch(() => {});
  }, []);

  const nowStr = new Date().toLocaleString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).toUpperCase();

  const total = kpis?.total ?? 0;
  const published = kpis?.published ?? 0;
  const pending = kpis?.pending ?? 0;
  const suspended = kpis?.suspended ?? 0;
  const branches = kpis?.branches ?? 0;
  const publishedPct = total ? Math.round((published / total) * 100) : 0;
  const pendingPct = total ? Math.round((pending / total) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-semibold tracking-wider text-blue-600">{nowStr} IST</div>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">Good afternoon, Super Admin</h1>
        <p className="text-sm text-slate-500">Here's how your restaurants are doing today.</p>
      </div>

      <div className="p-3.5 bg-white border border-slate-200 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 text-sm">
          <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">⚡</span>
          <span>
            <strong className="text-blue-700">{pending} things need you today:</strong>{' '}
            <span className="text-slate-600">{pending} restaurants are pending review.</span>
          </span>
        </div>
        <button type="button" onClick={() => navigate('/admin/applications')} className="text-xs font-semibold text-blue-600 hover:underline">
          Review now →
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total restaurants</div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{total}</div>
          <div className="text-[11px] text-slate-400 mt-1">{published} published · {pending} pending</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total bookings</div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{kpis?.bookings ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-1">Across all branches</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Active branches</div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{branches}</div>
          <div className="text-[11px] text-slate-400 mt-1">Live locations</div>
        </div>
        <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-200 shadow-sm">
          <div className="text-xs text-amber-800 font-medium">Pending review</div>
          <div className="text-2xl font-bold text-amber-700 mt-2">{pending}</div>
          <div className="text-[11px] text-amber-700/80 mt-1">Needs admin approval</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Trials ending in 7 days</div>
          <div className="text-2xl font-bold text-blue-600 mt-2">0</div>
          <div className="text-[11px] text-slate-400 mt-1">0 not paid yet</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 grid grid-cols-3 divide-x divide-slate-100">
          <div className="pr-4">
            <div className="text-xs text-slate-500">Revenue this month</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">₹0</div>
            <div className="text-[11px] text-slate-400 mt-1">incl. GST · 0 payments</div>
          </div>
          <div className="px-4">
            <div className="text-xs text-slate-500">Paying restaurants</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{published}</div>
            <button type="button" onClick={() => navigate('/admin/payments')} className="text-[11px] text-blue-600 font-medium mt-1 hover:underline">
              See payments ↗
            </button>
          </div>
          <div className="pl-4">
            <div className="text-xs text-slate-500">Failed or overdue</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">0</div>
            <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-semibold rounded-full">All clear</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div className="flex justify-between items-center text-xs">
            <span className="font-medium text-slate-600">Restaurant mix</span>
            <span className="text-slate-400">{total} total</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex my-3">
            <div style={{ width: `${publishedPct}%` }} className="bg-emerald-500 h-full" />
            <div style={{ width: `${pendingPct}%` }} className="bg-blue-600 h-full" />
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Published <strong>{published}</strong></span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-600" /> Pending <strong>{pending}</strong></span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300" /> Suspended <strong>{suspended}</strong></span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Pending review</span>
              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-xs font-bold rounded-full">{apps.length}</span>
            </div>
            <button type="button" onClick={() => navigate('/admin/applications')} className="text-xs text-blue-600 font-medium hover:underline">See all</button>
          </div>
          {apps.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">All restaurants are reviewed.</div>
          ) : (
            <div className="divide-y">
              {apps.slice(0, 4).map((a) => (
                <div key={a._id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold flex items-center justify-center">
                      {a.name?.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{a.name}</div>
                      <div className="text-slate-400">/{a.slug}</div>
                    </div>
                  </div>
                  <button type="button" onClick={() => navigate('/admin/applications')} className="px-3 py-1 border border-slate-200 rounded-lg font-medium text-slate-700 hover:bg-slate-50">
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div className="text-sm font-bold text-slate-900">Trials ending soon</div>
          <div className="py-8 text-center text-xs text-slate-400">No trial ends in the next 7 days.</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900">Signups per week</div>
            <div className="text-xs text-slate-400">{total} signups in the last {weeks} weeks · weeks start Monday</div>
          </div>
          <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs">
            {[4, 8, 12].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeeks(w)}
                className={`px-3 py-1 rounded-lg font-medium transition ${weeks === w ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
              >
                {w} weeks
              </button>
            ))}
          </div>
        </div>
        <div className="h-36 flex items-end gap-2 pt-4 border-t border-slate-100">
          {Array.from({ length: weeks }, (_, i) => {
            const val = i === weeks - 1 ? total : 0;
            const maxVal = Math.max(1, total);
            const pct = val > 0 ? Math.max(12, Math.round((val / maxVal) * 100)) : 4;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full max-w-[36px] rounded-t-lg transition-all ${val > 0 ? 'bg-blue-600' : 'bg-slate-100'}`}
                  title={`Week ${i + 1}: ${val}`}
                />
                <span className="text-[10px] text-slate-400">W{i + 1}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AdminApplications() {
  const [apps, setApps] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [statusOpen, setStatusOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const load = (status = statusFilter) =>
    fetch(`/api/v1/admin/applications?status=${encodeURIComponent(status)}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setApps(d.applications || []));

  useEffect(() => { load(statusFilter); }, [statusFilter]);

  const review = async (id, status) => {
    await fetch(`/api/v1/admin/applications/${id}/review`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reason: status === 'Rejected' ? 'Rejected by admin' : undefined }),
    });
    load(statusFilter);
  };

  const filtered = apps.filter((a) =>
    !search.trim() ||
    a.name?.toLowerCase().includes(search.toLowerCase()) ||
    a.slug?.toLowerCase().includes(search.toLowerCase())
  );

  const exportCsv = () => {
    const rows = [['Name', 'Slug', 'Status', 'Created'].join(','), ...filtered.map((a) => [a.name, a.slug, a.status, a.createdAt].join(','))];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'restaurants.csv';
    link.click();
  };

  const exportWord = () => {
    const html = `<html><body><h2>Restaurants</h2><table border="1" cellpadding="6"><tr><th>Name</th><th>Slug</th><th>Status</th><th>Created</th></tr>${filtered.map((a) => `<tr><td>${a.name}</td><td>${a.slug}</td><td>${a.status}</td><td>${a.createdAt || ''}</td></tr>`).join('')}</table></body></html>`;
    const blob = new Blob([html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'restaurants.doc';
    link.click();
  };

  const exportPdf = () => {
    window.print();
  };

  const badgeClass = (st) => {
    if (st === 'Published') return 'bg-emerald-100 text-emerald-700';
    if (st === 'Pending Review') return 'bg-amber-100 text-amber-800';
    if (st === 'Suspended' || st === 'Rejected') return 'bg-rose-100 text-rose-700';
    return 'bg-slate-100 text-slate-700';
  };

  if (selected) {
    return (
      <div className="space-y-6 pb-8">
        <button type="button" onClick={() => setSelected(null)} className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900">
          ← Back to Restaurants
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-700 font-bold text-lg flex items-center justify-center">
              {selected.name?.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900">{selected.name}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass(selected.status)}`}>{selected.status}</span>
              </div>
              <div className="text-sm text-slate-400 mt-0.5">/{selected.slug}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { review(selected._id, 'Approved'); setSelected({ ...selected, status: 'Published' }); }} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold">Approve</button>
            <button onClick={() => { review(selected._id, 'Needs Information'); setSelected({ ...selected, status: 'Needs Information' }); }} className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-semibold">Needs Info</button>
            <button onClick={() => { review(selected._id, 'Suspended'); setSelected({ ...selected, status: 'Suspended' }); }} className="px-3.5 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-xl text-xs font-semibold">Suspend</button>
            <button onClick={() => { review(selected._id, 'Rejected'); setSelected({ ...selected, status: 'Rejected' }); }} className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold">Reject</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="text-xs text-slate-400">Cuisines</div>
            <div className="text-sm font-semibold text-slate-900 mt-1">{selected.cuisines?.join(', ') || '—'}</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="text-xs text-slate-400">Contact</div>
            <div className="text-sm font-semibold text-slate-900 mt-1">{selected.phone || selected.email || '—'}</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="text-xs text-slate-400">Created</div>
            <div className="text-sm font-semibold text-slate-900 mt-1">{selected.createdAt ? new Date(selected.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-2">
          <h2 className="text-sm font-bold text-slate-900">About Restaurant</h2>
          <p className="text-sm text-slate-600">{selected.description || 'No description provided.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Restaurants</h1>
        <p className="text-sm text-slate-500">{filtered.length} restaurants · sorted by latest.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search restaurant or slug..."
            className="w-64 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm"
          />
          <div className="relative">
            <button
              type="button"
              onClick={() => setStatusOpen(!statusOpen)}
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 flex items-center gap-2 hover:border-blue-400 transition"
            >
              <span>{statusFilter === 'All' ? 'All statuses' : statusFilter}</span>
              <svg className="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            {statusOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setStatusOpen(false)} />
                <div className="absolute left-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-20">
                  {['All', 'Pending Review', 'Published', 'Needs Information', 'Suspended', 'Rejected'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => { setStatusFilter(s); setStatusOpen(false); }}
                      className={`w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-sky-50 ${statusFilter === s ? 'text-blue-600 bg-sky-50/70' : 'text-slate-700'}`}
                    >
                      {s === 'All' ? 'All statuses' : s}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setExportOpen(!exportOpen)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition"
          >
            <svg className="w-4 h-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" /></svg>
            <span>Export</span>
            <svg className="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {exportOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
              <div className="absolute right-0 mt-1.5 w-40 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-20">
                <button type="button" onClick={() => { exportCsv(); setExportOpen(false); }} className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-sky-50">CSV (.csv)</button>
                <button type="button" onClick={() => { exportWord(); setExportOpen(false); }} className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-sky-50">Word (.doc)</button>
                <button type="button" onClick={() => { exportPdf(); setExportOpen(false); }} className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-sky-50">PDF (.pdf)</button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="text-left px-5 py-3">Restaurant</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">Created</th>
              <th className="text-right px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr><td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-400">No restaurants found.</td></tr>
            ) : (
              filtered.map((a) => (
                <tr key={a._id} onClick={() => setSelected(a)} className="hover:bg-sky-50/60 cursor-pointer">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {a.name?.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{a.name}</div>
                        <div className="text-xs text-slate-400">/{a.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badgeClass(a.status)}`}>{a.status}</span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => setSelected(a)} title="View details" className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-sky-50 transition inline-flex items-center justify-center">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4" />
                        <path d="M12 8h.01" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const parsed = value ? new Date(value + 'T00:00:00') : new Date();
  const [view, setView] = useState(new Date(parsed.getFullYear(), parsed.getMonth(), 1));

  const year = view.getFullYear();
  const month = view.getMonth();
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 4 }, (_, i) => currentYear - 2 + i);
  const firstDayMon = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);
  const display = value ? new Date(value + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No end date';

  const pick = (day) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onChange(`${year}-${mm}-${dd}`);
    setOpen(false);
  };

  const totalCells = Math.ceil((firstDayMon + daysInMonth) / 7) * 7;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between text-left hover:border-blue-400 focus:border-blue-500"
      >
        <span className={value ? 'text-slate-800' : 'text-slate-400'}>{display}</span>
        <svg className="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
      </button>
      {open && (
        <div className="absolute right-0 bottom-full mb-2 z-30 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4">
          <div className="flex items-center justify-between gap-1.5 mb-3">
            <button type="button" onClick={() => setView(new Date(year, month - 1, 1))} className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 text-sm flex items-center justify-center">‹</button>
            <select value={month} onChange={(e) => setView(new Date(year, Number(e.target.value), 1))} className="px-2 py-1 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 bg-white">
              {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
            <select value={year} onChange={(e) => setView(new Date(Number(e.target.value), month, 1))} className="px-2 py-1 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 bg-white">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <button type="button" onClick={() => setView(new Date(year, month + 1, 1))} className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 text-sm flex items-center justify-center">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500 mb-1.5">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: totalCells }).map((_, i) => {
              if (i < firstDayMon) {
                return <div key={`p-${i}`} className="h-8 flex items-center justify-center text-slate-300">{prevMonthDays - firstDayMon + 1 + i}</div>;
              }
              const day = i - firstDayMon + 1;
              if (day > daysInMonth) {
                return <div key={`n-${i}`} className="h-8 flex items-center justify-center text-slate-300">{day - daysInMonth}</div>;
              }
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const selected = value === iso;
              const isToday = todayIso === iso;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => pick(day)}
                  className={`h-8 rounded-xl font-medium transition ${
                    selected
                      ? 'bg-blue-600 text-white'
                      : isToday
                        ? 'border-2 border-blue-600 text-slate-900 font-semibold'
                        : 'text-slate-700 hover:bg-sky-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-slate-100 text-xs">
            <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="text-slate-500 hover:text-slate-800 font-medium">Clear</button>
            <button type="button" onClick={() => { onChange(todayIso); setOpen(false); }} className="text-blue-600 font-semibold hover:underline">Today</button>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminPlans() {
  const [plans, setPlans] = useState(() => {
    try {
      const saved = localStorage.getItem('dineos_admin_plans');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'plan-1', name: '', description: '', monthlyPrice: '', yearlyPrice: '', userLimit: '', unlimited: false, discount: '', discountType: '%', discountEnds: '', mostPopular: false, visible: true, count: 0 },
      { id: 'plan-2', name: '', description: '', monthlyPrice: '', yearlyPrice: '', userLimit: '', unlimited: false, discount: '', discountType: '%', discountEnds: '', mostPopular: false, visible: true, count: 0 },
      { id: 'plan-3', name: '', description: '', monthlyPrice: '', yearlyPrice: '', userLimit: '', unlimited: false, discount: '', discountType: '%', discountEnds: '', mostPopular: false, visible: true, count: 0 },
    ];
  });
  const [features, setFeatures] = useState(() => {
    try {
      const saved = localStorage.getItem('dineos_admin_features');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { name: '2D Floor Designer', standard: true, multi: true, booster: true },
      { name: 'Table Reservations & Holds', standard: true, multi: true, booster: true },
      { name: 'QR Menu & Ordering', standard: false, multi: true, booster: true },
      { name: 'Kitchen Display System (KDS)', standard: false, multi: true, booster: true },
      { name: 'Billing, Invoices & Refunds', standard: true, multi: true, booster: true },
      { name: 'Multi-Branch Management', standard: false, multi: true, booster: true },
      { name: 'Reports & Analytics', standard: true, multi: true, booster: true },
      { name: 'Custom Roles & Approvals', standard: false, multi: false, booster: true },
      { name: 'Priority Support', standard: false, multi: true, booster: true },
    ];
  });
  const [coupons, setCoupons] = useState(() => {
    try {
      const saved = localStorage.getItem('dineos_admin_coupons');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { code: 'LALA69', discount: '30%', plans: 'All plans', validTill: '30 Nov 2026', active: true },
      { code: 'SAVE10', discount: '10%', plans: 'standard', validTill: '30 Nov 2026', active: true },
    ];
  });
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState(false);
  const [billingCycle, setBillingCycle] = useState('monthly');

  const updatePlan = (idx, patch) => {
    setPlans((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const toggleFeature = (fIdx, planKey) => {
    setFeatures((prev) => prev.map((f, i) => (i === fIdx ? { ...f, [planKey]: !f[planKey] } : f)));
  };

  const addFeature = () => {
    const name = window.prompt('Feature name:');
    if (!name?.trim()) return;
    setFeatures((prev) => [...prev, { name: name.trim(), standard: false, multi: true, booster: true }]);
  };

  const createCoupon = () => {
    const code = window.prompt('Coupon code (e.g. WELCOME20):');
    if (!code?.trim()) return;
    const discount = window.prompt('Discount (e.g. 20%):', '20%') || '20%';
    setCoupons((prev) => [...prev, { code: code.trim().toUpperCase(), discount, plans: 'All plans', validTill: '31 Dec 2026', active: true }]);
  };

  const saveAll = () => {
    localStorage.setItem('dineos_admin_plans', JSON.stringify(plans));
    localStorage.setItem('dineos_admin_features', JSON.stringify(features));
    localStorage.setItem('dineos_admin_coupons', JSON.stringify(coupons));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (preview) {
    const visiblePlans = plans.filter((p) => p.visible);
    return (
      <div className="space-y-8 pb-12">
        <div className="p-3 bg-amber-100 border border-amber-300 rounded-xl flex flex-wrap justify-between items-center gap-3">
          <div className="text-xs text-amber-950">
            <strong>Preview · not live yet.</strong> This is how restaurants will see the pricing page after you save.
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPreview(false)} className="px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-medium text-slate-800 hover:bg-amber-50">
              Back to editing
            </button>
            <button type="button" onClick={() => { setSaved(true); setPreview(false); setTimeout(() => setSaved(false), 2500); }} className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium">
              Save changes
            </button>
          </div>
        </div>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold text-slate-900">Choose the plan that fits your restaurant</h1>
          <p className="text-sm text-slate-500">One price for your whole restaurant. Prices exclude 18% GST. Start with a 14-day free trial.</p>
          <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button type="button" onClick={() => setBillingCycle('monthly')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${billingCycle === 'monthly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
              Monthly
            </button>
            <button type="button" onClick={() => setBillingCycle('yearly')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${billingCycle === 'yearly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
              Yearly <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px]">2 months free</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visiblePlans.map((p, idx) => {
            const rawPrice = billingCycle === 'yearly' ? (Number(p.yearlyPrice) || 0) : (Number(p.monthlyPrice) || 0);
            const disc = Number(p.discount) || 0;
            const finalPrice = p.discountType === '₹' ? Math.max(0, Math.round(rawPrice - disc)) : Math.max(0, Math.round(rawPrice * (1 - disc / 100)));
            const planKey = ['standard', 'multi', 'booster'][idx] || 'standard';
            return (
              <div key={p.id} className={`relative p-6 bg-white rounded-2xl border-2 flex flex-col justify-between space-y-5 ${p.mostPopular ? 'border-blue-600 shadow-lg' : 'border-slate-200'}`}>
                {p.mostPopular && (
                  <span className="absolute -top-3 left-6 px-3 py-0.5 bg-blue-600 text-white text-[10px] font-bold uppercase rounded-full">MOST POPULAR</span>
                )}
                <div className="space-y-3">
                  <div>
                    <div className="text-lg font-bold text-slate-900 capitalize">{p.name || `Plan ${idx + 1}`}</div>
                    <div className="text-xs text-slate-500">{p.description || 'Restaurant management plan'}</div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-slate-900">₹{finalPrice.toLocaleString()}</span>
                    {disc > 0 && <span className="text-sm text-slate-400 line-through">₹{rawPrice.toLocaleString()}</span>}
                    {disc > 0 && <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded">{disc}{p.discountType || '%'} OFF</span>}
                  </div>
                  <div className="text-xs text-slate-500">
                    per {billingCycle === 'yearly' ? 'year' : 'month'} • {p.unlimited ? 'Unlimited staff' : `Up to ${p.userLimit || 0} staff`}
                  </div>
                  <button type="button" className={`w-full py-2 rounded-xl text-xs font-semibold border transition ${p.mostPopular ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                    Get started
                  </button>
                  <ul className="space-y-2 pt-2 text-xs text-slate-700">
                    {idx > 0 && (
                      <li className="flex items-center gap-2 font-medium text-slate-900">
                        <span className="text-emerald-600 font-bold">✓</span> Everything in {visiblePlans[idx - 1]?.name || `Plan ${idx}`}
                      </li>
                    )}
                    {features
                      .filter((f) => f[planKey] && (idx === 0 || !f[['standard', 'multi', 'booster'][idx - 1]]))
                      .map((f) => (
                        <li key={f.name} className="flex items-center gap-2">
                          <span className="text-emerald-600 font-bold">✓</span> {f.name}
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-xl font-bold text-center text-slate-900">Compare plan features</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-slate-500">
                <th className="text-left py-3 font-semibold">FEATURES</th>
                {visiblePlans.map((p, idx) => (
                  <th key={p.id} className={`text-center py-3 font-semibold ${p.mostPopular ? 'bg-blue-50/70 text-blue-700' : ''}`}>
                    <div className="capitalize">{p.name || `Plan ${idx + 1}`}</div>
                    {p.mostPopular && <span className="inline-block mt-1 px-2 py-0.5 bg-blue-600 text-white text-[9px] rounded-full">POPULAR</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {features.map((f) => (
                <tr key={f.name}>
                  <td className="py-3 text-slate-700 text-xs font-medium">{f.name}</td>
                  {visiblePlans.map((p, idx) => {
                    const planKey = ['standard', 'multi', 'booster'][idx] || 'standard';
                    return (
                      <td key={p.id} className={`py-3 text-center text-xs ${p.mostPopular ? 'bg-blue-50/40' : ''}`}>
                        {f[planKey] ? <span className="text-emerald-600 font-bold">✓</span> : <span className="text-slate-300">×</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Plans and pricing</h1>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setPreview(true)} className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
            Preview pricing page
          </button>
          <button
            type="button"
            onClick={saveAll}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-medium"
          >
            {saved ? 'Saved!' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700">
        New prices apply to <strong>new purchases and the next renewal</strong>. Every change is saved in the audit log.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((p, idx) => {
          const basePrice = Number(p.monthlyPrice) || 0;
          const discVal = Number(p.discount) || 0;
          const finalMonthly = p.discountType === '₹'
            ? Math.max(0, Math.round(basePrice - discVal))
            : Math.max(0, Math.round(basePrice * (1 - discVal / 100)));
          return (
            <div key={p.id} className={`group relative p-5 bg-white rounded-2xl border-2 space-y-3.5 ${p.mostPopular ? 'border-blue-600' : 'border-slate-200'}`}>
              <button
                type="button"
                title="Remove plan"
                onClick={() => setPlans((prev) => prev.filter((_, i) => i !== idx))}
                className="opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 absolute -top-3 -right-3 w-7 h-7 rounded-full bg-rose-500 hover:bg-rose-600 text-white ring-2 ring-white shadow-md flex items-center justify-center"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-900">{p.name}</span>
                <span className="text-xs text-slate-400">{p.count} restaurants</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Plan name *</label>
                <input value={p.name} onChange={(e) => updatePlan(idx, { name: e.target.value })} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm" />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Short description *</label>
                <input value={p.description} onChange={(e) => updatePlan(idx, { description: e.target.value })} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Monthly price *</label>
                  <input
                    type="number"
                    min={0}
                    max={9999999}
                    value={p.monthlyPrice}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') return updatePlan(idx, { monthlyPrice: '', yearlyPrice: '' });
                      if (raw.length > 7) return;
                      const val = Number(raw);
                      if (val < 0) return;
                      updatePlan(idx, { monthlyPrice: val, yearlyPrice: val * 12 });
                    }}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Yearly price *</label>
                  <input
                    type="number"
                    min={0}
                    max={1200000}
                    value={p.yearlyPrice}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') return updatePlan(idx, { yearlyPrice: '' });
                      updatePlan(idx, { yearlyPrice: Math.min(1200000, Math.max(0, Number(raw))) });
                    }}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Staff / User limit *</label>
                <div className="flex items-center gap-2">
                  <input disabled={p.unlimited} type="number" value={p.unlimited ? '' : p.userLimit} placeholder={p.unlimited ? 'Unlimited' : ''} onChange={(e) => updatePlan(idx, { userLimit: Number(e.target.value) })} className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-sm disabled:bg-slate-100" />
                  <label className="flex items-center gap-1.5 text-xs text-slate-700">
                    <input type="checkbox" checked={p.unlimited} onChange={(e) => updatePlan(idx, { unlimited: e.target.checked })} />
                    Unlimited
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Discount</label>
                  <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white focus-within:border-blue-500">
                    <input type="number" min={0} value={p.discount} onChange={(e) => updatePlan(idx, { discount: e.target.value === '' ? '' : Number(e.target.value) })} className="w-full px-3 py-1.5 text-sm focus:outline-none" />
                    <div className="flex bg-slate-100 p-0.5 mr-1 rounded-md shrink-0">
                      {['%', '₹'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => updatePlan(idx, { discountType: t })}
                          className={`px-2 py-0.5 text-xs font-semibold rounded transition ${
                            (p.discountType || '%') === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Discount ends</label>
                  <DatePicker value={p.discountEnds} onChange={(val) => updatePlan(idx, { discountEnds: val })} />
                </div>
              </div>
              <div className="text-xs text-emerald-600 font-medium">Customers pay ₹{finalMonthly.toLocaleString()}/month</div>

              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                <label className="flex justify-between items-center cursor-pointer">
                  <span className="text-slate-700">Mark as "Most popular"</span>
                  <input type="checkbox" checked={p.mostPopular} onChange={(e) => updatePlan(idx, { mostPopular: e.target.checked })} />
                </label>
                <label className="flex justify-between items-center cursor-pointer">
                  <span className="text-slate-700">Show on pricing page</span>
                  <input type="checkbox" checked={p.visible} onChange={(e) => updatePlan(idx, { visible: e.target.checked })} />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Features in each plan</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-slate-500">
                <th className="text-left py-2 font-medium">Feature</th>
                <th className="text-center py-2 font-medium">standard</th>
                <th className="text-center py-2 font-medium">multi</th>
                <th className="text-center py-2 font-medium">booster</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {features.map((f, fIdx) => (
                <tr key={f.name}>
                  <td className="py-2.5 text-slate-800">{f.name}</td>
                  {['standard', 'multi', 'booster'].map((k) => (
                    <td key={k} className="py-2.5 text-center">
                      <input type="checkbox" checked={f[k]} onChange={() => toggleFeature(fIdx, k)} className="w-4 h-4 accent-blue-600" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={addFeature} className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50">
          + Add feature
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900">Coupon codes</h2>
          <button type="button" onClick={createCoupon} className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-medium">
            + Create coupon
          </button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-slate-500">
              <th className="text-left py-2 font-medium">Coupon code</th>
              <th className="text-left py-2 font-medium">Discount</th>
              <th className="text-left py-2 font-medium">Plans</th>
              <th className="text-left py-2 font-medium">Valid till</th>
              <th className="text-left py-2 font-medium">Status</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {coupons.map((c, idx) => (
              <tr key={c.code}>
                <td className="py-2.5"><span className="px-2 py-0.5 bg-slate-100 rounded text-xs font-mono font-semibold">{c.code}</span></td>
                <td className="py-2.5 text-slate-700">{c.discount}</td>
                <td className="py-2.5 text-slate-700">{c.plans}</td>
                <td className="py-2.5 text-slate-500">{c.validTill}</td>
                <td className="py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-xs ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {c.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-2.5 text-right">
                  <button type="button" onClick={() => setCoupons((prev) => prev.filter((_, i) => i !== idx))} className="text-xs text-rose-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminUsers() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    fetch('/api/v1/admin/users', { credentials: 'include' }).then((r) => r.json()).then((d) => setUsers(d.users || []));
  }, []);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Platform Users</h1>
        <p className="text-sm text-slate-500">All registered accounts across the platform.</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 divide-y">
        {users.map((u) => (
          <div key={u._id} className="p-4 text-sm flex justify-between items-center">
            <div>
              <div className="font-semibold text-slate-900">{u.name}</div>
              <div className="text-xs text-slate-500">{u.email}</div>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
              {u.isActive ? 'Active' : 'Inactive'}{u.mfaEnabled ? ' • MFA' : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState(false);
  const [billingCycle, setBillingCycle] = useState('monthly');
  useEffect(() => {
    fetch('/api/v1/admin/settings', { credentials: 'include' }).then((r) => r.json()).then((d) => setSettings(d.settings));
  }, []);
  const save = async () => {
    setSaved(false);
    await fetch('/api/v1/admin/settings', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    setSaved(true);
  };
  if (!settings) return null;
  return (
    <div className="space-y-5 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold">Global Settings</h1>
        <p className="text-sm text-slate-500">Manage platform-wide cuisines, categories, and maintenance status.</p>
      </div>
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Cuisines (comma separated)</label>
          <input value={settings.cuisines.join(', ')} onChange={(e) => setSettings({ ...settings, cuisines: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Categories (comma separated)</label>
          <input value={settings.categories.join(', ')} onChange={(e) => setSettings({ ...settings, categories: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={settings.maintenanceMode} onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })} />
          Maintenance Mode
        </label>
        <div className="flex items-center gap-3">
          <button onClick={save} className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-sm font-medium">Save Settings</button>
          {saved && <span className="text-xs text-emerald-600 font-medium">Saved!</span>}
        </div>
      </div>
    </div>
  );
}

function AdminAudit() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    fetch('/api/v1/admin/audit-logs', { credentials: 'include' }).then((r) => r.json()).then((d) => setLogs(d.logs || []));
  }, []);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Audit Logs</h1>
        <p className="text-sm text-slate-500">Security events and administrative changes.</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 divide-y">
        {logs.map((l) => (
          <div key={l._id} className="p-4 text-sm flex justify-between items-center">
            <span><strong className="text-slate-900">{l.action}</strong> <span className="text-slate-500">({l.targetId})</span></span>
            <span className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminSection({ title, subtitle }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="p-6 bg-white rounded-2xl border border-slate-200 text-sm text-slate-600">
        No records yet.
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AdminLogin />} />
        <Route path="/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="trials" element={<AdminSection title="Trials" subtitle="Active restaurant trial periods and expirations." />} />
          <Route path="payments" element={<AdminSection title="Payments" subtitle="Platform subscription payments, invoices, and renewals." />} />
          <Route path="plans" element={<AdminPlans />} />
          <Route path="support" element={<AdminSection title="Support" subtitle="Restaurant support tickets and requests." />} />
          <Route path="audit" element={<AdminAudit />} />
          <Route path="integrations" element={<AdminSection title="Integrations" subtitle="Payment gateways, SMS/email providers, and webhooks." />} />
          <Route path="apps" element={<AdminSection title="Apps" subtitle="Connected platform apps and extensions." />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="categories" element={<AdminSection title="Categories & Cuisines" subtitle="Manage platform-wide restaurant categories and cuisines." />} />
          <Route path="branches" element={<AdminSection title="Branch Oversight" subtitle="Monitor all restaurant branches and opening status." />} />
          <Route path="orders-bookings" element={<AdminSection title="Orders & Bookings Oversight" subtitle="Search orders, bookings, and refund/dispute requests." />} />
          <Route path="reviews" element={<AdminSection title="Reviews & Moderation" subtitle="Moderate reported or pending customer reviews." />} />
          <Route path="reports" element={<AdminSection title="Reports & Analytics" subtitle="Platform growth, revenue, bookings, and order metrics." />} />
          <Route path="content" element={<AdminSection title="Content Management" subtitle="Manage homepage hero, banners, FAQs, and static pages." />} />
          <Route path="contact" element={<AdminSection title="Contact us" subtitle="Inbound contact inquiries from restaurants." />} />
          <Route path="feedback" element={<AdminSection title="Feedback" subtitle="Platform feedback from restaurant owners." />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
