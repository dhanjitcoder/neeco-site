'use client';
import { useMemo, useState } from 'react';
import { Maximize2, Search, Download, X, Filter } from 'lucide-react';
import { toCsv, download, full, type FilterKey } from './util';

export type Col = { key: string; label: string; fmt?: (v: any, row: any) => React.ReactNode; num?: boolean };
export type Tab = {
  key: string; label: string; rows: any[]; filterKey?: FilterKey; metric?: string; metricKey?: string;
  icon?: (row: any) => React.ReactNode; name?: (row: any) => React.ReactNode; cols?: Col[]; empty?: string; total?: number;
};

export function Panel({ title, tabs, filters, onFilter, className = '', action }: { title: string; tabs: Tab[]; filters: Record<string, string | undefined>; onFilter: (k: FilterKey, v: string) => void; className?: string; action?: React.ReactNode }) {
  const [tab, setTab] = useState(tabs[0].key);
  const [open, setOpen] = useState(false);
  const t = tabs.find((x) => x.key === tab) || tabs[0];
  const mk = t.metricKey || 'views';
  const rows = t.rows || [];
  const max = Math.max(1, ...rows.map((r) => r[mk] || 0));
  const total = t.total ?? rows.reduce((a, r) => a + (r[mk] || 0), 0);
  return (
    <div className={`card flex flex-col p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-bold text-ink">{title}</h3>
        <div className="flex items-center gap-1">
          {tabs.length > 1 && <div className="flex gap-0.5 overflow-x-auto rounded-lg bg-slate-100 p-0.5 text-xs">{tabs.map((x) => <button key={x.key} onClick={() => setTab(x.key)} className={`whitespace-nowrap rounded-md px-2.5 py-1 font-semibold transition ${tab === x.key ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink'}`}>{x.label}</button>)}</div>}
          {action}
        </div>
      </div>
      <div className="flex justify-between px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400"><span>{t.label}</span><span>{t.metric || 'Visitors'}</span></div>
      {!rows.length ? <p className="grid flex-1 place-items-center py-10 text-center text-sm text-slate-400">{t.empty || 'No data for this period'}</p> : (
        <div className="space-y-1">
          {rows.slice(0, 8).map((r) => {
            const active = t.filterKey && filters[t.filterKey] === r.k;
            return (
              <button key={r.k} type="button" onClick={() => t.filterKey && onFilter(t.filterKey, r.k)} disabled={!t.filterKey}
                className={`group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-lg px-2.5 py-2 text-left text-sm transition ${t.filterKey ? 'hover:bg-slate-50' : 'cursor-default'} ${active ? 'ring-2 ring-primary/50' : ''}`}>
                <span className="absolute inset-y-0.5 left-0 rounded-md bg-primary/10 transition-all duration-500 group-hover:bg-primary/15" style={{ width: `${((r[mk] || 0) / max) * 100}%` }} />
                <span className="relative flex min-w-0 items-center gap-2">
                  {t.icon?.(r)}
                  <span className="truncate font-medium text-ink">{t.name ? t.name(r) : r.k}</span>
                  {t.filterKey && <Filter className="h-3 w-3 shrink-0 text-slate-400 opacity-0 transition group-hover:opacity-100" />}
                </span>
                <span className="relative flex shrink-0 items-center gap-2 tabular-nums">
                  <span className="hidden text-xs text-slate-400 group-hover:inline">{total ? Math.round(((r[mk] || 0) / total) * 100) : 0}%</span>
                  <span className="font-semibold text-slate-700">{full(r[mk])}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {rows.length > 0 && <button onClick={() => setOpen(true)} className="mt-3 flex items-center justify-center gap-1.5 self-center rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-ink"><Maximize2 className="h-3.5 w-3.5" />Details{rows.length > 8 ? ` · ${rows.length}` : ''}</button>}
      {open && <Details title={`${title} · ${t.label}`} tab={t} onClose={() => setOpen(false)} onFilter={(k, v) => { onFilter(k, v); setOpen(false); }} />}
    </div>
  );
}

function Details({ title, tab, onClose, onFilter }: { title: string; tab: Tab; onClose: () => void; onFilter: (k: FilterKey, v: string) => void }) {
  const [q, setQ] = useState('');
  const cols: Col[] = tab.cols || [{ key: tab.metricKey || 'views', label: tab.metric || 'Visitors', num: true }];
  const [sort, setSort] = useState<{ k: string; d: 1 | -1 }>({ k: cols[0].key, d: -1 });
  const rows = useMemo(() => {
    const f = (tab.rows || []).filter((r) => !q || String(r.k).toLowerCase().includes(q.toLowerCase()));
    return [...f].sort((a, b) => ((a[sort.k] ?? -1) > (b[sort.k] ?? -1) ? 1 : -1) * sort.d);
  }, [tab.rows, q, sort]);
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-3 sm:p-6" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="flex-1 truncate font-bold text-ink">{title}</h3>
          <button onClick={() => download(`${tab.key}.csv`, toCsv(rows.map((r) => ({ [tab.label]: r.k, ...Object.fromEntries(cols.map((c) => [c.label, r[c.key]])) }))))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-slate-100" title="Export CSV"><Download className="h-4 w-4" /></button>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="border-b border-slate-100 px-5 py-3"><label className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2"><Search className="h-4 w-4 text-slate-400" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tab.label.toLowerCase()}…`} className="w-full bg-transparent text-sm outline-none" /></label></div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white"><tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">
              <th className="px-5 py-2.5 text-left font-semibold">{tab.label}</th>
              {cols.map((c) => <th key={c.key} className="cursor-pointer whitespace-nowrap px-4 py-2.5 text-right font-semibold hover:text-ink" onClick={() => setSort((s) => ({ k: c.key, d: s.k === c.key ? (s.d === 1 ? -1 : 1) : -1 }))}>{c.label}{sort.k === c.key ? (sort.d === -1 ? ' ↓' : ' ↑') : ''}</th>)}
            </tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.k} onClick={() => tab.filterKey && onFilter(tab.filterKey, r.k)} className={`border-b border-slate-50 ${tab.filterKey ? 'cursor-pointer hover:bg-slate-50' : ''}`}>
                <td className="max-w-[280px] px-5 py-2.5"><span className="flex min-w-0 items-center gap-2">{tab.icon?.(r)}<span className="truncate font-medium text-ink">{tab.name ? tab.name(r) : r.k}</span></span></td>
                {cols.map((c) => <td key={c.key} className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-slate-700">{c.fmt ? c.fmt(r[c.key], r) : full(r[c.key])}</td>)}
              </tr>
            ))}</tbody>
          </table>
          {!rows.length && <p className="py-10 text-center text-sm text-slate-400">Nothing matches “{q}”</p>}
        </div>
      </div>
    </div>
  );
}
