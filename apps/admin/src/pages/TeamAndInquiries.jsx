import React, { useEffect, useMemo, useState } from 'react';
import { adminFetch } from '../api';
import { AdminDatePicker, AdminModal, EmptyState, ExportDropdown, FilterBar, PageHeader, PaginationBar, StatusBadge, SummaryRow, ToastBanner } from '../components/AdminUI';

const TEAM_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT_MANAGER', 'SUPPORT_AGENT', 'FINANCE_MANAGER', 'TECH_MANAGER', 'SALES_MANAGER'];
const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SUPPORT_MANAGER: 'Support',
  SUPPORT_AGENT: 'Support Agent',
  FINANCE_MANAGER: 'Finance',
  TECH_MANAGER: 'Tech',
  SALES_MANAGER: 'Sales',
};
const ROLE_ACCESS_MAP = {
  SUPER_ADMIN: ['Full Access (All 12 Modules)'],
  ADMIN: ['Restaurants', 'Trials', 'Payments', 'Plans', 'Support', 'Team', 'Contact', 'Feedback'],
  SUPPORT_MANAGER: ['Overview', 'Restaurants', 'Support', 'Contact', 'Feedback'],
  SUPPORT_AGENT: ['Overview', 'Support', 'Contact', 'Feedback'],
  FINANCE_MANAGER: ['Overview', 'Payments', 'Plans', 'Trials', 'Audit Log'],
  TECH_MANAGER: ['Overview', 'Integrations', 'Apps', 'Audit Log', 'Settings'],
  SALES_MANAGER: ['Overview', 'Restaurants', 'Trials', 'Plans', 'Contact'],
};

