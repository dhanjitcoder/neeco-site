'use client';
import { useState } from 'react';

export function AreaChart({ data, height = 240 }: { data: { day: string; views: number; visitors: number }[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 800, H = height, P = { l: 36, r: 30, t: 16, b: 28 };
  const max = Math.max(4, ...data.map((d) => d.views));
  const nice = Math.ceil(max / 4) * 4;
  const x = (i: number) => P.l + (data.length <= 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (data.length - 1));
  const y = (v: number) => H - P.b - (v / nice) * (H - P.t - P.b);
  const line = (k: 'views' | 'visitors') => data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[k])}`).join(' ');
  const area = (k: 'views' | 'visitors') => `${line(k)} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  const step = Math.max(1, Math.ceil(data.length / 8));
  const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="gv" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.3" /><stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" /></linearGradient>
          <linearGradient id="gu" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0.25" /><stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((g) => { const v = (nice / 4) * g; return <g key={g}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeDasharray={g ? '4 4' : ''} /><text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{v}</text></g>; })}
        {data.length > 0 && <>
          <path d={area('views')} fill="url(#gv)" /><path d={line('views')} fill="none" stroke="rgb(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" />
          <path d={area('visitors')} fill="url(#gu)" /><path d={line('visitors')} fill="none" stroke="rgb(var(--accent))" strokeWidth="2" strokeLinejoin="round" />
        </>}
        {data.map((d, i) => i % step === 0 || i === data.length - 1 ? <text key={d.day} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#94a3b8">{fmt(d.day)}</text> : null)}
        {data.map((d, i) => <rect key={i} x={x(i) - (W / data.length) / 2} y={0} width={W / data.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />)}
        {hover !== null && data[hover] && <g><line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#cbd5e1" /><circle cx={x(hover)} cy={y(data[hover].views)} r="5" fill="rgb(var(--primary))" stroke="#fff" strokeWidth="2" /><circle cx={x(hover)} cy={y(data[hover].visitors)} r="4" fill="rgb(var(--accent))" stroke="#fff" strokeWidth="2" /></g>}
      </svg>
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute top-2 rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-xl" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 60px), calc(100% - 130px))` }}>
          <div className="font-semibold">{fmt(data[hover].day)}</div><div>{data[hover].views} views</div><div className="text-white/70">{data[hover].visitors} visitors</div>
        </div>
      )}
    </div>
  );
}

export function BarList({ items, label = 'Views', empty = 'No data yet', fmtKey }: { items: { k: string; views: number }[]; label?: string; empty?: string; fmtKey?: (k: string) => string }) {
  const max = Math.max(1, ...items.map((i) => i.views));
  if (!items.length) return <p className="py-6 text-center text-sm text-slate-400">{empty}</p>;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between px-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"><span>Name</span><span>{label}</span></div>
      {items.map((it) => (
        <div key={it.k} className="relative flex items-center justify-between overflow-hidden rounded-lg px-3 py-2 text-sm">
          <div className="absolute inset-y-0 left-0 rounded-lg bg-primary/10" style={{ width: `${(it.views / max) * 100}%` }} />
          <span className="relative truncate pr-3 font-medium text-ink">{fmtKey ? fmtKey(it.k) : it.k}</span><span className="relative font-semibold text-slate-700">{it.views.toLocaleString('en-IN')}</span>
        </div>
      ))}
    </div>
  );
}

export function HourBars({ data }: { data: { hour: number; views: number }[] }) {
  const m: Record<number, number> = {}; data.forEach((d) => (m[d.hour] = d.views));
  const max = Math.max(1, ...Object.values(m));
  return (
    <div>
      <div className="flex h-32 items-end gap-1">{Array.from({ length: 24 }).map((_, h) => <div key={h} title={`${h}:00 — ${m[h] || 0} views`} className="flex-1 rounded-t bg-gradient-to-t from-primary to-accent transition hover:opacity-80" style={{ height: `${Math.max(3, ((m[h] || 0) / max) * 100)}%`, opacity: m[h] ? 1 : 0.15 }} />)}</div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>
    </div>
  );
}

export function Split({ items }: { items: { k: string; views: number }[] }) {
  const total = items.reduce((a, b) => a + b.views, 0) || 1;
  const colors = ['rgb(var(--primary))', 'rgb(var(--accent))', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444'];
  if (!items.length) return <p className="py-6 text-center text-sm text-slate-400">No data yet</p>;
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full">{items.map((it, i) => <div key={it.k} style={{ width: `${(it.views / total) * 100}%`, background: colors[i % colors.length] }} />)}</div>
      <div className="mt-4 space-y-2">{items.map((it, i) => <div key={it.k} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colors[i % colors.length] }} />{it.k}</span><span className="font-semibold">{Math.round((it.views / total) * 100)}%</span></div>)}</div>
    </div>
  );
}
