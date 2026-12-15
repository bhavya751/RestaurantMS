import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BrowserRouter, Routes, Route, Link, Outlet, useNavigate } from 'react-router-dom';
import { FloorEditor } from './FloorEditor.jsx';
import { BranchesPage } from './BranchesPage.jsx';
import { MenuPage } from './MenuPage.jsx';
import { BookingsPage } from './BookingsPage.jsx';
import { OwnerSettingsPage } from './OwnerSettingsPage.jsx';
import { TableBoard } from './TableBoard.jsx';

function OwnerLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error || 'Login failed');
    navigate(data.redirectTo || '/owner');
  };

function Restaurant3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / el.clientHeight, 0.1, 100);
    camera.position.set(8, 7, 9);
    camera.lookAt(0, 0.5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xfff3e0, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffd59e, 1.4);
    dirLight.position.set(6, 10, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const group = new THREE.Group();
    scene.add(group);

    // Floor base
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.7 })
    );
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    group.add(floor);

    // Back & left walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5ebe0, roughness: 0.8 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 0.2), wallMat);
    backWall.position.set(0, 1.5, -3.9);
    group.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 8), wallMat);
    leftWall.position.set(-3.9, 1.5, 0);
    group.add(leftWall);

    // Bar counter
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.5 })
    );
    bar.position.set(-1.5, 0.5, -2.6);
    group.add(bar);

    // 4 Dining tables + chairs + warm pendant lights
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.4 });

    [[-1.6, 1.2], [1.6, 1.2], [-1.6, 2.8], [1.6, -1.2]].forEach(([tx, tz]) => {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 24), tableMat);
      top.position.set(tx, 0.75, tz);
      group.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 12), legMat);
      leg.position.set(tx, 0.37, tz);
      group.add(leg);

      [[-0.85, 0], [0.85, 0]].forEach(([cx, cz]) => {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.45, 0.38), chairMat);
        chair.position.set(tx + cx, 0.22, tz + cz);
        group.add(chair);
      });

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), bulbMat);
      bulb.position.set(tx, 2.3, tz);
      group.add(bulb);
    });

    let rafId;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      group.rotation.y += 0.004;
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full min-h-[420px]" />;
}

  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);

  return (
    <div className="min-h-screen bg-[#F1F9FE] grid grid-cols-1 lg:grid-cols-2 p-4 sm:p-6 gap-6">
      <div className="flex flex-col justify-between p-4 sm:p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-white text-sm shadow-sm shadow-sky-600/30">R</div>
            <span className="text-lg font-bold text-slate-900">RMS</span>
          </div>
          <button
            type="button"
            onClick={() => { setEmail('owner.abc@xyz.com'); setPassword('Demo@1234'); }}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition"
          >
            Fill Demo
          </button>
        </div>

        <div className="w-full max-w-sm mx-auto my-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Log in</h1>
            <p className="text-xs text-slate-500 mt-1">Welcome back. Pick up where your restaurant team left off.</p>
          </div>

          {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">{typeof error === 'string' ? error : error?.message || 'Sign in failed'}</div>}

          <form onSubmit={submit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner.abc@xyz.com" className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-600 focus:outline-none rounded-xl text-sm bg-white" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-medium text-slate-700">Password</label>
                <button type="button" className="text-xs text-blue-600 hover:underline">Forgot password?</button>
              </div>
              <div className="relative">
                <input required type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-600 focus:outline-none rounded-xl text-sm bg-white pr-12" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600">
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded border-slate-300" />
              Remember me
            </label>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Stay logged in for 30 days on this device. Otherwise you are logged out after 12 hours.
            </p>

            <button className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold text-sm shadow-md shadow-sky-600/20 transition">
              Log in
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 h-px bg-slate-200" />
            <span>or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <div className="space-y-2">
            <button type="button" className="w-full py-2.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-medium text-slate-700">
              Continue with Google
            </button>
            <button type="button" className="w-full py-2.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-medium text-slate-700">
              Continue with Microsoft
            </button>
          </div>

          <p className="text-center text-xs text-slate-500">
            New to RMS? <Link to="/owner/onboarding" className="text-blue-600 font-semibold hover:underline">Register your restaurant</Link>
          </p>
        </div>
        <div />
      </div>

      <div className="hidden lg:flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white p-10 overflow-hidden relative shadow-2xl">
        <div className="space-y-5 max-w-lg z-10">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-sky-300">One place for your restaurant</div>
          <h2 className="text-3xl font-bold leading-tight text-white">Tables, bookings, kitchen and billing, together.</h2>
          <ul className="space-y-3 text-sm text-sky-100">
            <li className="flex items-center gap-3"><span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs">✓</span> Live 2D floor plan & table status board</li>
            <li className="flex items-center gap-3"><span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs">✓</span> Instant table reservations & walk-in waitlist</li>
            <li className="flex items-center gap-3"><span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs">✓</span> Real-time QR ordering & Kitchen Display (KDS)</li>
          </ul>
        </div>

        <div className="mt-8 bg-white text-slate-900 rounded-2xl shadow-2xl p-5 border border-white/20 translate-y-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <div className="text-sm font-bold">Good evening, Owner</div>
              <div className="text-[11px] text-slate-400">Live restaurant overview</div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold">● 4 tables active</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl"><div className="text-slate-400">Today's Bookings</div><div className="text-lg font-bold mt-1">18</div></div>
            <div className="p-3 bg-slate-50 rounded-xl"><div className="text-slate-400">Active Orders</div><div className="text-lg font-bold mt-1">7</div></div>
            <div className="p-3 bg-slate-50 rounded-xl"><div className="text-slate-400">Occupancy</div><div className="text-lg font-bold mt-1 text-blue-600">78%</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OwnerLayout() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);
  const logout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    navigate('/login');
  };
  const links = [
    { to: '/owner', label: 'Setup Checklist', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
    { to: '/owner/onboarding', label: 'Onboarding Wizard', icon: 'M13 10V3L4 14h7v7l9-11h-7z' },
    { to: '/owner/branches', label: 'Branches', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5' },
    { to: '/owner/floors', label: '2D Floor Designer', icon: 'M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm0 8a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zm12 0a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z' },
    { to: '/owner/menu', label: 'Menu Management', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
    { to: '/owner/bookings', label: 'Bookings', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { to: '/owner/settings', label: 'Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' },
    { to: '/owner/qr-codes', label: 'QR Codes', icon: 'M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 4h3m4 0h-1m-3-4h4v4' },
    { to: '/owner/orders', label: 'Online Orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
    { to: '/owner/kds', label: 'Kitchen Display', icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' },
    { to: '/owner/billing', label: 'Billing & Payments', icon: 'M3 10h18M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z' },
    { to: '/owner/staff', label: 'Staff & Roles', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' },
    { to: '/owner/reports', label: 'Reports & Analytics', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
    { to: '/owner/table-board', label: 'Live Table Board', icon: 'M4 6h16M4 10h16M4 14h16M4 18h16' },
  ];

  return (
    <div className="min-h-screen flex bg-slate-100">
      <div className="relative flex shrink-0">
        <aside className={`${collapsed ? 'w-20 px-2.5 py-4' : 'w-64 p-4'} transition-all duration-200 bg-white border-r flex flex-col justify-between`}>
          <div className="space-y-2">
          <div className={`text-lg font-bold text-orange-600 mb-4 ${collapsed ? 'text-center' : ''}`}>
            {collapsed ? 'OP' : 'Owner Portal'}
          </div>
          {links.map((l) => (
            <Link key={l.to} to={l.to} title={l.label} className={`flex items-center ${collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'} rounded-xl hover:bg-slate-100 text-sm text-slate-700`}>
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={l.icon} />
              </svg>
              {!collapsed && <span>{l.label}</span>}
            </Link>
          ))}
          </div>
          <div className={`pt-4 border-t border-slate-100 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
            {!collapsed && (
              <div>
                <div className="text-xs font-semibold text-slate-900">Owner</div>
                <div className="text-[11px] text-slate-400">Restaurant</div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setLogoutModal(true)}
              title="Log out"
              className="p-2 rounded-lg bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
            </button>
          </div>
        </aside>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Open sidebar' : 'Collapse sidebar'}
          className="absolute -right-3.5 top-10 z-20 w-7 h-7 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-md flex items-center justify-center transition"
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
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
          <div className="text-sm font-medium text-slate-500">Restaurant Workspace</div>
          <div className="flex items-center gap-3">
            <button type="button" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" /></svg>
              Download app
            </button>
            <button type="button" className="relative p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" /></svg>
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">3</span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold flex items-center justify-center hover:ring-2 hover:ring-sky-300 transition"
              >
                O
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-30 text-xs font-medium text-slate-700">
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/owner/settings'); }} className="w-full px-4 py-2.5 text-left hover:bg-slate-50">My profile</button>
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/owner/settings'); }} className="w-full px-4 py-2.5 text-left hover:bg-slate-50">Notification settings</button>
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/owner/settings'); }} className="w-full px-4 py-2.5 text-left hover:bg-slate-50">Accessibility</button>
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/owner/settings'); }} className="w-full px-4 py-2.5 text-left hover:bg-slate-50">Change password</button>
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <button type="button" onClick={() => { setProfileOpen(false); setLogoutModal(true); }} className="w-full px-4 py-2.5 text-left text-rose-600 hover:bg-rose-50">Sign out</button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 max-w-7xl mx-auto w-full"><Outlet /></main>
      </div>
      {logoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setLogoutModal(false)}>
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Are you sure want to logout</h3>
              <button type="button" onClick={() => setLogoutModal(false)} className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center text-sm">×</button>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Are you sure want to logout? You will need to sign in again to access the platform.
            </p>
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

function OwnerDashboard() {
  const navigate = useNavigate();
  const [rest, setRest] = useState(null);
  const load = () => fetch('/api/v1/tenants/mine', { credentials: 'include' }).then((r) => r.json()).then((d) => setRest(d.restaurants?.[0] || null)).catch(() => {});
  useEffect(() => { load(); }, []);

  const togglePublish = async () => {
    if (!rest) return;
    await fetch(`/api/v1/tenants/${rest._id}/publish`, { method: 'POST', credentials: 'include' });
    load();
  };

  const kpis = [
    { label: "Today's Sales", value: '₹12,480', sub: '+14% vs yesterday', color: 'text-emerald-600' },
    { label: 'Active Orders', value: '24', sub: '6 in kitchen', color: 'text-sky-600' },
    { label: 'Bookings Today', value: '14', sub: '4 upcoming', color: 'text-indigo-600' },
    { label: 'Guest Count', value: '48', sub: 'Dine-in + Walk-in', color: 'text-slate-900' },
    { label: 'Avg Order Value', value: '₹520', sub: 'Per table', color: 'text-amber-600' },
    { label: 'Occupancy', value: '72%', sub: '13 / 18 tables', color: 'text-blue-600' },
  ];

  const checklist = [
    { label: 'Restaurant Profile', done: Boolean(rest), to: '/owner/onboarding' },
    { label: 'Branches & Floors', done: Boolean(rest), to: '/owner/branches' },
    { label: 'Menu Items & Pricing', done: Boolean(rest), to: '/owner/menu' },
    { label: 'Publish Restaurant', done: rest?.status === 'Published', to: '/owner' },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-600">Restaurant Workspace</div>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-2xl font-bold text-slate-900">{rest?.name || 'Apna Restaurant'}</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${rest?.status === 'Published' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
              {rest?.status || 'Not Started'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/owner/bookings')} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700">+ Create Booking</button>
          <button type="button" onClick={() => navigate('/owner/menu')} className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700">+ Add Item</button>
          <button type="button" onClick={() => navigate('/owner/floors')} className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold">Open Floor Plan</button>
          {rest && ['Approved', 'Published'].includes(rest.status) && (
            <button onClick={togglePublish} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold">
              {rest.status === 'Published' ? 'Unpublish' : 'Publish'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">{k.label}</div>
            <div className={`text-2xl font-bold mt-1.5 ${k.color}`}>{k.value}</div>
            <div className="text-[11px] text-slate-400 mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900">Setup Checklist</h2>
            <span className="text-xs font-semibold text-sky-600">{doneCount}/{checklist.length} done</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div style={{ width: `${(doneCount / checklist.length) * 100}%` }} className="h-full bg-sky-600 transition-all" />
          </div>
          <div className="divide-y text-xs">
            {checklist.map((item) => (
              <button key={item.label} type="button" onClick={() => navigate(item.to)} className="w-full py-2.5 flex justify-between items-center hover:text-sky-600 text-left">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.done ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                  {item.done ? 'Done' : 'Pending'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-900">Live Operations</h2>
            <button type="button" onClick={() => navigate('/owner/orders')} className="text-xs font-semibold text-sky-600 hover:underline">View all orders →</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="font-semibold text-slate-900">ORD-101 • Table T01</div>
              <div className="text-slate-500">2x Paneer Tikka, 1x Naan • ₹640</div>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-semibold">Submitted</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="font-semibold text-slate-900">ORD-102 • Table T04</div>
              <div className="text-slate-500">1x Veg Biryani, 2x Lassi • ₹480</div>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">Preparing</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OnboardingWizard() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/v1/tenants/onboarding', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, slug }),
    });
    if (res.ok) navigate('/owner');
  };

  return (
    <form onSubmit={submit} className="max-w-lg bg-white p-6 rounded-xl border space-y-4">
      <h1 className="text-xl font-bold">Restaurant Onboarding</h1>
      <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Restaurant Name" className="w-full px-3 py-2 border rounded-lg" />
      <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Slug (optional)" className="w-full px-3 py-2 border rounded-lg" />
      <button className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm">Submit for Review</button>
    </form>
  );
}

function OwnerLanding() {
  const [dark, setDark] = useState(false);
  const [billing, setBilling] = useState('monthly');
  const [staffRange, setStaffRange] = useState(15);
  const [toast, setToast] = useState('');
  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };
  const brandName = new URLSearchParams(window.location.search).get('restaurant') || 'Apna Restaurant';
  const recommendedPlan = staffRange <= 5 ? 'Standard' : staffRange <= 30 ? 'Smooth' : 'Booster';
  const plans = [
    { name: 'Standard', desc: 'Single edition', monthly: 1000, yearly: 12000, discount: 5, staff: 'Up to 5 staff', popular: false, features: ['2D Floor Designer', 'Table Reservations & Holds', 'Billing, Invoices & Refunds', 'Reports & Analytics'] },
    { name: 'Smooth', desc: 'Multi Edition', monthly: 2000, yearly: 24000, discount: 15, staff: 'Up to 30 staff', popular: true, features: ['Everything in Standard', 'QR Menu & Ordering', 'Kitchen Display System (KDS)', 'Multi-Branch Management', 'Priority Support'] },
    { name: 'Booster', desc: 'All Premium Subscription Unlocked', monthly: 15000, yearly: 180000, discount: 25, staff: 'Unlimited staff', popular: false, features: ['Everything in Smooth', 'Custom Roles & Approvals', 'Dedicated Onboarding'] },
  ];
  return (
    <div className={`min-h-screen ${dark ? 'bg-slate-950 text-white' : 'bg-[#F1F9FE] text-slate-900'}`}>
      <header className={`h-16 border-b px-6 flex items-center ${dark ? 'border-slate-800 bg-slate-950/90' : 'border-sky-200/80 bg-[#F1F9FE]/90 shadow-xs'} backdrop-blur-md sticky top-0 z-20`}>
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
          <div className="font-bold text-lg">
            {brandName === 'Apna Restaurant' ? <>Apna <span className="text-sky-600">Restaurant</span></> : <span className="text-sky-600">{brandName}</span>}
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium opacity-80">
            <a href="#features" className="hover:text-sky-600 transition">Features</a>
            <a href="#pricing" className="hover:text-sky-600 transition">Pricing</a>
            <button type="button" onClick={() => notify('Download — Coming soon!')} className="hover:text-sky-600 transition">Download</button>
            <button type="button" onClick={() => notify('About — Coming soon!')} className="hover:text-sky-600 transition">About</button>
            <button type="button" onClick={() => notify('FAQ — Coming soon!')} className="hover:text-sky-600 transition">FAQ</button>
            <button type="button" onClick={() => notify('Book a demo — Coming soon!')} className="hover:text-sky-600 transition">Book a demo</button>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link to="/login" className={`px-4 py-2 rounded-xl border text-xs font-semibold transition ${dark ? 'border-slate-700 hover:bg-slate-900' : 'border-sky-200 bg-white text-slate-700 hover:bg-sky-50'}`}>Sign in</Link>
            <Link to="/signup" className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm shadow-sky-600/20 transition">Start free trial</Link>
            <button type="button" onClick={() => setDark(!dark)} aria-label="Toggle theme" className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-100 transition">
              {dark ? (
                <svg className="w-4 h-4 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
              ) : (
                <svg className="w-4 h-4 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
              )}
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-16 space-y-20">
        <section className="text-center space-y-5 max-w-3xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">All-in-One Restaurant OS</span>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">Manage Tables, Bookings, Kitchen & Billing</h1>
          <p className="text-sm opacity-75 max-w-xl mx-auto">Everything your restaurant team needs in one fast, modern platform — from 2D floor plans to live KDS.</p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/login" className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-lg shadow-sky-600/20 transition">Sign in to Portal</Link>
            <a href="#pricing" className={`px-6 py-3 rounded-xl border text-sm font-semibold transition ${dark ? 'border-slate-700 hover:bg-slate-900' : 'border-sky-200 bg-white hover:bg-sky-50'}`}>Start Free Trial</a>
          </div>
        </section>

        <section id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: '2D Floor & Table Board', desc: 'Design floors, merge tables for large parties, and track live occupancy in real time.' },
            { title: 'Smart Reservations & Holds', desc: 'Prevent double-bookings with atomic slot locks, 10-minute holds, and walk-in waitlists.' },
            { title: 'QR Ordering & Live KDS', desc: 'Guests scan table QR codes to order directly while kitchen stations update tickets live.' },
          ].map((f) => (
            <div key={f.title} className={`p-6 rounded-2xl border shadow-sm space-y-2 ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-sky-100'}`}>
              <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 font-bold flex items-center justify-center text-sm">✓</div>
              <h3 className="font-bold text-base">{f.title}</h3>
              <p className="text-xs opacity-70 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </section>
        <section id="pricing" className="space-y-8">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-bold">Choose the plan that fits your restaurant</h2>
            <p className="text-xs opacity-70">Start with a 14-day free trial. Upgrade or cancel anytime.</p>
            <div className="inline-flex bg-white p-1 rounded-xl border border-sky-200 text-xs">
              <button type="button" onClick={() => setBilling('monthly')} className={`px-4 py-1.5 rounded-lg font-semibold ${billing === 'monthly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>Monthly</button>
              <button type="button" onClick={() => setBilling('yearly')} className={`px-4 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${billing === 'yearly' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                Yearly <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px]">2 months free</span>
              </button>
            </div>
            <div className="max-w-md mx-auto pt-2 flex items-center gap-3 text-xs">
              <span className="text-slate-600 font-medium shrink-0">Staff: <strong>{staffRange}</strong></span>
              <input type="range" min={1} max={60} value={staffRange} onChange={(e) => setStaffRange(Number(e.target.value))} className="w-full accent-blue-600 cursor-pointer" />
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold shrink-0">
                {recommendedPlan} • ₹{Math.round((billing === 'yearly' ? plans.find((x) => x.name === recommendedPlan).yearly : plans.find((x) => x.name === recommendedPlan).monthly) * (1 - plans.find((x) => x.name === recommendedPlan).discount / 100)).toLocaleString()}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((p) => {
              const raw = billing === 'yearly' ? p.yearly : p.monthly;
              const finalP = Math.round(raw * (1 - p.discount / 100));
              return (
                <div key={p.name} className={`relative p-6 rounded-2xl border-2 flex flex-col justify-between gap-5 transition ${recommendedPlan === p.name ? 'border-blue-600 shadow-xl ring-2 ring-blue-600/15' : dark ? 'border-slate-800 bg-slate-900' : 'border-sky-100 bg-white'}`}>
                  {p.popular && <span className="absolute -top-3 left-6 px-3 py-0.5 bg-blue-600 text-white text-[10px] font-bold uppercase rounded-full">MOST POPULAR</span>}
                  <div className="space-y-3">
                    <div>
                      <div className="text-lg font-bold">{p.name}</div>
                      <div className="text-xs opacity-60">{p.desc}</div>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold">₹{finalP.toLocaleString()}</span>
                      <span className="text-sm opacity-40 line-through">₹{raw.toLocaleString()}</span>
                      <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded">{p.discount}% OFF</span>
                    </div>
                    <div className="text-xs opacity-60">per {billing === 'yearly' ? 'year' : 'month'} • {p.staff}</div>
                    <Link to="/owner/onboarding" className={`block text-center w-full py-2.5 rounded-xl text-xs font-semibold transition ${p.popular ? 'bg-blue-600 text-white hover:bg-blue-700' : 'border border-sky-200 hover:bg-sky-50 text-slate-800'}`}>
                      Start 14-day free trial
                    </Link>
                    <ul className="space-y-2 pt-2 text-xs opacity-80">
                      {p.features.map((f) => <li key={f} className="flex items-center gap-2"><span className="text-emerald-600 font-bold">✓</span> {f}</li>)}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <footer className={`border-t py-6 text-center text-xs opacity-60 ${dark ? 'border-slate-800' : 'border-sky-200'}`}>
        Apna Restaurant • Multi-Tenant Restaurant Management Platform
      </footer>
      {toast && (
        <div className="fixed top-20 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function OwnerSignup() {
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ name: '', restaurantName: '', email: '', phone: '', password: '', agree: false });

  const submit = (e) => {
    e.preventDefault();
    navigate('/owner/onboarding');
  };

  return (
    <div className="min-h-screen bg-[#F1F9FE] grid grid-cols-1 lg:grid-cols-2 p-4 sm:p-6 gap-6">
      <div className="flex flex-col justify-between p-4 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-white text-sm">R</div>
          <span className="text-lg font-bold text-slate-900">RMS</span>
        </div>

        <div className="w-full max-w-md mx-auto my-6 space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Register your restaurant</h1>
            <p className="text-xs text-slate-500 mt-1">Start with your Owner account. You'll set up your restaurant next.</p>
          </div>

          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Restaurant name</label>
                <input required value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work email</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile number</label>
              <div className="flex border border-slate-200 rounded-xl overflow-hidden bg-white">
                <span className="px-3 py-2 bg-slate-50 text-xs text-slate-500 border-r border-slate-200 flex items-center">+91</span>
                <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98765 43210" className="w-full px-3 py-2 text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input required type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white pr-12" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input required type="checkbox" checked={form.agree} onChange={(e) => setForm({ ...form, agree: e.target.checked })} />
              I agree to the <span className="text-sky-600">Terms</span> and the <span className="text-sky-600">Privacy Policy</span>
            </label>
            <button className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold text-sm transition">
              Create account
            </button>
          </form>

          <p className="text-center text-xs text-slate-500">
            Already have an account? <Link to="/login" className="text-sky-600 font-semibold hover:underline">Log in</Link>
          </p>
        </div>
        <div />
      </div>

      <div className="hidden lg:flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white p-10 shadow-2xl">
        <div className="space-y-6 max-w-md">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-sky-300">Get started</div>
          <h2 className="text-3xl font-bold leading-tight">Your restaurant on RMS in three steps.</h2>
          <div className="space-y-4 text-sm">
            <div><div className="font-semibold">1. Create your account <span className="ml-2 px-2 py-0.5 bg-sky-500/25 text-sky-200 text-[10px] rounded-full">You are here</span></div><div className="text-xs text-sky-200/70">You become the restaurant Owner.</div></div>
            <div><div className="font-semibold">2. Verify your email</div><div className="text-xs text-sky-200/70">We send you a 6-digit code.</div></div>
            <div><div className="font-semibold">3. Set up your restaurant</div><div className="text-xs text-sky-200/70">Floors, tables, menu and staff.</div></div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2.5 pt-6">
          {['2D Floor', 'Bookings', 'QR Order', 'KDS'].map((t) => (
            <div key={t} className="p-3 rounded-xl bg-white/10 text-center text-xs font-medium text-sky-100">{t}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function QrCodesPage() {
  const [qrs, setQrs] = useState([
    { id: '1', label: 'Table T01 QR', branch: 'Main Branch', table: 'T01', token: 'qr_9f8a2c1d', status: 'Active' },
    { id: '2', label: 'Restaurant Menu QR', branch: 'Main Branch', table: 'All', token: 'qr_4b7e1a9f', status: 'Active' },
  ]);
  const [label, setLabel] = useState('');
  const [table, setTable] = useState('T02');
  const generate = (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    const token = 'qr_' + Math.random().toString(36).slice(2, 10);
    setQrs((prev) => [{ id: String(Date.now()), label: label.trim(), branch: 'Main Branch', table, token, status: 'Active' }, ...prev]);
    setLabel('');
  };
  const toggleStatus = (id) => setQrs((prev) => prev.map((q) => (q.id === id ? { ...q, status: q.status === 'Active' ? 'Revoked' : 'Active' } : q)));
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">QR Codes</h1><p className="text-sm text-slate-500">Generate, revoke, and manage table-specific and menu QR codes.</p></div>
      <form onSubmit={generate} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[180px]"><label className="block text-xs font-medium text-slate-600 mb-1">QR Label</label><input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Table T03 QR" className="w-full px-3 py-2 border rounded-xl text-sm" /></div>
        <div className="w-32"><label className="block text-xs font-medium text-slate-600 mb-1">Table</label><input value={table} onChange={(e) => setTable(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm" /></div>
        <button className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-sm font-semibold">Generate QR</button>
      </form>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-slate-50 text-xs text-slate-500"><th className="text-left px-4 py-3">Label</th><th className="text-left px-4 py-3">Table</th><th className="text-left px-4 py-3">Token</th><th className="text-left px-4 py-3">Status</th><th className="text-right px-4 py-3">Action</th></tr></thead>
          <tbody className="divide-y">
            {qrs.map((q) => (
              <tr key={q.id}><td className="px-4 py-3 font-medium">{q.label}</td><td className="px-4 py-3">{q.table}</td><td className="px-4 py-3 font-mono text-xs">{q.token}</td><td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${q.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{q.status}</span></td><td className="px-4 py-3 text-right"><button onClick={() => toggleStatus(q.id)} className="text-xs font-semibold text-sky-600 hover:underline">{q.status === 'Active' ? 'Revoke' : 'Activate'}</button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrdersPage() {
  const [orders, setOrders] = useState([
    { id: 'ORD-101', type: 'QR Table', target: 'T01', items: '2x Paneer Tikka, 1x Naan', total: 640, status: 'Submitted' },
    { id: 'ORD-102', type: 'Dine-in', target: 'T04', items: '1x Veg Biryani, 2x Lassi', total: 480, status: 'Preparing' },
  ]);
  const setStatus = (id, status) => setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">Online & Table Orders</h1><p className="text-sm text-slate-500">Accept, prepare, and complete dine-in, takeaway, and QR orders.</p></div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-slate-50 text-xs text-slate-500"><th className="text-left px-4 py-3">Order #</th><th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">Table</th><th className="text-left px-4 py-3">Items</th><th className="text-left px-4 py-3">Total</th><th className="text-left px-4 py-3">Status</th><th className="text-right px-4 py-3">Actions</th></tr></thead>
          <tbody className="divide-y">
            {orders.map((o) => (
              <tr key={o.id}><td className="px-4 py-3 font-semibold">{o.id}</td><td className="px-4 py-3">{o.type}</td><td className="px-4 py-3">{o.target}</td><td className="px-4 py-3 text-xs text-slate-600">{o.items}</td><td className="px-4 py-3 font-semibold">₹{o.total}</td><td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs bg-sky-100 text-sky-700 font-semibold">{o.status}</span></td><td className="px-4 py-3 text-right space-x-2"><button onClick={() => setStatus(o.id, 'Preparing')} className="text-xs text-amber-600 font-semibold">Prepare</button><button onClick={() => setStatus(o.id, 'Ready')} className="text-xs text-emerald-600 font-semibold">Ready</button><button onClick={() => setStatus(o.id, 'Completed')} className="text-xs text-slate-600 font-semibold">Complete</button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function KdsPage() {
  const [station, setStation] = useState('All');
  const [tickets, setTickets] = useState([
    { id: 'KDS-01', station: 'Hot Kitchen', table: 'T01', items: '2x Paneer Tikka', status: 'New' },
    { id: 'KDS-02', station: 'Bar', table: 'T04', items: '2x Mango Lassi', status: 'Preparing' },
  ]);
  const update = (id, status) => setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  const visible = tickets.filter((t) => station === 'All' || t.station === station);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div><h1 className="text-2xl font-bold text-slate-900">Kitchen Display System (KDS)</h1><p className="text-sm text-slate-500">Live kitchen ticket board grouped by preparation station.</p></div>
        <select value={station} onChange={(e) => setStation(e.target.value)} className="px-3 py-2 bg-white border rounded-xl text-sm">
          {['All', 'Hot Kitchen', 'Grill', 'Bar', 'Dessert'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visible.map((t) => (
          <div key={t.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex justify-between items-center"><span className="font-bold">{t.id} • {t.table}</span><span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 font-semibold">{t.status}</span></div>
            <div className="text-xs text-slate-500">Station: {t.station}</div>
            <div className="text-sm font-medium text-slate-800">{t.items}</div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => update(t.id, 'Preparing')} className="flex-1 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-semibold">Start</button>
              <button onClick={() => update(t.id, 'Ready')} className="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Ready</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BillingPage() {
  const [bills, setBills] = useState([
    { id: 'BILL-501', order: 'ORD-101', amount: 672, method: 'UPI', status: 'Paid' },
    { id: 'BILL-502', order: 'ORD-102', amount: 504, method: 'Cash', status: 'Unpaid' },
  ]);
  const markPaid = (id) => setBills((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'Paid' } : b)));
  const refund = (id) => setBills((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'Refunded' } : b)));
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">Billing, Payments & Refunds</h1><p className="text-sm text-slate-500">Settle bills, record payments, and process audited refunds.</p></div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-slate-50 text-xs text-slate-500"><th className="text-left px-4 py-3">Bill #</th><th className="text-left px-4 py-3">Order</th><th className="text-left px-4 py-3">Amount</th><th className="text-left px-4 py-3">Method</th><th className="text-left px-4 py-3">Status</th><th className="text-right px-4 py-3">Actions</th></tr></thead>
          <tbody className="divide-y">
            {bills.map((b) => (
              <tr key={b.id}><td className="px-4 py-3 font-semibold">{b.id}</td><td className="px-4 py-3">{b.order}</td><td className="px-4 py-3 font-semibold">₹{b.amount}</td><td className="px-4 py-3">{b.method}</td><td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${b.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : b.status === 'Refunded' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{b.status}</span></td><td className="px-4 py-3 text-right space-x-2">{b.status === 'Unpaid' && <button onClick={() => markPaid(b.id)} className="text-xs text-emerald-600 font-semibold">Mark Paid</button>}{b.status === 'Paid' && <button onClick={() => refund(b.id)} className="text-xs text-rose-600 font-semibold">Refund</button>}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StaffPage() {
  const [staff, setStaff] = useState([
    { id: '1', name: 'Rahul Sharma', email: 'rahul@abc.com', role: 'Manager', status: 'Active' },
    { id: '2', name: 'Priya Patel', email: 'priya@abc.com', role: 'Cashier', status: 'Active' },
  ]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Waiter');
  const invite = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setStaff((prev) => [{ id: String(Date.now()), name: name.trim(), email: email.trim(), role, status: 'Invited' }, ...prev]);
    setName(''); setEmail('');
  };
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">Staff & Role Permissions</h1><p className="text-sm text-slate-500">Invite staff, assign roles, and manage branch access.</p></div>
      <form onSubmit={invite} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[150px]"><label className="block text-xs font-medium text-slate-600 mb-1">Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff name" className="w-full px-3 py-2 border rounded-xl text-sm" /></div>
        <div className="flex-1 min-w-[180px]"><label className="block text-xs font-medium text-slate-600 mb-1">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="staff@restaurant.com" className="w-full px-3 py-2 border rounded-xl text-sm" /></div>
        <div className="w-36"><label className="block text-xs font-medium text-slate-600 mb-1">Role</label><select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3 py-2 border rounded-xl text-sm bg-white">{['Manager', 'Receptionist', 'Waiter', 'Kitchen', 'Cashier'].map((r) => <option key={r}>{r}</option>)}</select></div>
        <button className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-sm font-semibold">Invite Staff</button>
      </form>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-slate-50 text-xs text-slate-500"><th className="text-left px-4 py-3">Name</th><th className="text-left px-4 py-3">Email</th><th className="text-left px-4 py-3">Role</th><th className="text-left px-4 py-3">Status</th></tr></thead>
          <tbody className="divide-y">
            {staff.map((s) => (
              <tr key={s.id}><td className="px-4 py-3 font-medium">{s.name}</td><td className="px-4 py-3 text-slate-500">{s.email}</td><td className="px-4 py-3">{s.role}</td><td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-700 font-semibold">{s.status}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WorkspaceSection({ title, subtitle, columns = [] }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-xs text-slate-500">
              {columns.map((c) => <th key={c} className="text-left px-4 py-3 font-semibold">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr><td colSpan={columns.length || 1} className="px-4 py-8 text-center text-xs text-slate-400">No records yet.</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<OwnerLanding />} />
        <Route path="/login" element={<OwnerLogin />} />
        <Route path="/signup" element={<OwnerSignup />} />
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<OwnerDashboard />} />
          <Route path="onboarding" element={<OnboardingWizard />} />
          <Route path="branches" element={<BranchesPage />} />
          <Route path="floors" element={<FloorEditor />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="settings" element={<OwnerSettingsPage />} />
          <Route path="qr-codes" element={<QrCodesPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="kds" element={<KdsPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="staff" element={<StaffPage />} />
          <Route path="reports" element={<WorkspaceSection title="Reports & Analytics" subtitle="Sales summary, order volume, table utilisation, and branch comparison." columns={['Metric', 'Period', 'Value', 'Trend']} />} />
          <Route path="table-board" element={<TableBoard />} />
          <Route path="operations" element={<div className="text-2xl font-bold">Manager Operations</div>} />
        </Route>
        <Route path="/staff/host" element={<TableBoard />} />
        <Route path="/staff/manager" element={<TableBoard />} />
        <Route path="/staff/waiter" element={<div className="p-8 text-2xl font-bold">Waiter Terminal</div>} />
        <Route path="/staff/kds" element={<div className="p-8 text-2xl font-bold">Kitchen Display System (KDS)</div>} />
        <Route path="/staff/cashier" element={<div className="p-8 text-2xl font-bold">Cashier Terminal</div>} />
      </Routes>
    </BrowserRouter>
  );
}