function formatSignIn(u) {
  const status = u.status || (u.isActive === false ? 'Archived' : 'Active');
  if (status === 'Invited') {
    const dt = new Date(u.invitedAt || u.createdAt || Date.now());
    return `Invited ${dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
  }
  const dt = new Date(u.lastLoginAt || u.createdAt || Date.now());
  const now = new Date();
  const isToday = dt.toDateString() === now.toDateString();
  const timeStr = dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  if (isToday) return `Today, ${timeStr}`;
  return `${dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${timeStr}`;
}

export function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [twoStepMenuOpen, setTwoStepMenuOpen] = useState(false);
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneCode, setPhoneCode] = useState('IN +91');
  const [photoPreview, setPhotoPreview] = useState('');
  const [designation, setDesignation] = useState('');
  const [twoStepMethod, setTwoStepMethod] = useState('Email');
  const [editing, setEditing] = useState(null);
  const [infoTarget, setInfoTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', department: 'Operations', role: 'SUPPORT_MANAGER', twoFactorMethod: 'Email', mfaEnabled: true });

  const load = async () => {
    try {
      const res = await adminFetch('/admin/users');
      setUsers(res.users || []);
      setLogs(res.recentLogs || []);
      if (infoTarget) {
        const fresh = (res.users || []).find((u) => u._id === infoTarget._id);
        if (fresh) setInfoTarget(fresh);
      }
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, []);

  const activeList = useMemo(() => users.filter((u) => !(u.isArchived ?? (u.isActive === false))), [users]);
  const archivedList = useMemo(() => users.filter((u) => Boolean(u.isArchived ?? (u.isActive === false))), [users]);
  const list = showArchived ? archivedList : activeList;
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const paged = list.slice((page - 1) * pageSize, page * pageSize);

  const createMember = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/users', { method: 'POST', body: JSON.stringify(form) });
      setCreateOpen(false);
      setForm({ name: '', email: '', phone: '', department: 'Operations', role: 'SUPPORT_MANAGER', twoFactorMethod: 'Email', mfaEnabled: true });
      setToast({ text: 'Team member invited & RBAC role assigned.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const patchMember = async (id, body, msg) => {
    try {
      await adminFetch(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setToast({ text: msg });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const resendInvite = async (u) => {
    try {
      await adminFetch(`/admin/users/${u._id}/resend-invite`, { method: 'POST' });
      setToast({ text: `Invitation resent to ${u.email}.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const resetPwd = (u) => {
    const pwd = window.prompt(`Enter new temporary password for ${u.name}:`, 'Admin@2026');
    if (!pwd) return;
    patchMember(u._id, { resetPassword: pwd }, `Password reset for ${u.name}.`);
  };

  const assignTask = (u) => {
    const title = window.prompt(`Assign task to ${u.name}:`);
    if (!title) return;
    patchMember(u._id, { addTask: { title } }, `Task assigned to ${u.name}.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">{showArchived ? 'Archived team members' : 'Platform team'}</h1>
        {showArchived && (
          <button type="button" onClick={() => { setShowArchived(false); setPage(1); }} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50">
            ← Back to active team
          </button>
        )}
      </div>

      <ToastBanner toast={toast} onClear={() => setToast(null)} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 text-left text-xs text-slate-500 font-medium">
              <tr>
                <th className="py-3.5 px-5">Member</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">2-step</th>
                <th className="py-3.5 px-4">Last sign-in</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-xs text-slate-400">No {showArchived ? 'archived' : 'active'} team members found.</td></tr>
              ) : paged.map((u, idx) => {
                const initials = (u.name || 'U').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
                const isSuper = u.role === 'SUPER_ADMIN';
                const status = showArchived ? 'Archived' : (u.status || 'Active');
                const roleLabel = ROLE_LABELS[u.role] || u.role;
                return (
                  <tr key={u._id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 text-xs sm:text-sm truncate">{u.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-semibold ${
                        isSuper ? 'bg-slate-900 text-white' : 'bg-indigo-50 text-indigo-600'
                      }`}>
                        {roleLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 font-medium">
                      <span>{u.twoFactorMethod || 'Email'}</span>
                      {u.hasBackupCodes === false && (
                        <span className="text-amber-700 font-normal"> · no backup codes yet</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">{formatSignIn(u)}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">{status}</td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {showArchived ? (
                          <button
                            type="button"
                            onClick={() => patchMember(u._id, { isArchived: false, status: 'Active', isActive: true }, `Restored ${u.name}`)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            Restore
                          </button>
                        ) : (
                          <>
                            {status === 'Invited' ? (
                              <button
                                type="button"
                                onClick={() => resendInvite(u)}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                              >
                                Resend invite
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEditing(u)}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                              >
                                Edit
                              </button>
                            )}
                            {!(isSuper && idx === 0 && page === 1) && (
                              <button
                                type="button"
                                onClick={() => patchMember(u._id, { isArchived: true, status: 'Archived', isActive: false }, `Archived ${u.name}`)}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                              >
                                Archive
                              </button>
                            )}
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setInfoTarget(u)}
                          title="Member details & RBAC"
                          className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center text-xs font-bold"
                        >
                          i
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Centered Pagination matching reference screenshot */}
        <div className="py-3.5 border-t border-slate-100 flex items-center justify-center gap-1.5">
          <button type="button" disabled={page <= 1} onClick={() => setPage(1)} className="w-7 h-7 rounded-lg border border-slate-200 text-xs text-slate-500 disabled:opacity-40 flex items-center justify-center">«</button>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="w-7 h-7 rounded-lg border border-slate-200 text-xs text-slate-500 disabled:opacity-40 flex items-center justify-center">‹</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n)}
              className={`w-7 h-7 rounded-lg text-xs font-semibold flex items-center justify-center ${
                page === n ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {n}
            </button>
          ))}
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="w-7 h-7 rounded-lg border border-slate-200 text-xs text-slate-500 disabled:opacity-40 flex items-center justify-center">›</button>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage(totalPages)} className="w-7 h-7 rounded-lg border border-slate-200 text-xs text-slate-500 disabled:opacity-40 flex items-center justify-center">»</button>
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
        >
          + Add team member
        </button>
        <button
          type="button"
          onClick={() => { setShowArchived((v) => !v); setPage(1); }}
          className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
            showArchived ? 'bg-slate-100 border-slate-300 text-slate-900' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
          }`}
        >
          <svg className="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
          </svg>
          <span>Archived members ({archivedList.length})</span>
        </button>
      </div>

      {/* Add Team Member Right Drawer */}
      {createOpen && (
        <div className="fixed inset-0 !mt-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm" onClick={() => setCreateOpen(false)}>
          <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Add team member</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                form.name = `${firstName} ${lastName}`.trim();
                form.phone = `${phoneCode.split(' ')[1] || '+91'} ${form.phone}`.trim();
                form.department = designation || form.department;
                form.twoFactorMethod = twoStepMethod;
                createMember(e);
              }}
              className="flex-1 overflow-y-auto p-6 space-y-4 text-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Profile photo</label>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden text-slate-400">
                    {photoPreview ? <img src={photoPreview} alt="Avatar" className="w-full h-full object-cover" /> : (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" /><circle cx="12" cy="13" r="4" /></svg>
                    )}
                  </div>
                  <label className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    Upload photo
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhotoPreview(URL.createObjectURL(f)); }} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First name <span className="text-rose-500">*</span></label>
                  <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last name <span className="text-rose-500">*</span></label>
                  <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work email <span className="text-rose-500">*</span></label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone number <span className="text-rose-500">*</span></label>
                <div className="flex gap-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => { setPhoneMenuOpen((o) => !o); setRoleMenuOpen(false); setTwoStepMenuOpen(false); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs font-medium text-slate-700 flex items-center gap-2 hover:border-slate-300 transition whitespace-nowrap"
                    >
                      <span>{phoneCode}</span>
                      <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${phoneMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                    </button>
                    {phoneMenuOpen && (
                      <div className="absolute left-0 mt-1.5 w-32 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-20">
                        {['IN +91', 'US +1', 'UK +44', 'AE +971'].map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => { setPhoneCode(code); setPhoneMenuOpen(false); }}
                            className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition ${
                              phoneCode === code ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{code}</span>
                            {phoneCode === code && <span className="text-indigo-600 font-bold">✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input required placeholder="98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="flex-1 px-3 py-2 border border-slate-200 rounded-xl" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Role <span className="text-rose-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => { setRoleMenuOpen((o) => !o); setTwoStepMenuOpen(false); }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-left flex items-center justify-between text-xs font-medium text-slate-800 hover:border-slate-300 transition"
                  >
                    <span className="truncate">{ROLE_LABELS[form.role] || form.role}</span>
                    <svg className={`w-4 h-4 text-slate-400 transition-transform ${roleMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  {roleMenuOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-20 max-h-52 overflow-y-auto">
                      {TEAM_ROLES.map((r) => {
                        const selected = form.role === r;
                        return (
                          <button
                            key={r}
                            type="button"
                            onClick={() => { setForm({ ...form, role: r }); setRoleMenuOpen(false); }}
                            className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition ${
                              selected ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{ROLE_LABELS[r] || r}</span>
                            {selected && <span className="text-indigo-600 font-bold">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">2-step method <span className="text-rose-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => { setTwoStepMenuOpen((o) => !o); setRoleMenuOpen(false); }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-left flex items-center justify-between text-xs font-medium text-slate-800 hover:border-slate-300 transition"
                  >
                    <span>{twoStepMethod}</span>
                    <svg className={`w-4 h-4 text-slate-400 transition-transform ${twoStepMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  {twoStepMenuOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-20">
                      {['Email', 'Authenticator App', 'SMS'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => { setTwoStepMethod(m); setTwoStepMenuOpen(false); }}
                          className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition ${
                            twoStepMethod === m ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{m}</span>
                          {twoStepMethod === m && <span className="text-indigo-600 font-bold">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation / Job title</label>
                <input placeholder="e.g. Support Lead" value={designation} onChange={(e) => setDesignation(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Send invite</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Team Member Modal */}
      <AdminModal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit ${editing?.name || ''}`}>
        {editing && (
          <form onSubmit={(e) => { e.preventDefault(); patchMember(editing._id, { name: editing.name, phone: editing.phone, department: editing.department, role: editing.role, twoFactorMethod: editing.twoFactorMethod }, 'Member updated'); setEditing(null); }} className="space-y-3 text-sm">
            <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <input value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Phone" />
              <input value={editing.department || ''} onChange={(e) => setEditing({ ...editing, department: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Department" />
              <select value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
                {TEAM_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>)}
              </select>
              <select value={editing.twoFactorMethod || 'Email'} onChange={(e) => setEditing({ ...editing, twoFactorMethod: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Email">Email 2-step</option>
                <option value="Authenticator">Authenticator App</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Save</button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Member Details, RBAC Permissions & Security Modal (i icon) */}
      <AdminModal open={Boolean(infoTarget)} onClose={() => setInfoTarget(null)} title={infoTarget?.name || 'Member Details'} subtitle={`${infoTarget?.email || ''} • ${infoTarget?.department || 'Operations'}`} maxWidth="max-w-xl">
        {infoTarget && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900">Role & Permissions ({ROLE_LABELS[infoTarget.role] || infoTarget.role})</div>
              <div className="flex flex-wrap gap-1.5">
                {(ROLE_ACCESS_MAP[infoTarget.role] || []).map((p) => (
                  <span key={p} className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold">{p}</span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Attendance</label>
                <select value={infoTarget.attendanceStatus || 'Present'} onChange={(e) => patchMember(infoTarget._id, { attendanceStatus: e.target.value }, 'Attendance updated')} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold">
                  {['Present', 'Remote', 'On Leave', 'Offline'].map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Security Actions</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => resetPwd(infoTarget)} className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold hover:bg-slate-50">Reset Pwd</button>
                  <button type="button" onClick={() => assignTask(infoTarget)} className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold hover:bg-slate-50">+ Task</button>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-3 space-y-1.5 max-h-40 overflow-y-auto">
              <div className="font-bold text-slate-800">Recent Platform Activity</div>
              {logs.filter((l) => l.actorName === infoTarget.name).slice(0, 5).map((l) => (
                <div key={l._id} className="flex justify-between text-[11px] text-slate-600 py-1 border-b border-slate-100 last:border-none">
                  <span>{l.description || l.action}</span>
                  <span className="text-slate-400">{new Date(l.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
              {logs.filter((l) => l.actorName === infoTarget.name).length === 0 && (
                <div className="text-slate-400">No recent team activity logged yet.</div>
              )}
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

export function AdminContact() {
  const [contacts, setContacts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [toast, setToast] = useState(null);

  const load = async () => {
    const qs = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
    try {
      const res = await adminFetch(`/admin/contact${qs}`);
      setContacts(res.contacts || []);
      if (selected) {
        const fresh = (res.contacts || []).find((c) => c._id === selected._id);
        if (fresh) setSelected(fresh);
      }
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return contacts;
    return contacts.filter((c) => [c.name, c.email, c.restaurantName, c.subject, c.message].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [contacts, search]);
  const paged = filtered.slice((page - 1) * 8, page * 8);

  const patchContact = async (id, body, msg) => {
    try {
      await adminFetch(`/admin/contact/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setToast({ text: msg });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Contact Us Inquiries"
        subtitle="Inbound website leads, enterprise inquiries, follow-ups, and email responses."
        actions={
          <ExportDropdown
            baseName="contact-inquiries"
            title="Contact Us Inquiries"
            headers={['Name', 'Email', 'Phone', 'Restaurant', 'Subject', 'Status', 'Assignee']}
            rows={filtered.map((c) => [c.name, c.email, c.phone, c.restaurantName, c.subject, c.status, c.assignedTo])}
          />
        }
      />

      <ToastBanner toast={toast} onClear={() => setToast(null)} />
      <FilterBar search={search} onSearch={setSearch} placeholder="Search name, email, restaurant..." tabs={['All', 'New', 'Pending', 'In Progress', 'Responded', 'Closed']} activeTab={statusFilter} onTab={setStatusFilter} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {paged.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs text-slate-500 font-semibold">
              <tr>
                <th className="p-3.5">Lead</th>
                <th className="p-3.5">Subject & Message</th>
                <th className="p-3.5">Assigned To</th>
                <th className="p-3.5">Follow-up</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/60">
                  <td className="p-3.5 text-xs">
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    <div className="text-slate-500">{c.email}</div>
                    {c.restaurantName && <div className="text-slate-400">{c.restaurantName}</div>}
                  </td>
                  <td className="p-3.5 text-xs max-w-xs">
                    <div className="font-semibold text-slate-800">{c.subject}</div>
                    <div className="text-slate-500 truncate">{c.message}</div>
                  </td>
                  <td className="p-3.5 text-xs font-semibold">{c.assignedTo || 'Unassigned'}</td>
                  <td className="p-3.5 text-xs text-slate-500">{c.followUpDate || '—'}</td>
                  <td className="p-3.5"><StatusBadge status={c.status} /></td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button onClick={() => setSelected(c)} className="px-3 py-1 rounded-lg bg-orange-600 text-white text-xs font-semibold">View / Reply</button>
                      {c.status !== 'Closed' && <button onClick={() => patchContact(c._id, { status: 'Closed' }, 'Inquiry closed')} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold">Close</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PaginationBar page={page} totalPages={Math.max(1, Math.ceil(filtered.length / 8))} onPage={setPage} totalItems={filtered.length} />
      </div>

      <AdminModal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Inquiry from ${selected?.name || ''}`} subtitle={`${selected?.email || ''} • ${selected?.phone || ''}`}>
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-900">{selected.subject}</div>
              <div className="text-slate-700 mt-1">{selected.message}</div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select value={selected.status} onChange={(e) => patchContact(selected._id, { status: e.target.value }, 'Status updated')} className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-semibold">
                {['New', 'Pending', 'In Progress', 'Responded', 'Closed'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={selected.assignedTo} onChange={(e) => patchContact(selected._id, { assignedTo: e.target.value }, 'Assigned')} className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-semibold">
                {['Unassigned', 'Priya Support', 'Sales Team', 'Platform Ops'].map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <AdminDatePicker
                value={selected.followUpDate || ''}
                onChange={(val) => patchContact(selected._id, { followUpDate: val }, 'Follow-up scheduled')}
                placeholder="Follow-up date"
                placement="top"
              />
            </div>
            <div className="space-y-2">
              <textarea rows={2} placeholder="Write email reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              <div className="flex gap-2">
                <input placeholder="Internal note..." value={internalNote} onChange={(e) => setInternalNote(e.target.value)} className="flex-1 px-3 py-2 border border-slate-200 rounded-xl" />
                <button onClick={() => { if (internalNote.trim()) { patchContact(selected._id, { internalNote }, 'Note added'); setInternalNote(''); } }} className="px-3 py-2 rounded-xl border border-slate-200 font-semibold">Save Note</button>
                <button onClick={() => { if (replyText.trim()) { patchContact(selected._id, { replyText }, 'Reply logged & marked Responded'); setReplyText(''); } }} className="px-4 py-2 rounded-xl bg-orange-600 text-white font-semibold">Send Reply</button>
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

export function AdminFeedback() {
  const [items, setItems] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [replyItem, setReplyItem] = useState(null);
  const [replyText, setReplyText] = useState('');

  const load = async () => {
    const qs = catFilter !== 'All' ? `?category=${encodeURIComponent(catFilter)}` : '';
    try {
      const res = await adminFetch(`/admin/feedback${qs}`);
      setItems(res.feedback || []);
      setAnalytics(res.analytics || {});
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [catFilter]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return items;
    return items.filter((f) => [f.userName, f.restaurantName, f.comment, f.category].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [items, search]);

  const patch = async (id, body, msg) => {
    try {
      await adminFetch(`/admin/feedback/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setToast({ text: msg });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const convertToTicket = async (id) => {
    try {
      const res = await adminFetch(`/admin/feedback/${id}/convert-ticket`, { method: 'POST' });
      setToast({ text: `Converted feedback into Support Ticket ${res.ticket?.ticketNumber}.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader title="Platform Feedback & Sentiment" subtitle="Track ratings, feature requests, bug reports, and convert actionable feedback into support tickets." />
      <ToastBanner toast={toast} onClear={() => setToast(null)} />

      <SummaryRow cards={[
        { label: 'Total Feedback', value: analytics.total ?? items.length },
        { label: 'Average Rating', value: `★ ${analytics.avgRating ?? 4.5}`, color: 'text-amber-600' },
        { label: 'Positive %', value: `${analytics.positivePct ?? 0}%`, color: 'text-emerald-600' },
        { label: 'Negative / Bugs %', value: `${analytics.negativePct ?? 0}%`, color: 'text-red-600' },
        { label: 'Feature Requests', value: analytics.featureCount ?? 0, color: 'text-orange-600' },
      ]} />

      <FilterBar search={search} onSearch={setSearch} placeholder="Search owner, restaurant, comment..." tabs={['All', 'Positive', 'Negative', 'Bug Report', 'Feature Request', 'Improvement']} activeTab={catFilter} onTab={setCatFilter} />

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
        {filtered.length === 0 ? <EmptyState /> : filtered.map((f) => (
          <div key={f._id} className="p-4 flex flex-wrap justify-between items-start gap-3 text-sm">
            <div className="space-y-1 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900">{f.restaurantName}</span>
                <span className="text-xs text-slate-500">({f.userName})</span>
                <span className="text-xs font-bold text-amber-600">★ {f.rating}/5</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-semibold text-slate-700">{f.category}</span>
                {f.convertedTicketId && <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-semibold">Ticket: {f.convertedTicketId}</span>}
              </div>
              <div className="text-xs text-slate-600">{f.comment}</div>
              {f.reply && <div className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg mt-1">Admin Reply: {f.reply}</div>}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={f.status} />
              <button onClick={() => { setReplyItem(f); setReplyText(f.reply || ''); }} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold">Reply</button>
              {!f.convertedTicketId && <button onClick={() => convertToTicket(f._id)} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold">→ Ticket</button>}
              {f.status !== 'Resolved' && <button onClick={() => patch(f._id, { status: 'Resolved' }, 'Marked Resolved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Resolve</button>}
              {f.status !== 'Archived' && <button onClick={() => patch(f._id, { status: 'Archived' }, 'Archived')} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-500">Archive</button>}
            </div>
          </div>
        ))}
      </div>

      <AdminModal open={Boolean(replyItem)} onClose={() => setReplyItem(null)} title={`Reply to ${replyItem?.restaurantName || ''}`}>
        {replyItem && (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">{replyItem.comment}</div>
            <textarea rows={3} placeholder="Write response..." value={replyText} onChange={(e) => setReplyText(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setReplyItem(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold">Cancel</button>
              <button onClick={() => { patch(replyItem._id, { reply: replyText, status: 'Reviewed' }, 'Reply saved & marked Reviewed'); setReplyItem(null); }} className="px-4 py-2 rounded-xl bg-orange-600 text-white font-semibold">Save Reply</button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
