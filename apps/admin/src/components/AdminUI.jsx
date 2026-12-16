import React, { useEffect, useState } from 'react';
import { exportCsv, exportPdf, exportWord } from '../api';

export const STATUS_COLORS = {
  Published: 'bg-emerald-50 text-emerald-700',
  Active: 'bg-emerald-50 text-emerald-700',
  Converted: 'bg-emerald-50 text-emerald-700',
  Paid: 'bg-emerald-50 text-emerald-700',
  Connected: 'bg-emerald-50 text-emerald-700',
  Live: 'bg-emerald-50 text-emerald-700',
  Enabled: 'bg-emerald-50 text-emerald-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
  Responded: 'bg-emerald-50 text-emerald-700',
  Present: 'bg-emerald-50 text-emerald-700',
  'Pending Review': 'bg-amber-50 text-amber-700',
  'Expiring Soon': 'bg-amber-50 text-amber-700',
  Pending: 'bg-amber-50 text-amber-700',
  Partial: 'bg-amber-50 text-amber-700',
  'In Progress': 'bg-amber-50 text-amber-700',
  'Waiting for Customer': 'bg-amber-50 text-amber-700',
  'Needs Info': 'bg-amber-50 text-amber-700',
  Trial: 'bg-sky-50 text-sky-700',
  New: 'bg-sky-50 text-sky-700',
  Open: 'bg-sky-50 text-sky-700',
  Reviewed: 'bg-sky-50 text-sky-700',
  Remote: 'bg-sky-50 text-sky-700',
  Suspended: 'bg-red-50 text-red-700',
  Rejected: 'bg-red-50 text-red-700',
  Expired: 'bg-red-50 text-red-700',
  Failed: 'bg-red-50 text-red-700',
  Error: 'bg-red-50 text-red-700',
  Urgent: 'bg-red-50 text-red-700',
  High: 'bg-orange-50 text-orange-700',
  Medium: 'bg-amber-50 text-amber-700',
  Low: 'bg-slate-100 text-slate-600',
  Refunded: 'bg-slate-100 text-slate-700',
  Cancelled: 'bg-slate-100 text-slate-600',
  Closed: 'bg-slate-100 text-slate-600',
  Disabled: 'bg-slate-100 text-slate-500',
  Disconnected: 'bg-slate-100 text-slate-500',
  Archived: 'bg-slate-100 text-slate-500',
};

export function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] || 'bg-slate-100 text-slate-700';
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>{status || '—'}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap justify-between items-center gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SummaryRow({ cards }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((c) => (
        <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{c.label}</div>
          <div className={`text-2xl font-bold mt-1 ${c.color || 'text-slate-900'}`}>{c.value}</div>
          {c.sub && <div className="text-[11px] text-slate-400 mt-0.5">{c.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export function FilterBar({ search, onSearch, placeholder = 'Search...', tabs, activeTab, onTab, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {tabs && (
        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => onTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === t ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm outline-none focus:border-orange-400 w-full sm:w-64"
        />
        {children}
      </div>
    </div>
  );
}

export function PaginationBar({ page, totalPages, onPage, totalItems }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
      <span>Showing page {page} of {totalPages} ({totalItems} records)</span>
      <div className="flex items-center gap-1.5">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 font-semibold">Prev</button>
        <button disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 font-semibold">Next</button>
      </div>
    </div>
  );
}

export function AdminModal({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 !mt-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className={`bg-white rounded-2xl border border-slate-200 shadow-xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold">✕</button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4">{children}</div>
      </div>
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

export function EmptyState({ title = 'No records found', subtitle = 'Try adjusting your filters or create a new item.' }) {
  return (
    <div className="p-10 text-center">
      <div className="text-sm font-semibold text-slate-700">{title}</div>
      <div className="text-xs text-slate-400 mt-1">{subtitle}</div>
    </div>
  );
}

const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS_MON = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toIsoDate(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function AdminDatePicker({ value, onChange, placeholder = 'No end date', placement = 'top' }) {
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

  // Build 42 cells starting Monday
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

export function ExportDropdown({ baseName = 'export', title = 'Platform Export', headers = [], rows = [] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 shadow-2xs transition"
      >
        <svg className="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
        </svg>
        <span>Export</span>
        <svg className={`w-3 h-3 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg p-1 z-40 space-y-0.5">
            <button
              type="button"
              onClick={() => { setOpen(false); exportPdf(title, headers, rows); }}
              className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => { setOpen(false); exportWord(baseName, title, headers, rows); }}
              className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Word
            </button>
            <button
              type="button"
              onClick={() => { setOpen(false); exportCsv(baseName, headers, rows); }}
              className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              CSV
            </button>
          </div>
        </>
      )}
    </div>
  );
}
