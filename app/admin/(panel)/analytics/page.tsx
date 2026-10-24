'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpRight, BadgeIndianRupee, CalendarDays, ChevronDown, Download, Link2, Loader2, Mail, RefreshCw, Search, Share2, Sparkles, TrendingDown, TrendingUp, X, Activity, BarChart3, Users, Eye, MousePointerClick, Timer, Layers, LogOut as Bounce } from 'lucide-react';
import { MainChart, Sparkline, Heatmap, Donut, type Metric } from '@/components/admin/analytics/charts';
import { Panel } from '@/components/admin/analytics/Panel';
import Realtime, { DeviceIcon, Flag, EventIcon } from '@/components/admin/analytics/Realtime';
import Sources, { chColor } from '@/components/admin/analytics/Sources';
import { BrandIcon } from '@/components/admin/analytics/brands';
import {
  RANGES, FILTER_KEYS, FILTER_LABEL, rangeBounds, bucketsFor, defaultBucket, useReport, useLive, nf, full, dur, pct, fmtRange, fmtBucket, istYmd, toCsv, download, SITE_START,
  type RangeKey, type Bucket, type Filters, type FilterKey,
} from '@/components/admin/analytics/util';

const METRICS: (Metric & { icon: any; total: (t: any, prev?: boolean) => number | null })[] = [
  { key: 'visitors', label: 'Visitors', icon: Users, fmt: nf, get: (r, p) => (p ? r.p_visitors : r.visitors), total: (t, p) => (p ? t.p_visitors : t.visitors) },
  { key: 'sessions', label: 'Visits', icon: Layers, fmt: nf, get: (r, p) => (p ? r.p_sessions : r.sessions), total: (t, p) => (p ? t.p_sessions : t.sessions) },
  { key: 'views', label: 'Pageviews', icon: Eye, fmt: nf, get: (r, p) => (p ? r.p_views : r.views), total: (t, p) => (p ? t.p_views : t.views) },
  { key: 'vpv', label: 'Views per visit', icon: MousePointerClick, fmt: (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toString()), get: (r, p) => { const s = p ? r.p_sessions : r.sessions; return s ? (p ? r.p_views : r.views) / s : null; }, total: (t, p) => { const s = p ? t.p_sessions : t.sessions; return s ? (p ? t.p_views : t.views) / s : null; } },
  { key: 'bounce', label: 'Bounce rate', icon: Bounce, invert: true, fmt: (v) => (v == null ? '—' : `${Math.round(v)}%`), get: (r, p) => (p ? r.p_bounce : r.bounce), total: (t, p) => (p ? t.p_bounce : t.bounce) },
  { key: 'duration', label: 'Visit duration', icon: Timer, fmt: (v) => dur(v), get: (r, p) => (p ? r.p_duration : r.duration), total: (t, p) => (p ? t.p_duration : t.duration) },
];
const CHANNEL_ICON: Record<string, any> = { Direct: ArrowUpRight, 'Organic Search': Search, 'Paid Search': BadgeIndianRupee, 'Organic Social': Share2, 'Paid Social': BadgeIndianRupee, Messaging: Mail, 'Organic Video': Activity, 'AI Assistants': Sparkles, Email: Mail, Referral: Link2 };
const ChannelIcon = ({ k }: { k: string }) => { const I = CHANNEL_ICON[k] || Link2; return <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-white" style={{ background: chColor(k) }}><I className="h-3 w-3" /></span>; };
const BUCKET_LABEL: Record<Bucket, string> = { hour: 'Hourly', day: 'Daily', week: 'Weekly', month: 'Monthly' };

export default function AnalyticsPage() {
  return <Suspense fallback={<div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading…</div>}><Analytics /></Suspense>;
}

function Analytics() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = useCallback((patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v == null || v === '' ? p.delete(k) : p.set(k, v)));
    router.replace(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false });
  }, [sp, router, pathname]);

  const view = sp.get('view') === 'live' ? 'live' : sp.get('view') === 'sources' ? 'sources' : 'overview';
  const range = (sp.get('range') as RangeKey) || '30d';
  const custom = { from: sp.get('from') || '', to: sp.get('to') || '' };
  const compare = sp.get('compare') !== '0';
  const metricKey = sp.get('metric') || 'visitors';
  const metric = METRICS.find((m) => m.key === metricKey) || METRICS[0];
  const filters: Filters = useMemo(() => { const f: Filters = {}; FILTER_KEYS.forEach((k) => { const v = sp.get(k); if (v) f[k] = v; }); return f; }, [sp]);
  const { from, to } = useMemo(() => rangeBounds(range, custom), [range, custom.from, custom.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const allowed = bucketsFor(from, to);
  const bucket = (allowed.includes(sp.get('by') as Bucket) ? sp.get('by') : allowed.includes(defaultBucket(from, to)) ? defaultBucket(from, to) : allowed[0]) as Bucket;

  const { data, loading, error, reload } = useReport(from, to, filters, bucket);
  const live = useLive(true, view === 'live' ? 5000 : 20000);
  const onFilter = useCallback((k: FilterKey, v: string) => set({ [k]: filters[k] === v ? null : v }), [set, filters]);
  const [rangeOpen, setRangeOpen] = useState(false);

  // keyboard shortcuts
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(t.tagName) || t.isContentEditable) return;
      const map: Record<string, () => void> = {
        t: () => set({ range: 'today' }), y: () => set({ range: 'yesterday' }), w: () => set({ range: '7d' }), m: () => set({ range: '30d' }), q: () => set({ range: '90d' }), a: () => set({ range: 'all' }),
        c: () => set({ compare: compare ? '0' : null }), l: () => set({ view: view === 'live' ? null : 'live' }), s: () => set({ view: view === 'sources' ? null : 'sources' }), o: () => set({ view: null }), r: () => reload(),
      };
      const fn = map[e.key.toLowerCase()]; if (fn) { e.preventDefault(); fn(); }
      if (e.key === 'Escape' && Object.keys(filters).length) set(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));
    };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [set, compare, view, reload, filters]);

  const t = data?.totals;
  const series: any[] = data?.series || [];
  const rangeLabel = range === 'custom' ? 'Custom range' : RANGES.find((r) => r.key === range)?.label;
  const exportAll = () => {
    if (!data) return;
    download(`neeco-analytics-${istYmd(from)}_${istYmd(new Date(to.getTime() - 1))}.csv`, toCsv(series.map((r) => ({ period: r.t, visitors: r.visitors, visits: r.sessions, pageviews: r.views, bounce_rate: r.bounce, visit_duration_s: r.duration, prev_visitors: r.p_visitors, prev_pageviews: r.p_views }))));
  };

  return (
    <div>
      {/* Header */}
      <div className="relative z-20 -mx-4 mb-5 lg:sticky border-b border-slate-200/80 bg-slate-50/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <div className="mr-auto min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-ink sm:text-2xl"><BarChart3 className="h-6 w-6 text-primary" />Analytics</h1>
            <p className="text-xs text-slate-500">{view === 'live' ? 'Realtime · last 30 minutes' : `${view === 'sources' ? 'Traffic sources · ' : ''}${fmtRange(from, to)} · IST`}</p>
          </div>
          <div className="flex rounded-xl bg-white p-1 text-sm shadow-sm ring-1 ring-slate-200">
            <button onClick={() => set({ view: null })} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${view === 'overview' ? 'bg-primary text-white' : 'text-slate-600 hover:text-ink'}`}><Activity className="h-4 w-4" />Overview</button>
            <button onClick={() => set({ view: 'sources' })} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${view === 'sources' ? 'bg-primary text-white' : 'text-slate-600 hover:text-ink'}`}><Share2 className="h-4 w-4" />Sources</button>
            <button onClick={() => set({ view: 'live' })} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${view === 'live' ? 'bg-emerald-500 text-white' : 'text-slate-600 hover:text-ink'}`}>
              <span className="relative flex h-2 w-2"><span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${live?.live ? 'animate-ping bg-emerald-400' : ''}`} /><span className={`relative inline-flex h-2 w-2 rounded-full ${view === 'live' ? 'bg-white' : 'bg-emerald-500'}`} /></span>
              {live ? `${live.live} live` : 'Live'}
            </button>
          </div>
          {view !== 'live' && <>
            <div className="relative">
              <button onClick={() => setRangeOpen((o) => !o)} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm ring-1 ring-slate-200 hover:ring-primary/50"><CalendarDays className="h-4 w-4 text-primary" />{rangeLabel}<ChevronDown className="h-4 w-4 text-slate-400" /></button>
              {rangeOpen && <RangeMenu range={range} custom={custom} onClose={() => setRangeOpen(false)} onPick={(p) => { set(p); setRangeOpen(false); }} />}
            </div>
            <button onClick={() => set({ compare: compare ? '0' : null })} title="Compare with previous period (C)" className={`rounded-xl px-3 py-2 text-sm font-semibold shadow-sm ring-1 transition ${compare ? 'bg-ink text-white ring-ink' : 'bg-white text-slate-600 ring-slate-200 hover:text-ink'}`}>Compare</button>
            <button onClick={exportAll} title="Export CSV" className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:text-ink"><Download className="h-4 w-4" /></button>
            <button onClick={reload} title="Refresh (R)" className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:text-ink"><RefreshCw className={`h-4 w-4 ${loading && data ? 'animate-spin' : ''}`} /></button>
          </>}
        </div>
        {view !== 'live' && Object.keys(filters).length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(Object.entries(filters) as [FilterKey, string][]).map(([k, v]) => (
              <button key={k} onClick={() => set({ [k]: null })} className="group flex items-center gap-1.5 rounded-full bg-primary/10 py-1 pl-3 pr-2 text-xs font-semibold text-primary hover:bg-primary/15">
                <span className="text-primary/70">{FILTER_LABEL[k]} is</span><span className="max-w-[200px] truncate">{v}</span><X className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
              </button>
            ))}
            <button onClick={() => set(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))} className="text-xs font-semibold text-slate-500 hover:text-ink">Clear all</button>
          </div>
        )}
      </div>

      {view === 'live' ? <Realtime live={live} /> : view === 'sources' ? <Sources from={from} to={to} filters={filters} bucket={bucket} compare={compare} onFilter={onFilter} /> : error ? (
        <div className="card p-8 text-center text-sm text-red-600">Could not load analytics: {error}<button onClick={reload} className="btn-ghost mx-auto mt-4 !py-2">Try again</button></div>
      ) : !data ? <Skeleton /> : (
        <div className={`space-y-5 transition-opacity duration-300 ${loading ? 'opacity-70' : ''}`}>
          {/* KPI strip + chart */}
          <div className="card overflow-hidden">
            <div className="grid grid-cols-2 border-b border-slate-100 sm:grid-cols-3 xl:grid-cols-6">
              {METRICS.map((m) => {
                const cur = m.total(t), prev = m.total(t, true);
                const d = pct(cur, prev);
                const good = d == null || d === 0 ? null : m.invert ? d < 0 : d > 0;
                const active = m.key === metric.key;
                return (
                  <button key={m.key} onClick={() => set({ metric: m.key === 'visitors' ? null : m.key })} className={`relative border-b border-r border-slate-100 p-4 text-left transition hover:bg-slate-50 sm:p-5 ${active ? 'bg-primary/[0.04]' : ''}`}>
                    {active && <span className="absolute inset-x-0 top-0 h-[3px] bg-primary" />}
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><m.icon className={`h-3.5 w-3.5 ${active ? 'text-primary' : ''}`} />{m.label}</div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <span className="font-display text-2xl font-extrabold tabular-nums text-ink sm:text-[28px]">{m.fmt(cur)}</span>
                      <Sparkline values={series.map((r) => m.get(r))} className={`mb-1 h-7 w-16 ${active ? 'text-primary' : 'text-slate-300'}`} />
                    </div>
                    <div className="mt-1 h-4 text-xs">
                      {compare && (d == null ? <span className="text-slate-400">{prev == null || !prev ? 'no prior data' : ''}</span> : (
                        <span className={`inline-flex items-center gap-0.5 font-semibold ${good == null ? 'text-slate-400' : good ? 'text-emerald-600' : 'text-red-500'}`}>{d > 0 ? <TrendingUp className="h-3 w-3" /> : d < 0 ? <TrendingDown className="h-3 w-3" /> : null}{d > 0 ? '+' : ''}{d}%<span className="ml-1 font-normal text-slate-400">vs {m.fmt(prev)}</span></span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <h3 className="mr-auto font-bold text-ink">{metric.label}</h3>
                {compare && <div className="flex items-center gap-4 text-xs text-slate-500"><span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-primary" />This period</span><span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t-2 border-dashed border-slate-400" />Previous</span></div>}
                {allowed.length > 1 && <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">{allowed.map((b) => <button key={b} onClick={() => set({ by: b })} className={`rounded-md px-2.5 py-1 font-semibold ${bucket === b ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink'}`}>{BUCKET_LABEL[b]}</button>)}</div>}
              </div>
              <MainChart series={series} metric={metric} bucket={bucket} compare={compare} />
            </div>
          </div>

          <Insights data={data} metric={metric} bucket={bucket} />

          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Pages" filters={filters} onFilter={onFilter} tabs={[
              { key: 'pages', label: 'Top pages', rows: data.pages, filterKey: 'page', metricKey: 'visitors', cols: [
                { key: 'visitors', label: 'Visitors' }, { key: 'views', label: 'Views' }, { key: 'time', label: 'Avg. time', fmt: (v) => dur(v) }, { key: 'scroll', label: 'Scroll', fmt: (v) => (v == null ? '—' : `${v}%`) },
              ] },
              { key: 'entry', label: 'Entry', rows: data.entry, filterKey: 'page', metric: 'Visits', cols: [{ key: 'views', label: 'Visits' }, { key: 'bounce', label: 'Bounce', fmt: (v) => `${v}%` }] },
              { key: 'exit', label: 'Exit', rows: data.exit, filterKey: 'page', metric: 'Exits', cols: [{ key: 'views', label: 'Exits' }] },
            ]} />
            <Panel title="Sources" filters={filters} onFilter={onFilter} action={<button onClick={() => set({ view: 'sources' })} className="ml-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">Full report →</button>} tabs={[
              { key: 'channels', label: 'Channels', rows: data.channels, filterKey: 'channel', icon: (r) => <ChannelIcon k={r.k} />, cols: [{ key: 'views', label: 'Visitors' }, { key: 'pageviews', label: 'Views' }] },
              { key: 'sources', label: 'Sources', rows: data.sources, filterKey: 'source', icon: (r) => <BrandIcon name={r.k} size={18} />, cols: [{ key: 'views', label: 'Visitors' }, { key: 'pageviews', label: 'Views' }, { key: 'channel', label: 'Channel', fmt: (v) => v }] },
              { key: 'campaigns', label: 'Campaigns', rows: data.campaigns, filterKey: 'campaign', empty: 'Add ?utm_campaign=… to links you share to track campaigns' },
            ]} />
            <Panel title="Locations" filters={filters} onFilter={onFilter} tabs={[
              { key: 'countries', label: 'Countries', rows: data.countries, filterKey: 'country', icon: (r) => <Flag cc={r.cc} /> },
              { key: 'regions', label: 'Regions', rows: data.regions, filterKey: 'region', icon: (r) => <Flag cc={r.cc} /> },
              { key: 'cities', label: 'Cities', rows: data.cities, filterKey: 'city', icon: (r) => <Flag cc={r.cc} />, name: (r) => <>{r.k}{r.region ? <span className="ml-1 text-slate-400">{r.region}</span> : null}</> },
            ]} />
            <Panel title="Devices" filters={filters} onFilter={onFilter} tabs={[
              { key: 'devices', label: 'Device', rows: data.devices, filterKey: 'device', icon: (r) => <span className="text-slate-500"><DeviceIcon d={r.k} className="h-4 w-4" /></span> },
              { key: 'browsers', label: 'Browser', rows: data.browsers, filterKey: 'browser' },
              { key: 'os', label: 'OS', rows: data.os, filterKey: 'os' },
              { key: 'screens', label: 'Screen', rows: data.screens, empty: 'Collecting from today' },
              { key: 'langs', label: 'Language', rows: data.langs, filterKey: 'lang', empty: 'Collecting from today' },
            ]} />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Audience data={data} />
            <div className="card p-5 lg:col-span-2"><h3 className="mb-4 font-bold text-ink">When people visit <span className="text-xs font-normal text-slate-400">page views by weekday and hour, IST</span></h3><Heatmap cells={data.heatmap || []} /></div>
          </div>

          <Goals data={data} filters={filters} onFilter={onFilter} visitors={t?.visitors || 0} />

          <p className="pb-4 text-center text-xs text-slate-400">Privacy-friendly: no cookies, no personal data. Bots and your own admin visits are excluded. Shortcuts: T today · Y yesterday · W week · M month · A all · C compare · S sources · L live · R refresh · Esc clear filters</p>
        </div>
      )}
    </div>
  );
}

function RangeMenu({ range, custom, onPick, onClose }: { range: RangeKey; custom: { from: string; to: string }; onPick: (p: Record<string, string | null>) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const today = istYmd(new Date());
  const [f, setF] = useState(custom.from || istYmd(new Date(Date.now() - 6 * 864e5)));
  const [to, setTo] = useState(custom.to || today);
  useEffect(() => { const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); }; setTimeout(() => document.addEventListener('mousedown', h)); return () => document.removeEventListener('mousedown', h); }, [onClose]);
  const keys: Record<string, string> = { today: 'T', yesterday: 'Y', '7d': 'W', '30d': 'M', '90d': 'Q', all: 'A' };
  return (
    <div ref={ref} className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-slate-200">
      {RANGES.map((r) => <button key={r.key} onClick={() => onPick({ range: r.key === '30d' ? null : r.key, from: null, to: null })} className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm ${range === r.key ? 'bg-primary/10 font-semibold text-primary' : 'text-ink hover:bg-slate-100'}`}>{r.label}{keys[r.key] ? <kbd className="rounded bg-slate-100 px-1.5 text-[10px] text-slate-500">{keys[r.key]}</kbd> : null}</button>)}
      <div className="mt-1 border-t border-slate-100 p-2 pt-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Custom range</div>
        <div className="grid grid-cols-2 gap-2"><input type="date" className="input !px-2 !py-1.5 text-xs" value={f} min={SITE_START} max={today} onChange={(e) => setF(e.target.value)} /><input type="date" className="input !px-2 !py-1.5 text-xs" value={to} min={SITE_START} max={today} onChange={(e) => setTo(e.target.value)} /></div>
        <button onClick={() => onPick({ range: 'custom', from: f, to })} className="btn-primary mt-2 w-full !py-2 text-sm">Apply</button>
      </div>
    </div>
  );
}

function Insights({ data, metric, bucket }: { data: any; metric: Metric; bucket: Bucket }) {
  const t = data.totals;
  const items: { icon: any; text: React.ReactNode }[] = [];
  const s: any[] = (data.series || []).filter((r: any) => r.views > 0);
  if (s.length > 1) { const best = s.reduce((a, b) => (b.visitors > a.visitors ? b : a)); items.push({ icon: TrendingUp, text: <>Best {bucket === 'hour' ? 'hour' : bucket}: <b className="text-ink">{fmtBucket(best.t, bucket, true)}</b> with {full(best.visitors)} visitors</> }); }
  const topSrc = (data.sources || []).find((x: any) => x.k !== 'Direct');
  if (topSrc) items.push({ icon: Link2, text: <>Top referrer: <b className="text-ink">{topSrc.k}</b> sent {full(topSrc.views)} visitor{topSrc.views === 1 ? '' : 's'}</> });
  const topPage = data.pages?.[0];
  if (topPage) items.push({ icon: Eye, text: <>Most visited: <b className="text-ink">{topPage.k}</b> ({full(topPage.visitors)} visitors)</> });
  const mob = (data.devices || []).find((d: any) => d.k === 'Mobile'); const devTotal = (data.devices || []).reduce((a: number, d: any) => a + d.views, 0);
  if (mob && devTotal) items.push({ icon: Users, text: <><b className="text-ink">{Math.round((mob.views / devTotal) * 100)}%</b> of visitors are on mobile</> });
  const conv = (data.events || []).find((e: any) => e.name === 'Form submitted');
  if (conv && t.visitors) items.push({ icon: Sparkles, text: <><b className="text-ink">{((conv.visitors / t.visitors) * 100).toFixed(1)}%</b> of visitors submitted a form</> });
  if (!items.length) return null;
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {items.map((it, i) => <div key={i} className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600"><span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10 text-primary"><it.icon className="h-3.5 w-3.5" /></span><span>{it.text}</span></div>)}
    </div>
  );
}

function Audience({ data }: { data: any }) {
  const nv = data.new_visitors || 0, rv = data.returning_visitors || 0, tot = nv + rv;
  const pages: any[] = data.pages || [];
  const withTime = pages.filter((p) => p.time != null);
  const avgTime = withTime.length ? withTime.reduce((a, p) => a + p.time * p.views, 0) / withTime.reduce((a, p) => a + p.views, 0) : null;
  const withScroll = pages.filter((p) => p.scroll != null);
  const avgScroll = withScroll.length ? withScroll.reduce((a, p) => a + p.scroll * p.views, 0) / withScroll.reduce((a, p) => a + p.views, 0) : null;
  return (
    <div className="card p-5">
      <h3 className="mb-4 font-bold text-ink">Audience</h3>
      <div className="flex items-center gap-5">
        <div className="relative shrink-0">
          <Donut parts={[{ label: 'New', value: nv, color: 'rgb(var(--primary))' }, { label: 'Returning', value: rv, color: '#f59e0b' }]} size={112} />
          <div className="absolute inset-0 grid place-items-center text-center"><div><div className="text-lg font-extrabold text-ink">{tot ? Math.round((rv / tot) * 100) : 0}%</div><div className="text-[10px] text-slate-400">return</div></div></div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-primary" />New <b className="ml-auto pl-4 tabular-nums text-ink">{full(nv)}</b></div>
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" />Returning <b className="ml-auto pl-4 tabular-nums text-ink">{full(rv)}</b></div>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
        <div><div className="text-xl font-bold text-ink">{dur(avgTime)}</div><div className="text-xs text-slate-500">avg. time on page</div></div>
        <div><div className="text-xl font-bold text-ink">{avgScroll == null ? '—' : `${Math.round(avgScroll)}%`}</div><div className="text-xs text-slate-500">avg. scroll depth</div></div>
      </div>
      {avgTime == null && <p className="mt-3 text-[11px] text-slate-400">Time and scroll are recorded for visits from 15 Oct 2026.</p>}
    </div>
  );
}

function Goals({ data, filters, onFilter, visitors }: { data: any; filters: Filters; onFilter: (k: FilterKey, v: string) => void; visitors: number }) {
  const cr = (v: number) => (visitors ? `${((v / visitors) * 100).toFixed(1)}%` : '—');
  const ev = (data.events || []).map((e: any) => ({ ...e, k: e.name, cr: visitors ? e.visitors / visitors : 0 }));
  const labels = (data.event_labels || []).map((e: any) => ({ ...e, k: `${e.name}: ${e.k}`, label: e.k }));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Goals & actions" filters={filters} onFilter={onFilter} tabs={[
        { key: 'events', label: 'Actions', rows: ev, metricKey: 'visitors', icon: (r) => <span className="text-primary"><EventIcon name={r.k} className="h-4 w-4" /></span>, name: (r) => <>{r.k}<span className="ml-2 text-xs font-normal text-slate-400">{cr(r.visitors)}</span></>, empty: 'No clicks on call, WhatsApp, email, downloads or forms yet', cols: [{ key: 'visitors', label: 'Visitors' }, { key: 'count', label: 'Total' }, { key: 'cr', label: 'Conversion', fmt: (v) => `${(v * 100).toFixed(1)}%` }] },
        { key: 'labels', label: 'Details', rows: labels, metricKey: 'count', metric: 'Total', icon: (r) => <span className="text-primary"><EventIcon name={r.name} className="h-4 w-4" /></span>, name: (r) => <>{r.label}<span className="ml-2 text-xs font-normal text-slate-400">{r.name}</span></>, cols: [{ key: 'count', label: 'Total' }, { key: 'visitors', label: 'Visitors' }] },
      ]} />
      <Panel title="Form submissions" filters={filters} onFilter={onFilter} tabs={[
        { key: 'forms', label: 'Form', rows: data.forms || [], metricKey: 'count', metric: 'Submissions', empty: 'No form submissions in this period', icon: () => <span className="text-primary"><Send2 /></span>, cols: [{ key: 'count', label: 'Submissions' }] },
      ]} />
    </div>
  );
}
const Send2 = () => <Mail className="h-4 w-4" />;

function Skeleton() {
  return (
    <div className="space-y-5">
      <div className="h-[420px] animate-pulse rounded-3xl bg-slate-200/60" />
      <div className="grid gap-5 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-72 animate-pulse rounded-3xl bg-slate-200/60" />)}</div>
    </div>
  );
}
