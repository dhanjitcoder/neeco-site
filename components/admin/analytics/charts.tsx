'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { bucketDate, fmtBucket, type Bucket } from './util';

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** smooth path through points, skipping nulls (monotone-ish cardinal spline) */
function smooth(pts: ([number, number] | null)[]) {
  let d = '';
  let seg: [number, number][] = [];
  const flushSeg = () => {
    if (!seg.length) return;
    d += `M${seg[0][0]},${seg[0][1]}`;
    for (let i = 1; i < seg.length; i++) {
      const p0 = seg[i - 2] || seg[i - 1], p1 = seg[i - 1], p2 = seg[i], p3 = seg[i + 1] || p2;
      const t = 0.18;
      const c1x = p1[0] + (p2[0] - p0[0]) * t, c1y = p1[1] + (p2[1] - p0[1]) * t;
      const c2x = p2[0] - (p3[0] - p1[0]) * t, c2y = p2[1] - (p3[1] - p1[1]) * t;
      const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
      d += `C${c1x},${Math.min(hi, Math.max(lo, c1y))} ${c2x},${Math.min(hi, Math.max(lo, c2y))} ${p2[0]},${p2[1]}`;
    }
    seg = [];
  };
  pts.forEach((p) => (p ? seg.push(p) : flushSeg()));
  flushSeg();
  return d;
}
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((m) => m * p >= v) || 10;
  return n * p;
}

export type Metric = { key: string; label: string; fmt: (v: number | null) => string; get: (r: any, prev?: boolean) => number | null; invert?: boolean };

export function MainChart({ series, metric, bucket, compare, height = 280 }: { series: any[]; metric: Metric; bucket: Bucket; compare: boolean; height?: number }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const now = Date.now();
  const H = height, P = { l: 44, r: 12, t: 14, b: 28 };
  const cur = series.map((r) => (bucketDate(r.t).getTime() > now ? null : metric.get(r)));
  const prev = series.map((r) => metric.get(r, true));
  const max = niceMax(Math.max(1, ...cur.map((v) => v || 0), ...(compare ? prev.map((v) => v || 0) : [])));
  const n = series.length;
  const x = (i: number) => P.l + (n <= 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (n - 1));
  const y = (v: number) => H - P.b - (v / max) * (H - P.t - P.b);
  const cp = cur.map((v, i) => (v == null ? null : ([x(i), y(v)] as [number, number])));
  const pp = prev.map((v, i) => (v == null ? null : ([x(i), y(v)] as [number, number])));
  const line = smooth(cp);
  const lastIdx = cur.reduce<number>((a, v, i) => (v != null ? i : a), -1);
  const firstIdx = cur.findIndex((v) => v != null);
  const area = lastIdx >= 0 ? `${line} L${x(lastIdx)},${H - P.b} L${x(firstIdx)},${H - P.b} Z` : '';
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(W / 80))));
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = n <= 1 ? 0 : Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const h = hover != null ? series[hover] : null;
  const showDots = n <= 40;
  return (
    <div ref={ref} className="relative select-none">
      {W > 0 && (
        <svg width={W} height={H} onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="block touch-pan-y">
          <defs>
            <linearGradient id="an-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.28" /><stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" /></linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((g) => { const v = (max / 4) * g; return <g key={g}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="stroke-slate-400/25" strokeDasharray={g ? '3 5' : ''} /><text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" className="fill-slate-400">{metric.fmt(v)}</text></g>; })}
          {series.map((r, i) => (i % labelEvery === 0 ? <text key={r.t} x={x(i)} y={H - 8} textAnchor={i === 0 && n > 1 ? 'start' : 'middle'} fontSize="11" className="fill-slate-400">{fmtBucket(r.t, bucket)}</text> : null))}
          {compare && <path d={smooth(pp)} fill="none" stroke="rgb(var(--ink))" strokeOpacity="0.28" strokeWidth="1.75" strokeDasharray="5 5" />}
          {area && <path d={area} fill="url(#an-fill)" />}
          <path d={line} fill="none" stroke="rgb(var(--primary))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {showDots && cp.map((p, i) => (p && i !== hover ? <circle key={i} cx={p[0]} cy={p[1]} r="2.5" fill="rgb(var(--primary))" /> : null))}
          {lastIdx >= 0 && bucketDate(series[lastIdx].t).getTime() + 1 > now - 864e5 && cp[lastIdx] && <circle cx={cp[lastIdx]![0]} cy={cp[lastIdx]![1]} r="7" fill="rgb(var(--primary))" opacity="0.25"><animate attributeName="r" values="4;9;4" dur="2s" repeatCount="indefinite" /></circle>}
          {hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="stroke-slate-400/60" />
              {compare && pp[hover] && <circle cx={pp[hover]![0]} cy={pp[hover]![1]} r="4" fill="rgb(var(--ink))" fillOpacity="0.4" />}
              {cp[hover] && <circle cx={cp[hover]![0]} cy={cp[hover]![1]} r="5.5" fill="rgb(var(--primary))" stroke="white" strokeWidth="2.5" />}
            </g>
          )}
        </svg>
      )}
      {h && hover != null && (
        <div className="pointer-events-none absolute top-0 z-10 min-w-[150px] rounded-xl bg-ink px-3 py-2.5 text-xs text-white shadow-2xl" style={{ left: Math.min(Math.max(0, x(hover) - 75), W - 160) }}>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-white/60">{metric.label}</div>
          <div className="flex items-center justify-between gap-4"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />{fmtBucket(h.t, bucket, true)}</span><b>{metric.fmt(cur[hover])}</b></div>
          {compare && <div className="mt-1 flex items-center justify-between gap-4 text-white/70"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-white/40" />{h.p_t ? fmtBucket(h.p_t, bucket, true) : 'Previous'}</span><b>{metric.fmt(prev[hover])}</b></div>}
        </div>
      )}
    </div>
  );
}

