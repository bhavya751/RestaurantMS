import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BrowserRouter, Routes, Route, Link, Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { hasPermission, PERMISSIONS } from '@restaurant-ms/shared';
import { OwnerProvider, useOwner, apiFetch } from './api.js';
import { FloorEditor } from './FloorEditor.jsx';
import { BranchesPage } from './BranchesPage.jsx';
import { MenuPage } from './MenuPage.jsx';
import { BookingsPage } from './BookingsPage.jsx';
import { OwnerSettingsPage } from './OwnerSettingsPage.jsx';
import { TableBoard } from './TableBoard.jsx';
import { FeaturesShowcase } from './FeaturesShowcase.jsx';
import { AboutShowcase } from './AboutShowcase.jsx';
import { FeedbackPage } from './FeedbackPage.jsx';
import { ContactPage } from './ContactPage.jsx';
import { PoliciesPage } from './PoliciesPage.jsx';
import { DownloadShowcase } from './DownloadShowcase.jsx';
import { LoginShowcase } from './LoginShowcase.jsx';
import HeroOwnerShowcase, { RevealSection } from './HeroOwnerShowcase.jsx';
import ClockPrepShowcase from './ClockPrepShowcase.jsx';
import { OwnerDashboard, OnboardingWizard } from './pages/OverviewAndOnboarding.jsx';
import { QrCodesPage, OrdersPage, KdsPage } from './pages/OperationsPages.jsx';
import { BillingPage, StaffPage } from './pages/BillingAndStaffPages.jsx';
import { CustomersPage, InventoryPage, SuppliersPage, ExpensesPage } from './pages/BusinessPages.jsx';
import { OffersPage, ReviewsPage, DeliveryPage, ReportsPage } from './pages/GrowthAndReportsPages.jsx';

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
              <label className="block text-xs font-medium text-slate-700 mb-1">Email <span className="text-rose-500">*</span></label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner.abc@xyz.com" className="w-full px-3.5 py-2.5 border border-slate-200 focus:border-blue-600 focus:outline-none rounded-xl text-sm bg-white" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-medium text-slate-700">Password <span className="text-rose-500">*</span></label>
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
            <button type="button" className="w-full py-2.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-medium text-slate-700 flex items-center justify-center gap-2.5 transition">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              Continue with Google
            </button>
            <button type="button" className="w-full py-2.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-medium text-slate-700 flex items-center justify-center gap-2.5 transition">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21">
                <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
              </svg>
              Continue with Microsoft
            </button>
          </div>

          <p className="text-center text-xs text-slate-500">
            New to RMS? <Link to="/owner/onboarding" className="text-blue-600 font-semibold hover:underline">Register your restaurant</Link>
          </p>
        </div>
        <div />
      </div>

      <LoginShowcase />
    </div>
  );
}

function OwnerLayoutShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, restaurant, branches, activeBranchId, setActiveBranchId, unreadCount, refreshContext } = useOwner();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);

  const loadNotifications = async () => {
    setNotifLoading(true);
    try {
      const res = await apiFetch('/api/v1/crm/notifications');
      setNotifications(res.notifications || []);
    } catch { /* handled cleanly */ } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    if (notifOpen) loadNotifications();
  }, [notifOpen]);

  const markNotifRead = async (n) => {
    try {
      if (!n.isRead) {
        await apiFetch(`/api/v1/crm/notifications/${n._id}/read`, { method: 'PATCH' });
        setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
        refreshContext();
      }
      if (n.link) {
        setNotifOpen(false);
        navigate(n.link);
      }
    } catch { /* ignore */ }
  };

  const markAllRead = async () => {
    try {
      await apiFetch('/api/v1/crm/notifications/mark-all-read', { method: 'POST' });
      setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
      refreshContext();
    } catch { /* ignore */ }
  };

  const logout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    localStorage.removeItem('rms_restaurant_id');
    navigate('/login');
  };

  const links = [
    { to: '/owner', label: 'Overview', perm: PERMISSIONS.RESTAURANT_READ, icon: 'M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z' },
    { to: '/owner/onboarding', label: 'Onboarding Wizard', perm: PERMISSIONS.RESTAURANT_MANAGE, icon: 'M13 2L4 14h7l-1 8 10-12h-7l1-8z' },
    { to: '/owner/branches', label: 'Branches', perm: PERMISSIONS.RESTAURANT_READ, icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M9 10h.01M15 10h.01M9 14h.01M15 14h.01' },
    { to: '/owner/floors', label: '2D Floor Designer', perm: PERMISSIONS.FLOOR_MANAGE, icon: 'M3 4h18v16H3V4zm0 6h18M10 10v10' },
    { to: '/owner/table-board', label: 'Live Table Board', perm: PERMISSIONS.TABLE_READ, icon: 'M3 7h18M6 7v11M18 7v11M4 12h16M8 12v6M16 12v6' },
    { to: '/owner/menu', label: 'Menu Management', perm: PERMISSIONS.MENU_READ, icon: 'M4 4h12a2 2 0 012 2v14H6a2 2 0 01-2-2V4zm4 4h6M8 12h6M8 16h4' },
    { to: '/owner/bookings', label: 'Bookings', perm: PERMISSIONS.BOOKING_READ, icon: 'M3 6h18v14H3V6zm5-3v3m8-3v3M3 10h18M8 14h3v3H8v-3z' },
    { to: '/owner/qr-codes', label: 'QR Codes', perm: PERMISSIONS.QR_MANAGE, icon: 'M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h3v3h-3v-3zm4 4h3v3h-3v-3zm-4 3h3m4-7v3' },
    { to: '/owner/orders', label: 'Online Orders', perm: PERMISSIONS.ORDER_READ, icon: 'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6zm0 4h12M9 10a3 3 0 006 0' },
    { to: '/owner/kds', label: 'Kitchen Display', perm: PERMISSIONS.KDS_VIEW, icon: 'M3 5h18v11H3V5zm5 14h8m-4-3v3M7 9h5M7 12h10' },
    { to: '/owner/billing', label: 'Billing & Payments', perm: PERMISSIONS.BILL_MANAGE, icon: 'M3 6h18v12H3V6zm0 4h18M7 14h4' },
    { to: '/owner/staff', label: 'Staff & Roles', perm: PERMISSIONS.STAFF_MANAGE, icon: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2m16-10a3 3 0 110-6 3 3 0 010 6zm4 10v-2a4 4 0 00-3-3.87M9 11a4 4 0 100-8 4 4 0 000 8z' },
    { to: '/owner/customers', label: 'Customers', perm: PERMISSIONS.CUSTOMER_MANAGE, icon: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z' },
    { to: '/owner/inventory', label: 'Inventory', perm: PERMISSIONS.INVENTORY_MANAGE, icon: 'M21 8l-9-5-9 5v8l9 5 9-5V8zm-9 4l9-4M12 12L3 8m9 4v9' },
    { to: '/owner/suppliers', label: 'Suppliers', perm: PERMISSIONS.SUPPLIER_MANAGE, icon: 'M3 7h11v10H3V7zm11 3h4l3 3v4h-7v-7zm-8 9a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z' },
    { to: '/owner/expenses', label: 'Expenses', perm: PERMISSIONS.EXPENSE_MANAGE, icon: 'M4 3h16v18l-3-2-3 2-2-2-2 2-3-2-3 2V3zm4 5h8M8 12h8M8 16h5' },
    { to: '/owner/offers', label: 'Offers & Promos', perm: PERMISSIONS.OFFER_MANAGE, icon: 'M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82zM7 7h.01' },
    { to: '/owner/reviews', label: 'Reviews & Feedback', perm: PERMISSIONS.REVIEW_MANAGE, icon: 'M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3z' },
    { to: '/owner/delivery', label: 'Delivery', perm: PERMISSIONS.DELIVERY_MANAGE, icon: 'M3 7h10v9H3V7zm10 2h4l4 4v3h-8V9zm-6 9a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z' },
    { to: '/owner/reports', label: 'Reports & Analytics', perm: PERMISSIONS.REPORT_VIEW, icon: 'M4 20h16M7 16v-5m5 5V6m5 10v-8' },
    { to: '/owner/settings', label: 'Settings', perm: PERMISSIONS.SETTINGS_MANAGE, icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-1.5a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33h.08a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.08a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z' },
  ].filter((l) => !role || role === 'OWNER' || role === 'SUPER_ADMIN' || hasPermission(role, l.perm));

  return (
    <div className="h-screen overflow-hidden flex bg-slate-100">
      <div className="relative flex shrink-0 h-screen p-3">
        <aside className={`${collapsed ? 'w-20 px-2.5 py-4' : 'w-64 p-4'} transition-all duration-200 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col h-[calc(100vh-1.5rem)]`}>
          <div className={`shrink-0 mb-3 ${collapsed ? 'text-center' : 'px-2'}`}>
            <div className="text-lg font-bold text-[#3345D1]">{collapsed ? 'R' : 'RMS'}</div>
            {!collapsed && (
              <div className="mt-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Organization</div>
                <div className="text-xs font-semibold text-slate-800 truncate">{restaurant?.name || 'Your Restaurant'}</div>
              </div>
            )}
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto pr-1 min-h-0">
            {links.map((l) => {
              const active = location.pathname === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  title={l.label}
                  className={`flex items-center ${collapsed ? 'justify-center px-2 py-2' : 'gap-2.5 px-3 py-2'} rounded-xl text-xs font-medium transition ${
                    active ? 'bg-sky-50 text-sky-700 font-semibold' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={l.icon} />
                  </svg>
                  {!collapsed && <span className="truncate">{l.label}</span>}
                </Link>
              );
            })}
          </div>
          <div className={`pt-3 mt-2 border-t border-slate-100 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">{user?.name || 'Owner'}</div>
                <div className="text-[10px] text-slate-400">{role}</div>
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
          className="absolute right-0 top-10 z-20 w-7 h-7 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-md flex items-center justify-center transition"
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
      <div className="flex-1 h-screen overflow-y-auto flex flex-col min-w-0">
        <header className="h-14 bg-slate-100 px-6 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-10 relative">
          <div className="absolute bottom-0 left-6 right-6 h-px bg-slate-200" />
          <div className="flex items-center gap-3">
            <div className="text-sm font-semibold text-slate-800 hidden sm:block">{restaurant?.name || 'Restaurant Workspace'}</div>
            <select
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-slate-50 text-slate-700"
            >
              <option value="all">All Branches ({branches.length})</option>
              {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate('/#download')} className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" /></svg>
              Download app
            </button>
            <div className="relative">
              <button type="button" onClick={() => setNotifOpen((v) => !v)} className="relative p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" /></svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">{unreadCount}</span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-30">
                    <div className="px-4 py-2.5 border-b border-slate-100 flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-900">Notifications ({unreadCount} unread)</span>
                      {notifications.length > 0 && (
                        <button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-sky-600 hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                      {notifLoading ? (
                        <div className="p-6 text-center text-xs text-slate-400">Loading notifications...</div>
                      ) : notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">No notifications yet.</div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => markNotifRead(n)}
                            className={`w-full px-4 py-3 text-left hover:bg-slate-50 flex items-start gap-2.5 transition ${n.isRead ? 'opacity-65' : 'bg-sky-50/50'}`}
                          >
                            <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.isRead ? 'bg-slate-300' : 'bg-sky-600'}`} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${n.category === 'Low Stock' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600'}`}>{n.category || 'System'}</span>
                                <span className="text-xs font-bold text-slate-900 truncate">{n.title}</span>
                              </div>
                              <div className="text-[11px] text-slate-600 mt-0.5">{n.message}</div>
                              <div className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold flex items-center justify-center hover:ring-2 hover:ring-sky-300 transition"
              >
                {(user?.name || 'O').charAt(0).toUpperCase()}
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-30 text-xs font-medium text-slate-700">
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/owner/settings'); }} className="w-full px-4 py-2.5 text-left hover:bg-slate-50">My profile &amp; settings</button>
                    <button type="button" onClick={() => { setProfileOpen(false); navigate('/owner/staff'); }} className="w-full px-4 py-2.5 text-left hover:bg-slate-50">Staff &amp; permissions</button>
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

function OwnerLayout() {
  return (
    <OwnerProvider>
      <OwnerLayoutShell />
    </OwnerProvider>
  );
}

function OwnerLanding() {
  const [dark, setDark] = useState(false);
  const [activeNav, setActiveNav] = useState('');
  useEffect(() => {
    const navType = performance.getEntriesByType?.('navigation')?.[0]?.type;
    if (navType === 'reload') {
      if (window.location.hash) window.history.replaceState(null, '', '/');
      window.scrollTo(0, 0);
      return;
    }
    if (window.location.hash) {
      const el = document.querySelector(window.location.hash);
      if (el) {
        setTimeout(() => {
          const top = el.getBoundingClientRect().top + window.scrollY - 96;
          window.scrollTo({ top, behavior: 'smooth' });
        }, 80);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, []);
  const [billing, setBilling] = useState('monthly');
  const [staffRange, setStaffRange] = useState(15);
  const [openFaq, setOpenFaq] = useState(null);
  const [moreHelp, setMoreHelp] = useState(false);
  const [demoDate, setDemoDate] = useState('16 Dec');
  const [demoTime, setDemoTime] = useState('11:30 AM');
  const [demoFormat, setDemoFormat] = useState('Video call');
  const [demoForm, setDemoForm] = useState({ name: '', phone: '', branches: '', email: '' });
  const [demoBooked, setDemoBooked] = useState(false);
  const [demoStep, setDemoStep] = useState(1);
  const [toast, setToast] = useState('');
  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };
  const brandName = new URLSearchParams(window.location.search).get('restaurant') || 'Apna Restaurant';
  const recommendedPlan = staffRange <= 5 ? 'Standard' : staffRange <= 30 ? 'Smooth' : 'Booster';
  const [plans, setPlans] = useState([
    { name: 'Standard', desc: 'Single edition', monthly: 1000, yearly: 12000, discount: 5, staff: 'Up to 5 staff', popular: false, features: ['2D Floor Designer', 'Table Reservations & Holds', 'Billing, Invoices & Refunds', 'Reports & Analytics'] },
    { name: 'Smooth', desc: 'Multi Edition', monthly: 2000, yearly: 24000, discount: 15, staff: 'Up to 30 staff', popular: true, features: ['Everything in Standard', 'QR Menu & Ordering', 'Kitchen Display System (KDS)', 'Multi-Branch Management', 'Priority Support'] },
    { name: 'Booster', desc: 'All Premium Subscription Unlocked', monthly: 15000, yearly: 180000, discount: 25, staff: 'Unlimited staff', popular: false, features: ['Everything in Smooth', 'Custom Roles & Approvals', 'Dedicated Onboarding'] },
  ]);
  useEffect(() => {
    fetch('/api/v1/admin/public-plans').then((r) => r.json()).then((d) => {
      if (Array.isArray(d?.plans) && d.plans.length) {
        setPlans(d.plans.filter((p) => p.visible !== false).map((p, idx) => ({
          name: p.name || `Plan ${idx + 1}`,
          desc: p.description || '',
          monthly: Number(p.monthlyPrice) || 0,
          yearly: Number(p.yearlyPrice) || 0,
          discount: Number(p.discount) || 0,
          staff: p.unlimited ? 'Unlimited staff' : `Up to ${p.userLimit || 0} staff`,
          popular: Boolean(p.mostPopular),
          features: idx === 0
            ? ['2D Floor Designer', 'Table Reservations & Holds', 'Billing, Invoices & Refunds', 'Reports & Analytics']
            : idx === 1
              ? ['Everything in Standard', 'QR Menu & Ordering', 'Kitchen Display System (KDS)', 'Multi-Branch Management', 'Priority Support']
              : ['Everything in Smooth', 'Custom Roles & Approvals', 'Dedicated Onboarding'],
        })));
      }
    }).catch(() => {});
  }, []);
  return (
    <div className={`min-h-screen ${dark ? 'bg-slate-950 text-white' : 'bg-[#FDFBF7] text-slate-900'}`}>
      <header className="sticky top-0 z-20 pt-4 px-6">
        <div className={`max-w-7xl mx-auto w-full rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 shadow-sm border backdrop-blur-md ${dark ? 'border-slate-800 bg-slate-900/95' : 'border-slate-200/80 bg-white/95'}`}>
          <div className="flex items-center gap-2.5 font-bold text-base sm:text-lg shrink-0">
            <span className="w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              {brandName.charAt(0).toUpperCase()}
            </span>
            <span>
              {brandName === 'Apna Restaurant' ? <><span className="text-xl sm:text-2xl">A</span>pna <span className="text-sky-600">Restaurant</span></> : <span className="text-sky-600">{brandName}</span>}
            </span>
          </div>
          <nav className={`hidden lg:flex items-center gap-2 text-sm font-medium ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
            {[
              { id: 'features', label: 'Features', href: '#features' },
              { id: 'pricing', label: 'Pricing', href: '#pricing' },
              { id: 'download', label: 'Download', href: '#download' },
              { id: 'about', label: 'About', href: '#about' },
              { id: 'faq', label: 'FAQ', href: '#faq' },
              { id: 'demo', label: 'Book a demo', href: '#demo' },
            ].map((item) => {
              const isActive = activeNav === item.id;
              const cls = `px-3.5 py-1.5 rounded-full transition ${
                isActive
                  ? dark
                    ? 'bg-sky-900/50 text-sky-400 font-semibold'
                    : 'bg-sky-50 text-sky-600 font-semibold'
                  : 'hover:text-sky-600'
              }`;
              return item.to ? (
                <Link key={item.id} to={item.to} onClick={() => setActiveNav(item.id)} className={cls}>
                  {item.label}
                </Link>
              ) : item.href ? (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveNav(item.id);
                    const el = document.querySelector(item.href);
                    if (el) {
                      const top = el.getBoundingClientRect().top + window.scrollY - 96;
                      window.scrollTo({ top, behavior: 'smooth' });
                    }
                    window.history.replaceState(null, '', '/' + item.href);
                  }}
                  className={cls}
                >
                  {item.label}
                </a>
              ) : (
                <button key={item.id} type="button" onClick={() => { setActiveNav(item.id); notify(item.msg); }} className={cls}>
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link to="/login" className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${dark ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'}`}>Sign in</Link>
            <Link to="/signup" className={`px-4 py-2 rounded-full text-xs font-semibold shadow-sm transition ${dark ? 'bg-sky-600 hover:bg-sky-500 text-white' : 'bg-slate-900 hover:bg-slate-800 text-white'}`}>Start free trial</Link>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-16 space-y-20">
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">All-in-One Restaurant OS</span>
          <h1 style={{ lineHeight: 1.35 }} className="text-4xl md:text-5xl font-bold tracking-tight">Manage Tables, Bookings, Kitchen & Billing</h1>
          <p className="text-sm opacity-75 max-w-xl mx-auto leading-relaxed">Everything your restaurant team needs in one fast, modern platform — from 2D floor plans to live KDS.</p>
        </section>

        <HeroOwnerShowcase dark={dark} />

        <RevealSection><FeaturesShowcase dark={dark} /></RevealSection>
        <section id="pricing" className="scroll-mt-24 pt-24 space-y-8">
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
                <div key={p.name} className={`relative p-6 rounded-2xl border-2 flex flex-col justify-between gap-5 transition ${dark ? 'bg-slate-900' : 'bg-white'} ${recommendedPlan === p.name ? 'border-blue-600 shadow-xl ring-2 ring-blue-600/15' : dark ? 'border-slate-800' : 'border-sky-100'}`}>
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

        <RevealSection><DownloadShowcase dark={dark} /></RevealSection>

        <RevealSection><ClockPrepShowcase dark={dark} /></RevealSection>

        <RevealSection><AboutShowcase dark={dark} /></RevealSection>

        <section id="faq" className="scroll-mt-24 space-y-6">
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-[11px] font-semibold">• FAQ</span>
            <h2 className="text-3xl font-bold">Questions</h2>
          </div>
          <div className={`divide-y rounded-2xl border ${dark ? 'divide-slate-800 border-slate-800 bg-slate-900' : 'divide-sky-100 border-sky-100 bg-white'} px-6`}>
            {[
              { q: 'Is there a free trial?', a: 'Yes! Every new restaurant starts with a 14-day free trial with full access to 2D Floor Designer, Bookings, QR Ordering, and KDS.' },
              { q: 'What happens when the trial ends?', a: 'You can pick Standard, Smooth, or Booster to continue. Your floors, menus, and booking data are never deleted.' },
              { q: 'How do I pay?', a: 'Pay monthly or yearly via Razorpay UPI, Cards, or NetBanking directly from your Owner Billing settings.' },
              { q: 'Can I stop renewing my plan?', a: 'Yes, you can cancel or switch plans anytime before your next billing date with zero lock-in.' },
              { q: 'Who can see restaurant & payment details?', a: 'Only the Restaurant Owner and authorised finance/admin roles with explicit permissions.' },
              { q: 'Which devices can we use?', a: 'Works on any desktop, laptop, tablet, or mobile browser — including touch-friendly KDS and Waiter screens.' },
              ...(moreHelp ? [
                { q: 'Can I manage multiple branches?', a: 'Yes, Smooth and Booster plans support multiple branches with separate floors, menus, and staff permissions.' },
                { q: 'How do table QR codes work?', a: 'Generate unique QR codes per table from Owner Portal. Guests scan to view the menu and place orders directly to your KDS.' },
                { q: 'Do you prevent double-bookings?', a: 'Yes, our atomic BookingSlot lock and 10-minute hold expiry ensure two guests can never book the same table at the same time.' },
                { q: 'Can I export reports and invoices?', a: 'Yes, you can export bookings, sales reports, and GST invoices in CSV, Word, or PDF format.' },
              ] : []),
            ].map((item, i) => (
              <div key={item.q} className="py-4">
                <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex justify-between items-center text-left text-sm font-semibold">
                  <span>{item.q}</span>
                  <svg className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${openFaq === i ? 'rotate-180 text-sky-600' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                {openFaq === i && <p className="mt-2 text-xs opacity-75 leading-relaxed">{item.a}</p>}
              </div>
            ))}
          </div>
          <div>
            <button
              type="button"
              onClick={() => setMoreHelp(!moreHelp)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition ${dark ? 'border-slate-700 hover:bg-slate-900' : 'border-sky-200 bg-white hover:bg-sky-50 text-slate-700'}`}
            >
              <span>{moreHelp ? 'Show less' : 'More help'}</span>
              <svg className={`w-3.5 h-3.5 transition-transform ${moreHelp ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          </div>
          <p className="text-xs opacity-65">Still need help? <button type="button" onClick={() => notify('Support: support@apnarestaurant.in')} className="text-sky-600 font-semibold hover:underline">Write to us</button> and include your restaurant name.</p>
        </section>

        <section id="demo" className="scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-6 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">• Book a demo</span>
              <h2 className="text-4xl sm:text-5xl font-bold tracking-normal leading-[1.28]">
                See your whole restaurant in one{' '}
                <span className="relative inline-block">
                  <span className="relative z-10">live demo</span>
                  <span className="absolute left-0 right-0 bottom-0.5 h-4 bg-[#FDE08D] -z-0 rounded-sm" />
                </span>
              </h2>
              <p className="text-sm opacity-75 max-w-lg leading-relaxed">
                A product expert walks you through floors, reservations, QR ordering, KDS and billing, tailored to your restaurant.
              </p>
              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3z" /></svg>
                  </div>
                  <div>
                    <div className="text-sm font-bold">Video, phone or on-site</div>
                    <div className="text-xs opacity-70">Meet on Google Meet, take a call, or have us visit (Ahmedabad only).</div>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M9 12l2 2 4-4" /></svg>
                  </div>
                  <div>
                    <div className="text-sm font-bold">Tailored to your restaurant</div>
                    <div className="text-xs opacity-70">Tell us about your setup and we focus on what matters to you.</div>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                  </div>
                  <div>
                    <div className="text-sm font-bold">Times shown in IST</div>
                    <div className="text-xs opacity-70">Pick a slot that fits around your service hours.</div>
                  </div>
                </div>
              </div>
            </div>

            <div className={`lg:col-span-6 p-6 rounded-3xl border shadow-sm space-y-5 ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-sky-100'}`}>
              <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-slate-100">
                {[
                  [1, 'Date and time'],
                  [2, 'Details'],
                  [3, 'Done'],
                ].map(([num, label], idx) => {
                  const active = (demoBooked ? 3 : demoStep) === num;
                  const done = (demoBooked ? 3 : demoStep) > num;
                  return (
                    <React.Fragment key={num}>
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${active ? 'bg-sky-600 text-white' : done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {done ? '✓' : num}
                        </span>
                        <span className={active ? (dark ? 'text-white' : 'text-slate-900') : 'opacity-60'}>{label}</span>
                      </div>
                      {idx < 2 && <div className="flex-1 h-px bg-slate-200 mx-2" />}
                    </React.Fragment>
                  );
                })}
              </div>

              {demoBooked || demoStep === 3 ? (
                <div className="py-4 text-center space-y-5">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-xl font-bold">✓</div>
                  <div>
                    <h3 className="text-xl font-bold">Demo booked</h3>
                    <p className="text-xs opacity-65 mt-1">Confirmation sent to {demoForm.email || 'your email'} and WhatsApp.</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left bg-sky-50 border border-sky-100 rounded-2xl p-4 text-xs text-slate-900">
                    <div><span className="text-slate-400 block">When</span><strong>{demoDate}, {demoTime}</strong></div>
                    <div><span className="text-slate-400 block">Format</span><strong>{demoFormat}</strong></div>
                    <div><span className="text-slate-400 block">Presenter</span><strong>Ananya Mehta</strong></div>
                    <div><span className="text-slate-400 block">Booking ID</span><strong>#DM-20481</strong></div>
                  </div>
                  <div className="flex justify-center gap-3 pt-1">
                    <button type="button" onClick={() => notify('Calendar invite downloaded!')} className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold">Add to calendar</button>
                    <button type="button" onClick={() => { setDemoBooked(false); setDemoStep(1); }} className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50">Book another</button>
                  </div>
                </div>
              ) : demoStep === 1 ? (
                <div className="space-y-4">
                  <h3 className="font-bold text-lg">Pick a date and time</h3>
                  <div>
                    <div className="text-xs font-medium opacity-60 mb-2">Date</div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[
                        ['Wed', '16', 'Dec'],
                        ['Thu', '17', 'Dec'],
                        ['Fri', '18', 'Dec'],
                        ['Sat', '19', 'Dec'],
                        ['Sun', '20', 'Dec'],
                        ['Mon', '21', 'Dec'],
                      ].map(([day, num, mon]) => {
                        const val = `${num} ${mon}`;
                        const active = demoDate === val;
                        return (
                          <button key={val} type="button" onClick={() => setDemoDate(val)} className={`py-2 px-1 rounded-xl border text-center transition ${active ? 'border-sky-600 bg-sky-50 text-sky-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                            <div className="text-[10px] opacity-60">{day}</div>
                            <div className="text-sm font-bold leading-tight">{num}</div>
                            <div className="text-[10px] opacity-60">{mon}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium opacity-60 mb-2">Available times (IST)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {['10:00 AM', '11:30 AM', '12:30 PM', '2:00 PM', '3:30 PM', '4:15 PM', '5:00 PM', '6:30 PM'].map((tm) => {
                        const bookedSlot = tm === '12:30 PM';
                        return (
                          <button
                            key={tm}
                            type="button"
                            disabled={bookedSlot}
                            onClick={() => setDemoTime(tm)}
                            className={`py-2 rounded-xl border text-xs font-medium transition ${bookedSlot ? 'border-stone-200 bg-[#F3EFE6] text-slate-400 line-through cursor-not-allowed' : demoTime === tm ? 'border-sky-700 bg-[#0277BD] text-white' : 'border-slate-200 hover:bg-slate-50'}`}
                          >
                            {tm}
                          </button>
                        );
                      })}
                    </div>
                    <div className="text-[11px] opacity-55 mt-1.5">Struck-through times are already booked.</div>
                  </div>
                  <div className="flex gap-3 pt-1">
                    <button type="button" onClick={() => setDemoStep(2)} className="flex-1 py-3 bg-[#0277BD] hover:bg-sky-800 text-white rounded-full text-xs font-semibold transition">
                      Continue →
                    </button>
                    <Link to="/contact" className={`flex-1 py-3 rounded-full border text-center text-xs font-semibold transition ${dark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                      Send us a message
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); setDemoBooked(true); setDemoStep(3); }} className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg">Your details</h3>
                    <button type="button" onClick={() => setDemoStep(1)} className="text-xs font-semibold text-sky-600 hover:underline">← Back</button>
                  </div>
                  <div>
                    <label className="block text-xs font-medium opacity-70 mb-1">Full name <span className="text-rose-500">*</span></label>
                    <input required value={demoForm.name} onChange={(e) => setDemoForm({ ...demoForm, name: e.target.value })} placeholder="Full name" className="w-full px-3.5 py-2 border rounded-xl text-sm text-slate-900" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium opacity-70 mb-1">Phone <span className="text-rose-500">*</span></label>
                      <input required type="tel" inputMode="numeric" maxLength={10} value={demoForm.phone} onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="10 digits" className="w-full px-3.5 py-2 border rounded-xl text-sm text-slate-900" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium opacity-70 mb-1">No. of branches</label>
                      <input value={demoForm.branches} onChange={(e) => setDemoForm({ ...demoForm, branches: e.target.value })} placeholder="e.g. 2" className="w-full px-3.5 py-2 border rounded-xl text-sm text-slate-900" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium opacity-70 mb-1">Work email <span className="text-rose-500">*</span></label>
                    <input required type="email" value={demoForm.email} onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })} placeholder="you@restaurant.com" className="w-full px-3.5 py-2 border rounded-xl text-sm text-slate-900" />
                  </div>
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-slate-900">
                    <div className="text-[10px] font-bold uppercase text-sky-700">Your Booking</div>
                    <div className="font-semibold mt-0.5">{demoDate} at {demoTime} • {demoFormat}</div>
                  </div>
                  <button className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-full text-xs font-semibold transition">
                    Book demo
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
      <footer className={`border-t mt-4 ${dark ? 'border-slate-800 bg-slate-950 text-slate-300' : 'border-slate-200/80 bg-[#FDFBF7] text-slate-600'}`}>
        <div className="max-w-7xl mx-auto px-6 py-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 text-xs">
            <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-3">
              <div className="flex items-center gap-2.5 font-bold text-sm">
                <span className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {brandName.charAt(0).toUpperCase()}
                </span>
                <span className={dark ? 'text-white' : 'text-slate-900'}>
                  {brandName === 'Apna Restaurant' ? <>Apna <span className="text-sky-600">Restaurant</span></> : brandName}
                </span>
              </div>
              <p className="opacity-75 leading-relaxed">
                Tables, bookings, kitchen and billing for restaurants in India, in one place.
              </p>
              <div className="opacity-65 font-medium">Made in India</div>
            </div>

            <div className="space-y-2.5">
              <div className={`font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Product</div>
              <ul className="space-y-2 opacity-80">
                <li><a href="#" className="hover:text-sky-600 transition">Home</a></li>
                <li><a href="#features" className="hover:text-sky-600 transition">Features</a></li>
                <li><a href="#pricing" className="hover:text-sky-600 transition">Pricing</a></li>
                <li><a href="#download" className="hover:text-sky-600 transition">Download apps</a></li>
                <li><a href="#faq" className="hover:text-sky-600 transition">Help and FAQ</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className={`font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Company</div>
              <ul className="space-y-2 opacity-80">
                <li><a href="#about" className="hover:text-sky-600 transition">About us</a></li>
                <li><button type="button" onClick={() => notify('Support: support@apnarestaurant.in')} className="hover:text-sky-600 transition">Contact</button></li>
                <li><a href="#demo" className="hover:text-sky-600 transition">Book a demo</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className={`font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Policies</div>
              <ul className="space-y-2 opacity-80">
                <li><Link to="/terms" className="hover:text-sky-600 transition">Terms and conditions</Link></li>
                <li><Link to="/privacy" className="hover:text-sky-600 transition">Privacy policy</Link></li>
                <li><Link to="/refund" className="hover:text-sky-600 transition">Refund and cancellation</Link></li>
                <li><Link to="/service-delivery" className="hover:text-sky-600 transition">Service delivery</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className={`font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Get in touch</div>
              <ul className="space-y-2 opacity-80">
                <li><a href="mailto:support@apnarestaurant.in" className="hover:text-sky-600 transition">support@apnarestaurant.in</a></li>
                <li><Link to="/feedback" className="hover:text-sky-600 transition">Feedback</Link></li>
              </ul>
            </div>
          </div>

          <div className={`pt-4 border-t text-xs opacity-60 ${dark ? 'border-slate-800' : 'border-slate-200/80'}`}>
            © 2026 {brandName}
          </div>
        </div>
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

function BookDemoPage() {
  const [date, setDate] = useState('16 Dec');
  const [time, setTime] = useState('11:30 AM');
  const [format, setFormat] = useState('Video call');
  const [form, setForm] = useState({ name: '', phone: '', branches: '', email: '' });
  const [booked, setBooked] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setBooked(true);
  };

  return (
    <div className="min-h-screen bg-[#F1F9FE] text-slate-900 pb-16">
      <header className="h-16 border-b border-sky-200/80 bg-[#F1F9FE]/90 backdrop-blur-md px-6 flex items-center sticky top-0 z-20">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          <Link to="/" className="font-bold text-lg">Apna <span className="text-sky-600">Restaurant</span></Link>
          <div className="flex items-center gap-2.5">
            <Link to="/login" className="px-4 py-2 rounded-xl border border-sky-200 bg-white text-xs font-semibold">Sign in</Link>
            <Link to="/signup" className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">Start free trial</Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pt-12 space-y-10">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-sky-100 text-sky-700 text-xs font-semibold">• Book Demo</span>
          <h1 className="text-4xl font-bold tracking-tight">See Apna Restaurant in action</h1>
          <p className="text-sm text-slate-500">A product expert will walk you through floors, reservations, QR ordering, KDS and billing, tailored to your restaurant.</p>
          <div className="flex justify-center gap-4 text-xs text-slate-500 pt-1">
            <span>✓ No credit card</span><span>✓ Reschedule anytime</span><span>✓ Hindi & English</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[['1', 'Pick a slot', 'Choose a date and time that suits you.'], ['2', 'Tell us about you', 'Restaurant size and what you need.'], ['3', 'Get your live demo', 'Link arrives by email & WhatsApp.']].map(([n, t, d]) => (
            <div key={n} className="bg-white p-4 rounded-2xl border border-sky-100 flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 font-bold flex items-center justify-center shrink-0">{n}</span>
              <div><div className="font-bold text-slate-900">{t}</div><div className="text-slate-400">{d}</div></div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-sky-100 shadow-sm space-y-5">
            <h2 className="font-bold text-base">Choose date & time</h2>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {['16 Dec', '17 Dec', '18 Dec', '19 Dec', '20 Dec', '21 Dec'].map((d) => (
                <button key={d} type="button" onClick={() => setDate(d)} className={`p-2.5 rounded-xl border text-center text-xs font-semibold transition ${date === d ? 'border-sky-600 bg-sky-50 text-sky-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                  {d}
                </button>
              ))}
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2">Available times (IST)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['10:00 AM', '11:30 AM', '12:30 PM', '2:00 PM', '3:30 PM', '4:15 PM', '5:00 PM', '6:30 PM'].map((tm) => (
                  <button key={tm} type="button" onClick={() => setTime(tm)} className={`py-2 rounded-xl border text-xs font-medium transition ${time === tm ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-200 hover:bg-slate-50'}`}>
                    {tm}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2">Demo format</div>
              <div className="grid grid-cols-3 gap-2.5">
                {[['Video call', 'Google Meet'], ['Phone call', 'We call you'], ['On-site', 'Ahmedabad only']].map(([f, sub]) => (
                  <button key={f} type="button" onClick={() => setFormat(f)} className={`p-3 rounded-xl border text-left transition ${format === f ? 'border-sky-600 bg-sky-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <div className="text-xs font-bold text-slate-900">{f}</div>
                    <div className="text-[11px] text-slate-400">{sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={submit} className="lg:col-span-2 bg-white p-6 rounded-2xl border border-sky-100 shadow-sm space-y-3.5">
            <h2 className="font-bold text-base">Your details</h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full name <span className="text-rose-500">*</span></label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="w-full px-3.5 py-2 border rounded-xl text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone <span className="text-rose-500">*</span></label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10 digits" className="w-full px-3.5 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">No. of branches</label>
                <input value={form.branches} onChange={(e) => setForm({ ...form, branches: e.target.value })} placeholder="e.g. 2" className="w-full px-3.5 py-2 border rounded-xl text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Work email <span className="text-rose-500">*</span></label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@restaurant.com" className="w-full px-3.5 py-2 border rounded-xl text-sm" />
            </div>
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs">
              <div className="text-[10px] font-bold uppercase text-sky-700">Your Booking</div>
              <div className="font-semibold text-slate-800 mt-0.5">{date} at {time} • {format}</div>
            </div>
            <button className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold">
              {booked ? 'Demo Booked ✓' : 'Book demo'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<OwnerLanding />} />
        <Route path="/download" element={<Navigate to="/#download" replace />} />
        <Route path="/login" element={<OwnerLogin />} />
        <Route path="/signup" element={<OwnerSignup />} />
        <Route path="/book-demo" element={<BookDemoPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<PoliciesPage initialTab="terms" />} />
        <Route path="/privacy" element={<PoliciesPage initialTab="privacy" />} />
        <Route path="/refund" element={<PoliciesPage initialTab="refund" />} />
        <Route path="/service-delivery" element={<PoliciesPage initialTab="delivery" />} />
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
          <Route path="customers" element={<CustomersPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="suppliers" element={<SuppliersPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="offers" element={<OffersPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="delivery" element={<DeliveryPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="table-board" element={<TableBoard />} />
          <Route path="operations" element={<OwnerDashboard />} />
          <Route path="*" element={<Navigate to="/owner" replace />} />
        </Route>
        <Route path="/staff/host" element={<OwnerProvider><TableBoard /></OwnerProvider>} />
        <Route path="/staff/manager" element={<OwnerProvider><TableBoard /></OwnerProvider>} />
        <Route path="/staff/waiter" element={<OwnerProvider><OrdersPage /></OwnerProvider>} />
        <Route path="/staff/kds" element={<OwnerProvider><KdsPage /></OwnerProvider>} />
        <Route path="/staff/cashier" element={<OwnerProvider><BillingPage /></OwnerProvider>} />
      </Routes>
    </BrowserRouter>
  );
}
