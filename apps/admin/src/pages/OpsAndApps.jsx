import React, { useEffect, useMemo, useState } from 'react';
import { adminFetch, formatPaise } from '../api';
import { AdminDatePicker, AdminModal, EmptyState, ExportDropdown, FilterBar, PageHeader, PaginationBar, StatusBadge, SummaryRow, ToastBanner } from '../components/AdminUI';

export function AdminSupport() {
  const [tickets, setTickets] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [stats, setStats] = useState({});
  const [tab, setTab] = useState('Tickets');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [attachmentName, setAttachmentName] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({ restaurantName: '', ownerEmail: '', category: 'QR & Menu', subject: '', description: '', priority: 'Medium' });
  const [faqForm, setFaqForm] = useState({ category: 'General', question: '', answer: '', isSavedResponse: true });

  const load = async () => {
    const qs = new URLSearchParams();
    if (statusFilter !== 'All') qs.set('status', statusFilter);
    if (priorityFilter !== 'All') qs.set('priority', priorityFilter);
    try {
      const res = await adminFetch(`/admin/support?${qs.toString()}`);
      setTickets(res.tickets || []);
      setFaqs(res.faqs || []);
      setStats(res.stats || {});
      if (selected) {
        const fresh = (res.tickets || []).find((t) => t._id === selected._id);
        if (fresh) setSelected(fresh);
      }
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [statusFilter, priorityFilter]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return tickets;
    return tickets.filter((t) => [t.ticketNumber, t.subject, t.restaurantName, t.assignedAgent].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [tickets, search]);
  const paged = filtered.slice((page - 1) * 8, page * 8);

  const sendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await adminFetch(`/admin/support/${selected._id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text: replyText, isInternal, attachmentName }),
      });
      setReplyText('');
      setAttachmentName('');
      setToast({ text: isInternal ? 'Internal note saved.' : 'Reply sent & owner notified.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const patchTicket = async (id, body, msg) => {
    try {
      await adminFetch(`/admin/support/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setToast({ text: msg });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/support', { method: 'POST', body: JSON.stringify(form) });
      setCreateOpen(false);
      setForm({ restaurantName: '', ownerEmail: '', category: 'QR & Menu', subject: '', description: '', priority: 'Medium' });
      setToast({ text: 'Support ticket created.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const createFaq = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/support-faqs', { method: 'POST', body: JSON.stringify(faqForm) });
      setFaqOpen(false);
      setFaqForm({ category: 'General', question: '', answer: '', isSavedResponse: true });
      setToast({ text: 'Saved response / FAQ added.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Support Desk & SLA"
        subtitle="Manage restaurant tickets, internal escalation notes, SLA targets, and saved knowledge base replies."
        actions={
          <>
            <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs font-semibold">
              {['Tickets', 'FAQs & Replies'].map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 rounded-lg ${tab === t ? 'bg-orange-500 text-white' : 'text-slate-600'}`}>{t}</button>
              ))}
            </div>
            <button onClick={() => (tab === 'Tickets' ? setCreateOpen(true) : setFaqOpen(true))} className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">
              {tab === 'Tickets' ? '+ Create Ticket' : '+ Add FAQ / Macro'}
            </button>
          </>
        }
      />

      <ToastBanner toast={toast} onClear={() => setToast(null)} />
      <SummaryRow cards={[
        { label: 'Total Tickets', value: stats.total ?? tickets.length },
        { label: 'Open / Active', value: stats.open ?? 0, color: 'text-sky-600' },
        { label: 'High / Urgent', value: stats.highPriority ?? 0, color: 'text-red-600' },
        { label: 'Resolved / Closed', value: stats.resolved ?? 0, color: 'text-emerald-600' },
        { label: 'KB Articles', value: faqs.length },
        { label: 'SLA Target', value: '24h Avg' },
      ]} />

      {tab === 'Tickets' ? (
        <>
          <FilterBar search={search} onSearch={setSearch} placeholder="Search TKT ID, subject, restaurant..." tabs={['All', 'New', 'Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed']} activeTab={statusFilter} onTab={setStatusFilter}>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
              <option value="All">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </FilterBar>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            {paged.length === 0 ? <EmptyState /> : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs text-slate-500 font-semibold">
                  <tr>
                    <th className="p-3.5">Ticket</th>
                    <th className="p-3.5">Restaurant & Category</th>
                    <th className="p-3.5">Assignee</th>
                    <th className="p-3.5">Priority</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paged.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/60">
                      <td className="p-3.5">
                        <div className="font-mono text-xs font-bold text-slate-900">{t.ticketNumber}</div>
                        <div className="font-semibold text-slate-800">{t.subject}</div>
                      </td>
                      <td className="p-3.5 text-xs">
                        <div className="font-semibold">{t.restaurantName}</div>
                        <div className="text-slate-400">{t.category} • SLA {t.slaHours || 24}h</div>
                      </td>
                      <td className="p-3.5 text-xs font-semibold text-slate-700">{t.assignedAgent}</td>
                      <td className="p-3.5"><StatusBadge status={t.priority} /></td>
                      <td className="p-3.5"><StatusBadge status={t.status} /></td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => setSelected(t)} className="px-3 py-1 rounded-lg bg-orange-600 text-white text-xs font-semibold">Open Thread</button>
                          {t.status !== 'Resolved' && <button onClick={() => patchTicket(t._id, { status: 'Resolved' }, `${t.ticketNumber} resolved.`)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Resolve</button>}
                          {t.status === 'Resolved' && <button onClick={() => patchTicket(t._id, { status: 'Open' }, `${t.ticketNumber} reopened.`)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold">Reopen</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <PaginationBar page={page} totalPages={Math.max(1, Math.ceil(filtered.length / 8))} onPage={setPage} totalItems={filtered.length} />
          </div>
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
          {faqs.map((f) => (
            <div key={f._id} className="p-4 flex justify-between items-start gap-4 text-xs">
              <div>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-600">{f.category}</span>
                <div className="font-bold text-slate-900 text-sm mt-1">{f.question}</div>
                <div className="text-slate-600 mt-1">{f.answer}</div>
              </div>
              <button onClick={async () => { await adminFetch(`/admin/support-faqs/${f._id}`, { method: 'DELETE' }); load(); }} className="text-red-600 font-semibold hover:underline">Delete</button>
            </div>
          ))}
        </div>
      )}

      <AdminModal open={Boolean(selected)} onClose={() => setSelected(null)} title={`${selected?.ticketNumber || ''} — ${selected?.subject || ''}`} subtitle={`${selected?.restaurantName || ''} • SLA ${selected?.slaHours || 24}h`} maxWidth="max-w-3xl">
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select value={selected.status} onChange={(e) => patchTicket(selected._id, { status: e.target.value }, 'Status updated')} className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold">
                {['New', 'Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={selected.priority} onChange={(e) => patchTicket(selected._id, { priority: e.target.value }, 'Priority updated')} className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold">
                {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={selected.assignedAgent} onChange={(e) => patchTicket(selected._id, { assignedAgent: e.target.value }, 'Agent assigned')} className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold">
                {['Unassigned', 'Priya Support', 'Platform Ops', 'Technical Team', 'Finance Desk'].map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 max-h-60 overflow-y-auto">
              {(selected.messages || []).map((m, idx) => (
                <div key={idx} className={`p-2.5 rounded-xl border ${m.isInternal ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>{m.from}</span>
                    {m.createdAt && <span className="text-[10px] text-slate-400">{new Date(m.createdAt).toLocaleString()}</span>}
                  </div>
                  <div className="text-slate-700 mt-1">{m.text}</div>
                  {m.attachmentName && <div className="text-[10px] text-orange-600 mt-1">Attachment: {m.attachmentName}</div>}
                </div>
              ))}
            </div>

            {faqs.length > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-slate-500 font-semibold">Insert saved reply:</span>
                {faqs.slice(0, 3).map((f) => (
                  <button key={f._id} type="button" onClick={() => setReplyText(f.answer)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold">{f.category}</button>
                ))}
              </div>
            )}

            <form onSubmit={sendReply} className="space-y-2">
              <textarea required rows={3} placeholder={isInternal ? 'Write internal team note (hidden from owner)...' : 'Write reply to restaurant owner...'} value={replyText} onChange={(e) => setReplyText(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                    Internal Note
                  </label>
                  <input placeholder="Attachment filename (optional)" value={attachmentName} onChange={(e) => setAttachmentName(e.target.value)} className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs" />
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white font-semibold">{isInternal ? 'Add Note' : 'Send Reply'}</button>
              </div>
            </form>
          </div>
        )}
      </AdminModal>

      <AdminModal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Support Ticket">
        <form onSubmit={createTicket} className="space-y-3 text-sm">
          <input required placeholder="Restaurant Name *" value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              {['QR & Menu', 'Billing', 'KDS / Orders', 'Branches & Limits', 'Integrations', 'Account', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <input required placeholder="Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <textarea rows={3} placeholder="Issue description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Create Ticket</button>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={faqOpen} onClose={() => setFaqOpen(false)} title="Add Knowledge Base FAQ / Saved Reply">
        <form onSubmit={createFaq} className="space-y-3 text-sm">
          <input required placeholder="Category" value={faqForm.category} onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <input required placeholder="Question / Macro Title" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <textarea required rows={3} placeholder="Answer / Saved Reply text..." value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFaqOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Save FAQ</button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}

export function AdminAudit() {
  const [logs, setLogs] = useState([]);
  const [moduleFilter, setModuleFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [restaurantFilter, setRestaurantFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [diffLog, setDiffLog] = useState(null);

  const load = async () => {
    const qs = new URLSearchParams();
    if (moduleFilter !== 'All') qs.set('moduleName', moduleFilter);
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    const res = await adminFetch(`/admin/audit-logs?${qs.toString()}`).catch(() => ({ logs: [] }));
    setLogs(res.logs || []);
    setPage(1);
  };

  useEffect(() => { load(); }, [moduleFilter, dateFrom, dateTo]);

  const memberOptions = useMemo(() => ['All', ...Array.from(new Set(logs.map((l) => l.actorName || 'Super Admin')))], [logs]);
  const actionOptions = useMemo(() => ['All', ...Array.from(new Set(logs.map((l) => l.action).filter(Boolean)))], [logs]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const rq = restaurantFilter.toLowerCase().trim();
    return logs.filter((l) => {
      if (memberFilter !== 'All' && (l.actorName || 'Super Admin') !== memberFilter) return false;
      if (actionFilter !== 'All' && l.action !== actionFilter) return false;
      const restLabel = String(l.restaurantName || l.targetName || l.targetType || '').toLowerCase();
      if (rq && !restLabel.includes(rq)) return false;
      if (!q) return true;
      return [l.action, l.actorName, l.description, l.targetType, l.targetId].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [logs, search, memberFilter, actionFilter, restaurantFilter]);
  const paged = filtered.slice((page - 1) * 12, page * 12);

  const formatAuditTime = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit log</h1>
          <p className="text-xs text-slate-500 mt-0.5">{filtered.length} entries</p>
        </div>
        <ExportDropdown
          baseName="audit-logs"
          title="Platform Audit Log"
          headers={['Time', 'Member', 'Action', 'Restaurant', 'Details']}
          rows={filtered.map((l) => [formatAuditTime(l.createdAt), l.actorName || 'Super Admin', l.action, l.restaurantName || l.targetType || '—', l.description || '—'])}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center gap-2.5">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search member, action or number"
          className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-slate-400"
        />
        <input
          value={restaurantFilter}
          onChange={(e) => { setRestaurantFilter(e.target.value); setPage(1); }}
          placeholder="Restaurant"
          className="w-36 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-slate-400"
        />
        <select value={memberFilter} onChange={(e) => { setMemberFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700">
          {memberOptions.map((m) => <option key={m} value={m}>{m === 'All' ? 'All members' : m}</option>)}
        </select>
        <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700">
          {actionOptions.map((a) => <option key={a} value={a}>{a === 'All' ? 'All actions' : a}</option>)}
        </select>
        <div className="w-32"><AdminDatePicker value={dateFrom} onChange={setDateFrom} placeholder="From" placement="bottom" /></div>
        <div className="w-32"><AdminDatePicker value={dateTo} onChange={setDateTo} placeholder="To" placement="bottom" /></div>
        <button
          type="button"
          onClick={() => { setSearch(''); setRestaurantFilter(''); setMemberFilter('All'); setActionFilter('All'); setModuleFilter('All'); setDateFrom(''); setDateTo(''); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Clear
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {paged.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-left text-xs text-slate-500 font-medium">
              <tr>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Restaurant</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((l) => (
                <tr key={l._id} onClick={() => setDiffLog(l)} className="hover:bg-slate-50/70 text-xs cursor-pointer transition">
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatAuditTime(l.createdAt)}</td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{l.actorName || 'Super Admin'}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{l.action}</td>
                  <td className="py-3 px-4 text-sky-600 font-medium">{l.restaurantName || l.targetType || '—'}</td>
                  <td className="py-3 px-4 text-slate-600">{l.description || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <PaginationBar page={page} totalPages={Math.max(1, Math.ceil(filtered.length / 12))} onPage={setPage} totalItems={filtered.length} />
      </div>

      <AdminModal open={Boolean(diffLog)} onClose={() => setDiffLog(null)} title={`Audit Entry: ${diffLog?.action || ''}`} subtitle={`${diffLog?.actorName} • ${diffLog?.deviceInfo || 'Admin Web Portal'}`}>
        {diffLog && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="font-bold text-slate-700 mb-1">Previous Value</div><pre className="whitespace-pre-wrap text-[11px] text-slate-600">{JSON.stringify(diffLog.previousValue ?? {}, null, 2)}</pre></div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div className="font-bold text-emerald-800 mb-1">Updated Value</div><pre className="whitespace-pre-wrap text-[11px] text-emerald-700">{JSON.stringify(diffLog.updatedValue ?? diffLog.metadata ?? {}, null, 2)}</pre></div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

export function AdminIntegrations() {
  const [items, setItems] = useState([]);
  const [cat, setCat] = useState('All');
  const [editing, setEditing] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ key: '', name: '', category: 'Payment', mode: 'Test', apiKey: '', webhookUrl: '', enabled: true });
  const [toast, setToast] = useState(null);

  const load = async () => {
    const qs = cat !== 'All' ? `?category=${encodeURIComponent(cat)}` : '';
    try {
      const res = await adminFetch(`/admin/integrations${qs}`);
      setItems(res.integrations || []);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [cat]);

  const toggle = async (item) => {
    try {
      await adminFetch(`/admin/integrations/${item._id}`, { method: 'PUT', body: JSON.stringify({ enabled: !item.enabled }) });
      setToast({ text: `${item.name} ${!item.enabled ? 'enabled' : 'disabled'}.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const testConn = async (item) => {
    try {
      const res = await adminFetch(`/admin/integrations/${item._id}/test`, { method: 'POST' });
      setToast({ type: res.ok ? 'success' : 'error', text: res.ok ? `${item.name} connection verified.` : `${item.name} test failed — configure key/webhook.` });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await adminFetch(`/admin/integrations/${editing._id}`, { method: 'PUT', body: JSON.stringify(editing) });
      setEditing(null);
      setToast({ text: 'Credentials encrypted & integration updated.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const createIntegration = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/admin/integrations', { method: 'POST', body: JSON.stringify(form) });
      setCreateOpen(false);
      setForm({ key: '', name: '', category: 'Payment', mode: 'Test', apiKey: '', webhookUrl: '', enabled: true });
      setToast({ text: 'Integration registered securely.' });
      load();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Integrations & Developer APIs"
        subtitle="Manage encrypted payment gateways, SMTP/SMS/WhatsApp providers, webhooks, and connection health."
        actions={<button onClick={() => setCreateOpen(true)} className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">+ Add Integration</button>}
      />

      <ToastBanner toast={toast} onClear={() => setToast(null)} />
      <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200 w-fit">
        {['All', 'Payment', 'Communication', 'Maps & Analytics', 'Storage & Accounting', 'Delivery'].map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${cat === c ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>{c}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((ig) => (
          <div key={ig._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[11px] font-semibold text-slate-400 uppercase">{ig.category}</div>
                  <div className="font-bold text-slate-900">{ig.name}</div>
                </div>
                <StatusBadge status={ig.status} />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Mode: <span className="font-semibold">{ig.mode}</span> • API Calls: <span className="font-semibold">{ig.usageCount || 0}</span></div>
                <div className="font-mono text-[11px] text-slate-500">Key: {ig.apiKeyMasked || 'Not set'}</div>
                {ig.webhookUrl && <div className="text-[11px] text-slate-400 truncate">Webhook: {ig.webhookUrl}</div>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setEditing({ _id: ig._id, name: ig.name, mode: ig.mode, webhookUrl: ig.webhookUrl || '', apiKey: '' })} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold">Configure</button>
              <button onClick={() => testConn(ig)} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">Test Connection</button>
              <button onClick={() => toggle(ig)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${ig.enabled ? 'bg-red-50 text-red-700' : 'bg-emerald-600 text-white'}`}>{ig.enabled ? 'Disable' : 'Enable'}</button>
            </div>
          </div>
        ))}
      </div>

      <AdminModal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Configure ${editing?.name || ''}`} subtitle="API keys are AES-256 encrypted at rest; leave key blank to retain existing secret.">
        {editing && (
          <form onSubmit={saveEdit} className="space-y-3 text-sm">
            <select value={editing.mode} onChange={(e) => setEditing({ ...editing, mode: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
              <option value="Test">Test / Sandbox</option>
              <option value="Live">Live Production</option>
            </select>
            <input placeholder="New API Key (leave empty to keep current)" value={editing.apiKey} onChange={(e) => setEditing({ ...editing, apiKey: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs" />
            <input placeholder="Webhook / Endpoint URL" value={editing.webhookUrl} onChange={(e) => setEditing({ ...editing, webhookUrl: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Save Credentials</button>
            </div>
          </form>
        )}
      </AdminModal>

      <AdminModal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Platform Integration">
        <form onSubmit={createIntegration} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Unique Key (e.g. twilio)" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <input required placeholder="Display Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
            {['Payment', 'Communication', 'Maps & Analytics', 'Storage & Accounting', 'Delivery'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="API Key / Secret" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <input placeholder="Webhook URL" value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Save Integration</button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}

export function AdminApps() {
  const [apps, setApps] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'Online Ordering', description: '', version: 'v1.0.0', isFree: true, pricePaise: 0, featured: false });

  const load = async () => {
    const qs = category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    try {
      const res = await adminFetch(`/admin/apps${qs}`);
      setApps(res.apps || []);
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    }
  };

  useEffect(() => { load(); }, [category]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return apps;
    return apps.filter((a) => [a.name, a.category, a.description].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [apps, search]);

  const toggle = async (id) => {
    await adminFetch(`/admin/apps/${id}/toggle`, { method: 'PATCH' });
    setToast({ text: 'App module availability toggled.' });
    load();
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    await adminFetch(`/admin/apps/${editing._id}`, { method: 'PATCH', body: JSON.stringify(editing) });
    setEditing(null);
    setToast({ text: 'App metadata updated.' });
    load();
  };

  const createApp = async (e) => {
    e.preventDefault();
    await adminFetch('/admin/apps', { method: 'POST', body: JSON.stringify(form) });
    setCreateOpen(false);
    setForm({ name: '', category: 'Online Ordering', description: '', version: 'v1.0.0', isFree: true, pricePaise: 0, featured: false });
    setToast({ text: 'Marketplace app published.' });
    load();
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="App Marketplace & Modules"
        subtitle="Publish core portals and add-on extensions, manage versions, pricing, and tenant installs."
        actions={<button onClick={() => setCreateOpen(true)} className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">+ Add Marketplace App</button>}
      />

      <ToastBanner toast={toast} onClear={() => setToast(null)} />
      <SummaryRow cards={[
        { label: 'Total Apps', value: apps.length },
        { label: 'Active / Live', value: apps.filter((a) => a.status !== 'Disabled').length, color: 'text-emerald-600' },
        { label: 'Featured Apps', value: apps.filter((a) => a.featured).length, color: 'text-orange-600' },
        { label: 'Total Installs', value: apps.reduce((s, a) => s + (a.installsCount || 0), 0) },
        { label: 'Active Users', value: apps.reduce((s, a) => s + (a.activeUsers || 0), 0) },
      ]} />

      <FilterBar search={search} onSearch={setSearch} placeholder="Search apps or extensions..." tabs={['All', 'Online Ordering', 'Analytics', 'Communication', 'Customer Loyalty', 'Delivery Management', 'Accounting']} activeTab={category} onTab={setCategory} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((a) => (
          <div key={a._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 font-bold text-sm flex items-center justify-center">{a.logo || a.name.slice(0, 2)}</div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{a.name}</div>
                    <div className="text-[11px] text-slate-400">{a.category} • {a.version}</div>
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-xs text-slate-600">{a.description}</p>
              <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-800">{a.isFree ? 'Free' : `${formatPaise(a.pricePaise)}/mo`}</span>
                <span>• {a.installsCount || 0} installs</span>
                <span>• {a.activeUsers || 0} active users</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
              <button onClick={() => setEditing(a)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold">Edit Details</button>
              <button onClick={() => toggle(a._id)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${a.status === 'Disabled' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'}`}>{a.status === 'Disabled' ? 'Enable' : 'Disable'}</button>
            </div>
          </div>
        ))}
      </div>

      <AdminModal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Marketplace App">
        <form onSubmit={createApp} className="space-y-3 text-sm">
          <input required placeholder="App Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl bg-white">
              {['Online Ordering', 'Delivery Management', 'Accounting', 'Marketing', 'Customer Loyalty', 'Analytics', 'Communication', 'Payment Solutions'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="Version (e.g. v1.0.0)" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <textarea rows={3} placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Publish App</button>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit ${editing?.name || ''}`}>
        {editing && (
          <form onSubmit={saveEdit} className="space-y-3 text-sm">
            <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <input value={editing.version} onChange={(e) => setEditing({ ...editing, version: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Version" />
              <input value={editing.compatibility || ''} onChange={(e) => setEditing({ ...editing, compatibility: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" placeholder="Compatibility" />
            </div>
            <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold">Save App</button>
            </div>
          </form>
        )}
      </AdminModal>
    </div>
  );
}