export function Sparkline({ values, className = '' }: { values: (number | null)[]; className?: string }) {
  const W = 120, H = 32;
  const v = values.map((x) => x ?? null);
  const max = Math.max(1, ...v.map((x) => x || 0));
  const pts = v.map((x, i) => (x == null ? null : ([(i * W) / Math.max(1, v.length - 1), H - 3 - (x / max) * (H - 6)] as [number, number])));
  const d = smooth(pts);
  if (!d) return <svg viewBox={`0 0 ${W} ${H}`} className={className} />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

export function MinuteBars({ minutes }: { minutes: { m: number; views: number }[] }) {
  const map = useMemo(() => { const o: Record<number, number> = {}; minutes.forEach((x) => (o[x.m] = x.views)); return o; }, [minutes]);
  const max = Math.max(1, ...Object.values(map));
  return (
    <div>
      <div className="flex h-24 items-end gap-[3px]">
        {Array.from({ length: 30 }).map((_, k) => { const m = 29 - k; const c = map[m] || 0; return (
          <div key={m} className="group relative flex h-full flex-1 items-end">
            <div className={`w-full rounded-t-[3px] transition-all duration-500 ${c ? 'bg-primary' : 'bg-slate-200'} ${m === 0 && c ? 'animate-pulse' : ''}`} style={{ height: c ? `${Math.max(8, (c / max) * 100)}%` : '3px' }} />
            <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] text-white group-hover:block">{c} view{c === 1 ? '' : 's'} · {m === 0 ? 'now' : `${m}m ago`}</div>
          </div>
        ); })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-400"><span>30 min ago</span><span>now</span></div>
    </div>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function Heatmap({ cells }: { cells: [number, number, number][] }) {
  const grid = useMemo(() => { const g: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0)); cells.forEach(([d, h, c]) => (g[d - 1][h] = c)); return g; }, [cells]);
  const max = Math.max(1, ...grid.flat());
  const best = useMemo(() => { let b = { d: 0, h: 0, c: 0 }; grid.forEach((r, d) => r.forEach((c, h) => { if (c > b.c) b = { d, h, c }; })); return b; }, [grid]);
  const hr = (h: number) => (h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`);
  return (
    <div>
      <div className="overflow-x-auto">
        <div className="min-w-[520px]">
          {grid.map((row, d) => (
            <div key={d} className="flex items-center gap-[3px] py-[1.5px]">
              <span className="w-9 shrink-0 text-[11px] text-slate-400">{DAYS[d]}</span>
              {row.map((c, h) => (
                <div key={h} title={`${DAYS[d]} ${hr(h)} · ${c} views`} className="aspect-square flex-1 rounded-[3px] transition hover:scale-125 hover:ring-2 hover:ring-primary/40" style={{ background: c ? `rgb(var(--primary) / ${0.15 + 0.85 * (c / max)})` : 'rgb(148 163 184 / 0.13)' }} />
              ))}
            </div>
          ))}
          <div className="ml-9 flex justify-between pl-0.5 pt-1 text-[10px] text-slate-400"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>
        </div>
      </div>
      {best.c > 0 && <p className="mt-3 text-xs text-slate-500">Busiest: <b className="text-ink">{DAYS[best.d]}s around {hr(best.h)}</b> (IST)</p>}
    </div>
  );
}

export function Donut({ parts, size = 120 }: { parts: { label: string; value: number; color: string }[]; size?: number }) {
  const total = parts.reduce((a, b) => a + b.value, 0);
  const r = 42, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="14" className="stroke-slate-400/25" />
      {total > 0 && parts.map((p) => { const len = (p.value / total) * c; const el = <circle key={p.label} cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} />; off += len; return el; })}
    </svg>
  );
}
