import React, { useState, useMemo, useEffect } from 'react';

const BADGE_TONES = {
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-800',
  rose: 'bg-rose-100 text-rose-700',
  sky: 'bg-sky-100 text-sky-700',
  slate: 'bg-slate-100 text-slate-700',
  violet: 'bg-violet-100 text-violet-700',
};

export function StatusBadge({ label, tone = 'slate' }) {
  const autoTone =
    tone !== 'slate'
      ? tone
      : /paid|available|active|ready|confirmed|completed|delivered|approved|present|published/i.test(label)
        ? 'emerald'
        : /pending|held|preparing|cooking|partial|cleaning|invited|late|ordered|in progress/i.test(label)
          ? 'amber'
          : /cancel|reject|refund|occupied|out of|absent|expired|no show|inactive|low/i.test(label)
            ? 'rose'
            : /new|accepted|reserved|out for|vip|assigned/i.test(label)
              ? 'sky'
              : 'slate';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${BADGE_TONES[autoTone] || BADGE_TONES.slate}`}>
      {label}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, sub, accent = 'text-slate-900' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${accent}`}>{value}</div>
      {sub && <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}

export function EmptyState({ title = 'No records found', subtitle = 'Try adjusting your filters or add a new item.', action }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
      <div className="text-sm font-bold text-slate-800">{title}</div>
      <p className="text-xs text-slate-500">{subtitle}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-10 flex items-center justify-center gap-3 text-xs text-slate-500">
      <span className="w-4 h-4 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
      <span>{label}</span>
    </div>
  );
}

