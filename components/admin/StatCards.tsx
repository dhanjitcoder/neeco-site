'use client';
import { Eye, Users, MousePointerClick, Radio, TrendingUp, TrendingDown } from 'lucide-react';
import { delta } from './useStats';
export default function StatCards({ s }: { s: any }) {
  const pages = s.sessions ? (s.views / s.sessions).toFixed(1) : '0';
  const cards = [
    { label: 'Page views', value: s.views, d: delta(s.views, s.prev_views), icon: Eye, c: 'from-primary to-accent' },
    { label: 'Unique visitors', value: s.visitors, d: delta(s.visitors, s.prev_visitors), icon: Users, c: 'from-violet-500 to-fuchsia-500' },
    { label: 'Pages per visit', value: pages, icon: MousePointerClick, c: 'from-amber-500 to-orange-500' },
    { label: 'Online now', value: s.live, icon: Radio, c: 'from-emerald-500 to-teal-500', live: true },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="card relative overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{c.label}</span>
            <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br text-white ${c.c}`}><c.icon className="h-4 w-4" /></span>
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span className="font-display text-3xl font-extrabold text-ink">{typeof c.value === 'number' ? c.value.toLocaleString('en-IN') : c.value}</span>
            {c.live ? <span className="relative mb-2 flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span> : null}
            {c.d !== undefined ? <span className={`mb-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold ${c.d >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{c.d >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{Math.abs(c.d)}%</span> : null}
          </div>
          {c.d !== undefined ? <p className="mt-1 text-[11px] text-slate-400">vs previous period</p> : <p className="mt-1 text-[11px] text-slate-400">{c.live ? 'last 5 minutes' : 'average'}</p>}
        </div>
      ))}
    </div>
  );
}
