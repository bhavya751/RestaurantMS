import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { adminFetch } from './api';
import { AdminApplications, AdminDashboard } from './pages/OverviewAndRestaurants';
import { AdminPayments, AdminPlans, AdminTrials } from './pages/BillingAndPlans';
import { AdminApps, AdminAudit, AdminIntegrations, AdminSupport } from './pages/OpsAndApps';
import { AdminContact, AdminFeedback, AdminUsers } from './pages/TeamAndInquiries';

function AdminLogin() {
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
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={fillDemo}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 border border-stone-300 transition"
              >
                Fill Demo
              </button>
            )}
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
                placeholder={import.meta.env.DEV ? '6-digit code (dev: 123456)' : '6-digit code'}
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState([]);
  const [me, setMe] = useState({ name: 'Super Admin', role: 'SUPER_ADMIN' });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [logoutModal, setLogoutModal] = useState(false);

  useEffect(() => {
    adminFetch('/auth/me').then((d) => setMe({ name: d.user?.name || 'Super Admin', role: d.role || 'SUPER_ADMIN' })).catch(() => {});
    adminFetch('/admin/notifications').then((d) => setNotifications(d.notifications || [])).catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!searchOpen || !searchQ.trim()) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(() => {
      adminFetch(`/admin/global-search?q=${encodeURIComponent(searchQ)}`).then((d) => setSearchResults(d.results || [])).catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [searchQ, searchOpen]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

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

  const initials = (me.name || 'SA').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="h-screen overflow-hidden flex bg-[#F0F4F9] text-slate-900">
      {mobileOpen && <div className="fixed inset-0 z-30 bg-slate-900/40 md:hidden" onClick={() => setMobileOpen(false)} />}
      <div className={`${mobileOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden md:flex'} relative shrink-0 p-3`}>
        <aside className={`${collapsed ? 'w-20 px-2.5 py-4' : 'w-64 p-4'} transition-all duration-200 h-[calc(100vh-1.5rem)] sticky top-3 bg-white text-slate-800 border border-slate-200 rounded-3xl flex flex-col justify-between overflow-y-auto`}>
          <div className="space-y-6">
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5 px-2'} pt-1`}>
              <div className="w-8 h-8 shrink-0 rounded-lg bg-orange-600 flex items-center justify-center font-bold text-white text-sm shadow-sm">R</div>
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
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center ${collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'} rounded-xl text-sm font-medium transition ${
                            isActive ? 'bg-orange-500 text-white font-semibold' : 'text-slate-700 hover:bg-orange-50 hover:text-slate-900'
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
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 shrink-0 rounded-full bg-orange-600 flex items-center justify-center text-xs font-bold text-white">{initials}</div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{me.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{me.role}</div>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                onClick={() => setLogoutModal(true)}
                title="Sign Out"
                className="p-2 rounded-lg bg-white hover:bg-sky-200/60 text-slate-600 border border-sky-200 transition shrink-0"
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
        <header className="h-14 shrink-0 bg-[#F0F4F9] border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-1.5 rounded-lg border border-sky-200 bg-white text-slate-700">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <div className="text-sm text-slate-500">
              Platform / <span className="font-semibold text-slate-800 capitalize">{location.pathname.replace('/admin/', '').replace('/admin', '') || 'Overview'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-sky-200 rounded-xl text-xs text-slate-400 w-64 text-left hover:border-orange-300 transition"
            >
              <svg className="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
              <span className="flex-1 truncate">Search restaurants, tickets...</span>
              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-medium">Ctrl K</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                title="Notifications"
                className="relative p-2 rounded-xl bg-white border border-slate-200 hover:bg-orange-50 hover:border-orange-200 text-slate-600 transition"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" /></svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-30">
                    <div className="px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-900">Alerts ({unreadCount} unread)</span>
                      {unreadCount > 0 && (
                        <button type="button" onClick={() => setReadIds(notifications.map((n) => n.id))} className="text-[11px] font-semibold text-orange-600 hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 && <div className="p-4 text-xs text-slate-400 text-center">All clear! No pending alerts.</div>}
                      {notifications.map((n) => {
                        const isRead = readIds.includes(n.id);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setReadIds((prev) => [...prev, n.id]);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full px-4 py-3 text-left hover:bg-slate-50 flex items-start gap-2.5 transition ${isRead ? 'opacity-60' : 'bg-orange-50/40'}`}
                          >
                            <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${isRead ? 'bg-slate-300' : 'bg-orange-600'}`} />
                            <div className="flex-1 min-w-0">
                              <div className="text-[10px] font-bold text-orange-600 uppercase">{n.type}</div>
                              <div className="text-xs font-semibold text-slate-900 truncate">{n.title}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center ring-2 ring-sky-200 hover:ring-blue-400 transition"
              >
                {initials}
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-30">
                    <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">{initials}</div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">{me.name}</div>
                        <span className="inline-block px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-semibold rounded-full">{me.role}</span>
                      </div>
                    </div>
                    <div className="py-1">
                      <button type="button" onClick={() => { setProfileOpen(false); navigate('/admin/settings'); }} className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5">
                        Global Settings
                      </button>
                      <button type="button" onClick={() => { setProfileOpen(false); navigate('/admin/audit'); }} className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5">
                        Security & Audit Log
                      </button>
                    </div>
                    <div className="border-t border-slate-100 pt-1">
                      <button type="button" onClick={() => { setProfileOpen(false); setLogoutModal(true); }} className="w-full px-4 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2.5">
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>

      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-start justify-center pt-20 p-4" onClick={() => setSearchOpen(false)}>
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-3 border-b border-slate-100 flex items-center gap-2">
              <input
                autoFocus
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search restaurants, transactions, support tickets, plans..."
                className="flex-1 px-2 py-1 text-sm outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="text-xs text-slate-400 px-2">ESC</button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {searchResults.length === 0 && <div className="p-4 text-xs text-slate-400 text-center">{searchQ ? 'No matches found.' : 'Type to search across the platform...'}</div>}
              {searchResults.map((r) => (
                <button
                  key={`${r.group}-${r.id}`}
                  onClick={() => { setSearchOpen(false); navigate(r.path); }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex justify-between items-center text-xs"
                >
                  <div><span className="font-bold text-orange-600 mr-2">[{r.group}]</span><span className="font-semibold text-slate-900">{r.title}</span></div>
                  <span className="text-slate-400">{r.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {logoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setLogoutModal(false)}>
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Are you sure want to logout</h3>
              <button type="button" onClick={() => setLogoutModal(false)} className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center text-sm">×</button>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">Are you sure want to logout? You will need to sign in again to access the platform.</p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={() => setLogoutModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={logout} className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold">Log out</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    adminFetch('/admin/settings').then((d) => setSettings(d.settings)).catch(() => {});
  }, []);

  const save = async () => {
    setSaved(false);
    await adminFetch('/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
    setSaved(true);
  };

  if (!settings) return null;
  return (
    <div className="space-y-5 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold">Global Settings</h1>
        <p className="text-sm text-slate-500">Manage platform-wide cuisines, categories, trial defaults, and maintenance status.</p>
      </div>
      <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Cuisines (comma separated)</label>
          <input value={(settings.cuisines || []).join(', ')} onChange={(e) => setSettings({ ...settings, cuisines: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Categories (comma separated)</label>
          <input value={(settings.categories || []).join(', ')} onChange={(e) => setSettings({ ...settings, categories: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Default Trial Days</label>
            <input type="number" value={settings.defaultTrialDays ?? 14} onChange={(e) => setSettings({ ...settings, defaultTrialDays: Number(e.target.value) })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Platform GST %</label>
            <input type="number" value={settings.gstPercent ?? 18} onChange={(e) => setSettings({ ...settings, gstPercent: Number(e.target.value) })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Platform Notice Banner</label>
          <input value={settings.platformNotice || ''} onChange={(e) => setSettings({ ...settings, platformNotice: e.target.value })} placeholder="Optional maintenance or release announcement..." className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={Boolean(settings.maintenanceMode)} onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })} />
          Maintenance Mode
        </label>
        <div className="flex items-center gap-3">
          <button onClick={save} className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-sm font-medium">Save Settings</button>
          {saved && <span className="text-xs text-emerald-600 font-medium">Saved to MongoDB!</span>}
        </div>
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
          <Route path="trials" element={<AdminTrials />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="plans" element={<AdminPlans />} />
          <Route path="support" element={<AdminSupport />} />
          <Route path="audit" element={<AdminAudit />} />
          <Route path="integrations" element={<AdminIntegrations />} />
          <Route path="apps" element={<AdminApps />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="contact" element={<AdminContact />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