export function ToastBanner({ toast, onClear }) {
  React.useEffect(() => {
    if (!toast?.text) return undefined;
    const t = setTimeout(() => { if (onClear) onClear(); }, 5000);
    return () => clearTimeout(t);
  }, [toast, onClear]);
  if (!toast?.text) return null;
  const isErr = toast.type === 'error';
  return (
    <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl border shadow-lg text-xs font-semibold flex items-center gap-3 ${isErr ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {isErr ? <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> : <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />}
      </svg>
      <span>{toast.text}</span>
      <button type="button" onClick={onClear} className="ml-1 opacity-70 hover:opacity-100 text-sm leading-none">×</button>
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 !mt-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className={`w-full ${maxWidth} bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center text-sm">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Confirm action', message = 'Are you sure?', confirmLabel = 'Confirm' }) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-slate-600">{message}</p>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <button type="button" onClick={() => { onConfirm(); onClose(); }} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold">{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function DataTable({ columns = [], rows = [], searchKeys = [], pageSize = 8, emptyTitle = 'No records yet', toolbar }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!query.trim() || !searchKeys.length) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((r) => searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q)));
  }, [rows, query, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {(searchKeys.length > 0 || toolbar) && (
        <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          {searchKeys.length > 0 && (
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search..."
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs w-full sm:w-64 focus:border-sky-500 focus:outline-none"
            />
          )}
          {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b bg-slate-50/80 text-xs text-slate-500">
              {columns.map((c) => (
                <th key={c.key || c.label} className={`px-4 py-3 font-semibold ${c.align === 'right' ? 'text-right' : 'text-left'}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1} className="px-4 py-8 text-center text-xs text-slate-400">
                  {emptyTitle}
                </td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr key={row._id || row.id || idx} className="hover:bg-slate-50/60">
                  {columns.map((c) => (
                    <td key={c.key || c.label} className={`px-4 py-3 ${c.align === 'right' ? 'text-right' : 'text-left'}`}>
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {filtered.length}</span>
          <div className="flex items-center gap-1.5">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40">Prev</button>
            <span className="px-2">Page {safePage} / {totalPages}</span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS_MON = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toIsoDate(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function CustomDatePicker({ value, onChange, placeholder = 'dd-mm-yyyy', placement = 'top' }) {
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const now = new Date();
  const currentRealYear = now.getFullYear();
  const parsed = value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '';
  const initialDate = parsed ? new Date(`${parsed}T00:00:00`) : now;
  const [viewYear, setViewYear] = useState(Math.min(initialDate.getFullYear(), currentRealYear));
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) {
      setOpenMenu(null);
      return;
    }
    const today = new Date();
    const maxAllowedYear = today.getFullYear();
    const refDate = parsed ? new Date(`${parsed}T00:00:00`) : today;
    setViewYear(Math.min(refDate.getFullYear(), maxAllowedYear));
    setViewMonth(refDate.getFullYear() > maxAllowedYear ? 11 : refDate.getMonth());
    setOpenMenu(null);
  }, [open, parsed]);

  const minYear = currentRealYear - 5;
  const yearOptions = Array.from({ length: currentRealYear - minYear + 1 }, (_, i) => minYear + i);

  const prevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear <= minYear) return;
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const atMaxMonth = viewYear >= currentRealYear && viewMonth === 11;

  const nextMonth = () => {
    if (atMaxMonth) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => Math.min(currentRealYear, y + 1));
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstDayMonIdx = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInCurr = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
  const cells = [];

  for (let i = firstDayMonIdx - 1; i >= 0; i -= 1) {
    const pm = viewMonth === 0 ? 11 : viewMonth - 1;
    const py = viewMonth === 0 ? viewYear - 1 : viewYear;
    cells.push({ day: daysInPrev - i, month: pm, year: py, isOutside: true });
  }
  for (let d = 1; d <= daysInCurr; d += 1) {
    cells.push({ day: d, month: viewMonth, year: viewYear, isOutside: false });
  }
  let nextDay = 1;
  while (cells.length < 42) {
    const nm = viewMonth === 11 ? 0 : viewMonth + 1;
    const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
    cells.push({ day: nextDay, month: nm, year: ny, isOutside: true });
    nextDay += 1;
  }

  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  const displayLabel = parsed ? `${parsed.slice(8, 10)}-${parsed.slice(5, 7)}-${parsed.slice(0, 4)}` : placeholder;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs bg-white flex items-center justify-between gap-2 hover:border-blue-400 focus:border-blue-500 transition text-left"
      >
        <span className={parsed ? 'text-slate-800 font-medium' : 'text-slate-400'}>{displayLabel}</span>
        <svg className="w-3.5 h-3.5 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            onClick={() => { if (openMenu) setOpenMenu(null); }}
            className={`absolute right-0 ${placement === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2.5'} z-50 w-[316px] bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 select-none`}
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); prevMonth(); }}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-sm shrink-0"
                title="Previous month"
              >
                ‹
              </button>

              <div className="flex items-center gap-2 relative" onClick={(e) => e.stopPropagation()}>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === 'month' ? null : 'month')}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      openMenu === 'month' ? 'border-blue-500 text-blue-700 bg-blue-50/40' : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span>{MONTHS_FULL[viewMonth]}</span>
                    <svg className="w-3 h-3 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  {openMenu === 'month' && (
                    <div className="absolute left-0 top-full mt-1.5 z-50 w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 grid grid-cols-3 gap-1">
                      {MONTHS_FULL.map((m, idx) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => { setViewMonth(idx); setOpenMenu(null); }}
                          className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition ${
                            viewMonth === idx ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {m.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(openMenu === 'year' ? null : 'year')}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      openMenu === 'year' ? 'border-blue-500 text-blue-700 bg-blue-50/40' : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span>{viewYear}</span>
                    <svg className="w-3 h-3 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  {openMenu === 'year' && (
                    <div className="absolute right-0 top-full mt-1.5 z-50 w-24 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 space-y-0.5">
                      {yearOptions.map((y) => (
                        <button
                          key={y}
                          type="button"
                          onClick={() => { setViewYear(y); setOpenMenu(null); }}
                          className={`w-full py-1.5 px-2 rounded-lg text-xs font-semibold text-center transition ${
                            viewYear === y ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {y}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={atMaxMonth}
                onClick={(e) => { e.stopPropagation(); nextMonth(); }}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-sm shrink-0"
                title="Next month"
              >
                ›
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS_MON.map((d) => (
                <div key={d} className="text-[11px] font-semibold text-slate-400 py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {cells.map((c, idx) => {
                const iso = toIsoDate(c.year, c.month, c.day);
                const isSelected = parsed === iso;
                const isToday = todayIso === iso;
                return (
                  <button
                    key={`${iso}-${idx}`}
                    type="button"
                    onClick={() => {
                      onChange(iso);
                      setViewYear(c.year);
                      setViewMonth(c.month);
                      setOpen(false);
                    }}
                    className={`h-8 w-full text-xs rounded-xl flex items-center justify-center transition ${
                      isSelected
                        ? 'bg-blue-600 text-white font-bold'
                        : isToday
                          ? 'border-2 border-blue-600 text-slate-900 font-bold hover:bg-blue-50'
                          : c.isOutside
                            ? 'text-slate-400 hover:bg-slate-100'
                            : 'text-slate-800 font-medium hover:bg-slate-100'
                    }`}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
              <button
                type="button"
                onClick={() => { onChange(''); setOpen(false); }}
                className="text-slate-500 hover:text-slate-800"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = new Date();
                  const tIso = toIsoDate(t.getFullYear(), t.getMonth(), t.getDate());
                  setViewYear(t.getFullYear());
                  setViewMonth(t.getMonth());
                  onChange(tIso);
                  setOpen(false);
                }}
                className="text-blue-600 hover:text-blue-700"
              >
                Today
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
