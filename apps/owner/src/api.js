import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export const OwnerContext = createContext(null);

export function useOwner() {
  return useContext(OwnerContext);
}

export function formatRupees(paise = 0) {
  const num = Math.round(Number(paise || 0) / 100);
  return `₹${num.toLocaleString('en-IN')}`;
}

export async function apiFetch(url, options = {}) {
  const restId = localStorage.getItem('rms_restaurant_id');
  const isForm = options.body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(restId ? { 'x-restaurant-id': restId } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(url, { ...options, credentials: 'include', headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && window.location.pathname.startsWith('/owner')) {
      localStorage.removeItem('rms_restaurant_id');
      window.location.replace('/login');
    }
    const errMsg = typeof data.error === 'string' ? data.error : data.message || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data;
}

export function exportCsv(filename, headers, rows) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function OwnerProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('OWNER');
  const [restaurant, setRestaurant] = useState(null);
  const [completion, setCompletion] = useState(null);
  const [branches, setBranches] = useState([]);
  const [activeBranchId, setActiveBranchId] = useState('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 2800);
  }, []);

  const refreshContext = useCallback(async () => {
    try {
      const me = await apiFetch('/api/v1/auth/me');
      setUser(me.user);
      setRole(me.role || 'OWNER');
      const mine = await apiFetch('/api/v1/tenants/mine').catch(() => ({ restaurants: [] }));
      const rest = mine.restaurants?.[0] || null;
      if (rest?._id) localStorage.setItem('rms_restaurant_id', rest._id);
      setRestaurant(rest);
      setCompletion(mine.completion || null);

      const br = await apiFetch('/api/v1/branches').catch(() => ({ branches: [] }));
      setBranches(br.branches || []);

      const notes = await apiFetch('/api/v1/crm/notifications').catch(() => ({ unreadCount: 0 }));
      setUnreadCount(notes.unreadCount || 0);
    } catch {
      // Auth redirect handled by individual views / login
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContext();
  }, [refreshContext]);

  return React.createElement(
    OwnerContext.Provider,
    {
      value: {
        user,
        role,
        restaurant,
        completion,
        branches,
        activeBranchId,
        setActiveBranchId,
        unreadCount,
        setUnreadCount,
        loading,
        refreshContext,
        notify,
      },
    },
    children,
    toast &&
      React.createElement(
        'div',
        {
          className: `fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl border ${
            toast.tone === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-slate-900 text-white border-slate-800'
          }`,
        },
        toast.message
      )
  );
}
