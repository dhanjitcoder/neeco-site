'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Copy, Check, Download, Info, Link2, Search, TrendingDown, TrendingUp, Sparkles, Wand2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Panel } from './Panel';
import { Donut } from './charts';
import { BrandIcon, brandColor, colorFor } from './brands';
import { nf, full, dur, pct, fmtBucket, toCsv, download, istYmd, type Bucket, type Filters, type FilterKey } from './util';

export const CHANNEL_COLOR: Record<string, string> = {
  Direct: '#94A3B8', 'Organic Search': '#4285F4', 'Paid Search': '#1D4ED8', 'Organic Social': '#E4405F', 'Paid Social': '#BE123C',
  Messaging: '#25D366', 'Organic Video': '#FF0000', 'AI Assistants': '#10A37F', Email: '#F59E0B', Referral: '#8B5CF6', 'Offline / QR': '#0F172A',
};
const chColor = (c: string) => CHANNEL_COLOR[c] || colorFor(c);
const PINNED = ['WhatsApp', 'Facebook', 'Instagram', 'YouTube', 'X (Twitter)', 'LinkedIn', 'Telegram', 'Google'];
const GOALS_HINT = 'A conversion is a visit with a phone call, WhatsApp, email click or form submission.';

function useSources(from: Date, to: Date, filters: Filters, bucket: Bucket) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = `${from.toISOString()}|${to.toISOString()}|${JSON.stringify(filters)}|${bucket}`;
  const seq = useRef(0);
  useEffect(() => {
    const go = async (quiet = false) => {
      const n = ++seq.current;
      if (!quiet) setLoading(true);
      const { data: d, error: e } = await createClient().rpc('analytics_sources', { p_from: from.toISOString(), p_to: to.toISOString(), p_filters: filters, p_bucket: bucket });
      if (n !== seq.current) return;
      if (e) setError(e.message); else { setError(''); setData(d); }
      setLoading(false);
    };
    go();
    const t = setInterval(() => document.visibilityState === 'visible' && go(true), 60000);
    return () => clearInterval(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, loading, error };
}

const Delta = ({ cur, prev, show }: { cur: number; prev: number; show: boolean }) => {
  if (!show) return null;
  const d = pct(cur, prev);
  if (d == null) return cur ? <span className="text-[11px] font-semibold text-emerald-600">new</span> : null;
  if (d === 0) return <span className="text-[11px] text-slate-400">±0%</span>;
  return <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${d > 0 ? 'text-emerald-600' : 'text-red-500'}`}>{d > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{d > 0 ? '+' : ''}{d}%</span>;
};

export default function Sources({ from, to, filters, bucket, compare, onFilter }: { from: Date; to: Date; filters: Filters; bucket: Bucket; compare: boolean; onFilter: (k: FilterKey, v: string) => void }) {
  const { data, loading, error } = useSources(from, to, filters, bucket);
  if (error) return <div className="card p-8 text-center text-sm text-red-600">Could not load sources: {error}</div>;
  if (!data) return <div className="space-y-5"><div className="h-40 animate-pulse rounded-3xl bg-slate-200/60" /><div className="h-80 animate-pulse rounded-3xl bg-slate-200/60" /></div>;
  const t = data.totals || {};
  const plats: any[] = data.platforms || [];
  const byName = Object.fromEntries(plats.map((p) => [p.k, p]));
  const sessions = t.sessions || 0;
  const share = (n: number) => (sessions ? Math.round((n / sessions) * 100) : 0);
  const directPct = share(t.direct || 0);

  return (
    <div className={`space-y-5 transition-opacity ${loading ? 'opacity-70' : ''}`}>
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Visits" value={full(sessions)} sub={<Delta cur={sessions} prev={t.p_sessions || 0} show={compare} />} />
        <Stat label="Sources" value={full(plats.filter((p) => p.sessions > 0).length)} sub={<span className="text-[11px] text-slate-400">platforms & sites sent visits</span>} />
        <Stat label="Direct / unknown" value={`${directPct}%`} sub={<span className="text-[11px] text-slate-400">{full(t.direct)} visits had no source</span>} />
        <Stat label="Conversions" value={full(t.conversions)} sub={<span className="text-[11px] text-slate-400" title={GOALS_HINT}>{sessions ? ((t.conversions / sessions) * 100).toFixed(1) : '0.0'}% of visits</span>} />
      </div>

      {/* Platform cards */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-bold text-ink">Social, messaging & search apps</h3>
          <span className="text-xs text-slate-400">Click a platform to filter the whole report</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[...PINNED, ...plats.filter((p) => !PINNED.includes(p.k) && p.k !== 'Direct' && p.sessions > 0).slice(0, 4).map((p) => p.k)].map((k) => {
            const p = byName[k] || { k, sessions: 0, visitors: 0, p_sessions: 0, conversions: 0 };
            const active = filters.source === k;
            return (
              <button key={k} onClick={() => onFilter('source', k)} className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${active ? 'border-primary ring-2 ring-primary/30' : 'border-slate-200 bg-white'} ${p.sessions ? '' : 'opacity-60 hover:opacity-100'}`}>
                <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: brandColor(k), width: `${Math.max(share(p.sessions), p.sessions ? 4 : 0)}%` }} />
                <div className="flex items-center gap-2"><BrandIcon name={k} size={26} /><span className="truncate text-sm font-semibold text-ink">{k}</span></div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <div><div className="font-display text-2xl font-extrabold tabular-nums text-ink">{full(p.sessions)}</div><div className="text-[11px] text-slate-500">{p.sessions === 1 ? 'visit' : 'visits'} · {full(p.visitors)} {p.visitors === 1 ? 'person' : 'people'}</div></div>
                  <div className="text-right"><div className="text-xs font-semibold text-slate-500">{share(p.sessions)}%</div><Delta cur={p.sessions} prev={p.p_sessions} show={compare} /></div>
                </div>
              </button>
            );
          })}
        </div>
        {directPct >= 40 && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-800"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />WhatsApp chats, Instagram DMs and many apps hide where a click came from, so those visits land in Direct. Share tagged links from the link builder below and they'll show up under the right app.</p>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2"><SourceTrend data={data} bucket={bucket} /></div>
        <div className="card p-5"><Channels rows={data.channels || []} total={sessions} filters={filters} onFilter={onFilter} compare={compare} /></div>
      </div>

      <SourceTable rows={plats} total={sessions} filters={filters} onFilter={onFilter} compare={compare} from={from} to={to} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Campaigns & links" filters={filters} onFilter={onFilter} tabs={[
          { key: 'campaigns', label: 'Campaigns', metric: 'Visits', metricKey: 'sessions', rows: (data.campaigns || []).map((c: any) => ({ ...c, k: `${c.k} · ${c.source}${c.medium ? ' / ' + c.medium : ''}${c.content ? ' · ' + c.content : ''}`, campaign: c.k })),
            icon: (r) => <BrandIcon name={r.source} size={18} />, name: (r) => <>{r.campaign}{' '}<span className="ml-1 text-xs font-normal text-slate-400">{r.source}{r.medium ? ` / ${r.medium}` : ''}{r.content ? ` · ${r.content}` : ''}</span></>,
            empty: 'No tagged links used yet. Build one below.', cols: [{ key: 'sessions', label: 'Visits' }, { key: 'visitors', label: 'Visitors' }, { key: 'views', label: 'Views' }, { key: 'conversions', label: 'Conversions' }] },
          { key: 'referrers', label: 'Referring pages', metric: 'Visits', metricKey: 'sessions', rows: data.referrers || [], icon: (r) => <BrandIcon name={r.source} size={18} />, empty: 'No referring pages in this period', cols: [{ key: 'sessions', label: 'Visits' }, { key: 'visitors', label: 'Visitors' }, { key: 'conversions', label: 'Conversions' }] },
        ]} />
        <Panel title="Landing pages by source" filters={filters} onFilter={onFilter} tabs={[
          { key: 'landing', label: 'Landing page', metric: 'Visits', metricKey: 'sessions', rows: (data.landing || []).map((l: any) => ({ ...l, k: `${l.k} ← ${l.source}`, page: l.k })), icon: (r) => <BrandIcon name={r.source} size={18} />,
            name: (r) => <>{r.page}{' '}<span className="ml-1 text-xs font-normal text-slate-400">from {r.source}</span></>, cols: [{ key: 'sessions', label: 'Visits' }, { key: 'conversions', label: 'Conversions' }] },
          { key: 'apps', label: 'In-app browsers', metric: 'Visits', metricKey: 'sessions', rows: (data.apps || []).map((a: any) => ({ ...a, k: a.k === 'Android WebView' ? 'Other Android app' : a.k })), icon: (r) => <BrandIcon name={r.k} size={18} />, empty: 'No visits from in-app browsers yet (Instagram, Facebook, LinkedIn…)', cols: [{ key: 'sessions', label: 'Visits' }, { key: 'visitors', label: 'Visitors' }] },
        ]} />
      </div>

      <LinkBuilder />
    </div>
  );
}

const Stat = ({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) => (
  <div className="card p-4"><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-ink">{value}</div><div className="mt-0.5 h-4">{sub}</div></div>
);

function SourceTrend({ data, bucket }: { data: any; bucket: Bucket }) {
  const keys: string[] = [...(data.top || [])];
  const series: any[] = data.series || [];
  if (series.some((r) => r.v?.Other)) keys.push('Other');
  const max = Math.max(1, ...series.map((r) => keys.reduce((a, k) => a + (r.v?.[k] || 0), 0)));
  const [hover, setHover] = useState<number | null>(null);
  const h = hover != null ? series[hover] : null;
  const color = (k: string) => (k === 'Other' ? '#CBD5E1' : brandColor(k));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <h3 className="mr-auto font-bold text-ink">Visits by source over time</h3>
        {keys.map((k) => <span key={k} className="flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: color(k) }} />{k}</span>)}
      </div>
      {!keys.length ? <p className="grid h-56 place-items-center text-sm text-slate-400">No visits in this period</p> : (
        <div className="relative">
          <div className="flex h-56 items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
            {series.map((r, i) => {
              const tot = keys.reduce((a, k) => a + (r.v?.[k] || 0), 0);
              return (
                <div key={r.t} className="flex h-full flex-1 cursor-default flex-col justify-end rounded-t" onMouseEnter={() => setHover(i)} style={{ background: hover === i ? 'rgba(148,163,184,.12)' : undefined }}>
                  <div className="flex w-full flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(tot / max) * 100}%` }}>
                    {keys.map((k) => (r.v?.[k] ? <div key={k} style={{ height: `${(r.v[k] / tot) * 100}%`, background: color(k) }} /> : null))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-slate-400"><span>{series[0] && fmtBucket(series[0].t, bucket)}</span><span>{series.length > 2 && fmtBucket(series[Math.floor(series.length / 2)].t, bucket)}</span><span>{series.length > 1 && fmtBucket(series[series.length - 1].t, bucket)}</span></div>
          {h && (
            <div className="pointer-events-none absolute top-0 z-10 min-w-[160px] rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-xl" style={{ left: `${Math.min(70, (hover! / Math.max(1, series.length)) * 100)}%` }}>
              <div className="mb-1 font-semibold">{fmtBucket(h.t, bucket, true)}</div>
              {keys.filter((k) => h.v?.[k]).map((k) => <div key={k} className="flex items-center gap-2"><span className="h-2 w-2 rounded-sm" style={{ background: color(k) }} />{k}<b className="ml-auto pl-3 tabular-nums">{full(h.v[k])}</b></div>)}
              {!keys.some((k) => h.v?.[k]) && <div className="text-white/60">No visits</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Channels({ rows, total, filters, onFilter, compare }: { rows: any[]; total: number; filters: Filters; onFilter: (k: FilterKey, v: string) => void; compare: boolean }) {
  return (
    <div>
      <h3 className="mb-4 font-bold text-ink">Channels</h3>
      <div className="flex justify-center"><div className="relative"><Donut parts={rows.map((r) => ({ label: r.k, value: r.sessions, color: chColor(r.k) }))} size={132} /><div className="absolute inset-0 grid place-items-center text-center"><div><div className="text-xl font-extrabold text-ink">{full(total)}</div><div className="text-[10px] text-slate-400">visits</div></div></div></div></div>
      <div className="mt-4 space-y-1">
        {rows.map((r) => (
          <button key={r.k} onClick={() => onFilter('channel', r.k)} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50 ${filters.channel === r.k ? 'ring-2 ring-primary/40' : ''}`}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: chColor(r.k) }} /><span className="truncate text-ink">{r.k}</span>
            <span className="ml-auto flex items-center gap-2 tabular-nums"><Delta cur={r.sessions} prev={r.p_sessions} show={compare} /><span className="text-xs text-slate-400">{total ? Math.round((r.sessions / total) * 100) : 0}%</span><b className="w-8 text-right text-slate-700">{full(r.sessions)}</b></span>
          </button>
        ))}
      </div>
    </div>
  );
}

type SortKey = 'sessions' | 'visitors' | 'views' | 'bounce' | 'duration' | 'depth' | 'conversions' | 'cr';
function SourceTable({ rows, total, filters, onFilter, compare, from, to }: { rows: any[]; total: number; filters: Filters; onFilter: (k: FilterKey, v: string) => void; compare: boolean; from: Date; to: Date }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: 'sessions', d: -1 });
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => rows.filter((r) => (r.sessions > 0 || r.p_sessions > 0) && (!q || r.k.toLowerCase().includes(q.toLowerCase()) || (r.channel || '').toLowerCase().includes(q.toLowerCase())))
    .map((r) => ({ ...r, cr: r.sessions ? r.conversions / r.sessions : 0 }))
    .sort((a, b) => ((a[sort.k] ?? -1) > (b[sort.k] ?? -1) ? 1 : (a[sort.k] ?? -1) < (b[sort.k] ?? -1) ? -1 : 0) * sort.d), [rows, q, sort]);
  const cols: { k: SortKey; label: string; fmt: (r: any) => React.ReactNode; hide?: string }[] = [
    { k: 'sessions', label: 'Visits', fmt: (r) => full(r.sessions) },
    { k: 'visitors', label: 'Visitors', fmt: (r) => full(r.visitors), hide: 'hidden sm:table-cell' },
    { k: 'views', label: 'Pageviews', fmt: (r) => full(r.views), hide: 'hidden md:table-cell' },
    { k: 'depth', label: 'Pages/visit', fmt: (r) => (r.depth == null ? '—' : r.depth), hide: 'hidden lg:table-cell' },
    { k: 'bounce', label: 'Bounce', fmt: (r) => (r.bounce == null ? '—' : `${r.bounce}%`), hide: 'hidden md:table-cell' },
    { k: 'duration', label: 'Avg. visit', fmt: (r) => dur(r.duration), hide: 'hidden lg:table-cell' },
    { k: 'conversions', label: 'Conv.', fmt: (r) => full(r.conversions), hide: 'hidden sm:table-cell' },
    { k: 'cr', label: 'Conv. rate', fmt: (r) => (r.sessions ? `${(r.cr * 100).toFixed(1)}%` : '—'), hide: 'hidden xl:table-cell' },
  ];
  const exp = () => download(`neeco-sources-${istYmd(from)}_${istYmd(new Date(to.getTime() - 1))}.csv`, toCsv(list.map((r) => ({ source: r.k, channel: r.channel, visits: r.sessions, visitors: r.visitors, pageviews: r.views, pages_per_visit: r.depth, bounce_rate: r.bounce, avg_visit_s: r.duration, conversions: r.conversions, prev_visits: r.p_sessions }))));
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 sm:px-5">
        <h3 className="mr-auto font-bold text-ink">All sources <span className="ml-1 text-xs font-normal text-slate-400">{list.length}</span></h3>
        <label className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5"><Search className="h-4 w-4 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sources…" className="w-36 bg-transparent text-sm outline-none" /></label>
        <button onClick={exp} title="Export CSV" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-ink"><Download className="h-4 w-4" /></button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">
            <th className="px-5 py-2.5 text-left font-semibold">Source</th>
            {cols.map((c) => <th key={c.k} onClick={() => setSort((s) => ({ k: c.k, d: s.k === c.k ? (s.d === 1 ? -1 : 1) : -1 }))} className={`cursor-pointer whitespace-nowrap px-3 py-2.5 text-right font-semibold hover:text-ink ${c.hide || ''}`}>{c.label}{sort.k === c.k ? (sort.d === -1 ? ' ↓' : ' ↑') : ''}</th>)}
            <th className="w-8" />
          </tr></thead>
          <tbody>
            {list.map((r) => {
              const isOpen = open === r.k;
              return [
                <tr key={r.k} className={`border-b border-slate-50 hover:bg-slate-50 ${filters.source === r.k ? 'bg-primary/[0.04]' : ''}`}>
                  <td className="px-5 py-2.5">
                    <button onClick={() => setOpen(isOpen ? null : r.k)} className="flex min-w-0 items-center gap-2.5 text-left">
                      <BrandIcon name={r.k} size={24} />
                      <span className="min-w-0"><span className="block truncate font-semibold text-ink">{r.k}</span>
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-400"><span className="h-1.5 w-1.5 rounded-full" style={{ background: chColor(r.channel) }} />{r.channel}<span>· {total ? Math.round((r.sessions / total) * 100) : 0}%</span>{compare && <Delta cur={r.sessions} prev={r.p_sessions} show />}</span></span>
                    </button>
                  </td>
                  {cols.map((c) => <td key={c.k} className={`whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700 ${c.hide || ''}`}>{c.fmt(r)}</td>)}
                  <td className="pr-3"><button onClick={() => setOpen(isOpen ? null : r.k)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink" aria-label="Details"><ChevronDown className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} /></button></td>
                </tr>,
                isOpen && (
                  <tr key={r.k + '-d'} className="border-b border-slate-100 bg-slate-50/60">
                    <td colSpan={cols.length + 2} className="px-5 py-4">
                      <div className="grid gap-5 sm:grid-cols-3">
                        <div>
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">How we knew</div>
                          <div className="flex flex-wrap gap-1.5">{Object.entries(r.via || {}).map(([k, n]: any) => <span key={k} className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200">{k} <b className="text-ink">{n}</b></span>)}{!Object.keys(r.via || {}).length && <span className="text-xs text-slate-400">—</span>}</div>
                        </div>
                        <div>
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Top landing pages</div>
                          {(r.landing || []).map((l: any) => <div key={l.k} className="flex justify-between gap-3 text-xs"><span className="truncate text-ink">{l.k}</span><b className="tabular-nums text-slate-600">{l.n}</b></div>)}
                          {!(r.landing || []).length && <span className="text-xs text-slate-400">—</span>}
                        </div>
                        <div className="space-y-1 text-xs text-slate-600">
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">At a glance</div>
                          <div>Mobile visits: <b className="text-ink">{r.sessions ? Math.round((r.mobile / r.sessions) * 100) : 0}%</b></div>
                          <div>Previous period: <b className="text-ink">{full(r.p_sessions)}</b> visits</div>
                          <div>Avg. visit: <b className="text-ink">{dur(r.duration)}</b> · {r.depth ?? '—'} pages</div>
                          <button onClick={() => onFilter('source', r.k)} className="mt-2 font-semibold text-primary hover:underline">{filters.source === r.k ? 'Remove filter' : `Filter whole report to ${r.k} →`}</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ),
              ];
            })}
          </tbody>
        </table>
        {!list.length && <p className="py-10 text-center text-sm text-slate-400">{q ? `Nothing matches “${q}”` : 'No visits in this period'}</p>}
      </div>
      <p className="border-t border-slate-100 px-5 py-2.5 text-[11px] text-slate-400">{GOALS_HINT} A visit keeps the source it arrived from.</p>
    </div>
  );
}

const BUILDER: { k: string; label: string; source: string; medium: string; content?: string }[] = [
  { k: 'whatsapp', label: 'WhatsApp message', source: 'whatsapp', medium: 'messaging' },
  { k: 'whatsapp_status', label: 'WhatsApp status', source: 'whatsapp', medium: 'messaging', content: 'status' },
  { k: 'whatsapp_group', label: 'WhatsApp group', source: 'whatsapp', medium: 'messaging', content: 'group' },
  { k: 'facebook', label: 'Facebook post', source: 'facebook', medium: 'social' },
  { k: 'facebook_ad', label: 'Facebook ad (paid)', source: 'facebook', medium: 'paid_social' },
  { k: 'instagram_bio', label: 'Instagram bio', source: 'instagram', medium: 'social', content: 'bio' },
  { k: 'instagram_story', label: 'Instagram story', source: 'instagram', medium: 'social', content: 'story' },
  { k: 'youtube', label: 'YouTube description', source: 'youtube', medium: 'video' },
  { k: 'x', label: 'X (Twitter) post', source: 'x', medium: 'social' },
  { k: 'linkedin', label: 'LinkedIn post', source: 'linkedin', medium: 'social' },
  { k: 'telegram', label: 'Telegram', source: 'telegram', medium: 'messaging' },
  { k: 'gbp', label: 'Google Business Profile', source: 'google_business', medium: 'local' },
  { k: 'qr', label: 'QR code / poster', source: 'qr', medium: 'offline' },
  { k: 'sms', label: 'SMS', source: 'sms', medium: 'messaging' },
  { k: 'email', label: 'Email', source: 'email', medium: 'email' },
];
const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const NAME: Record<string, string> = { whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube', x: 'X (Twitter)', linkedin: 'LinkedIn', telegram: 'Telegram', google_business: 'Google Business Profile', qr: 'QR code', sms: 'SMS', email: 'Email' };

function LinkBuilder() {
  const [kind, setKind] = useState('whatsapp');
  const [page, setPage] = useState('/');
  const [campaign, setCampaign] = useState('');
  const [copied, setCopied] = useState('');
  const b = BUILDER.find((x) => x.k === kind)!;
  const path = '/' + page.trim().replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, '');
  const qs = new URLSearchParams({ utm_source: b.source, utm_medium: b.medium });
  if (campaign.trim()) qs.set('utm_campaign', slug(campaign));
  if (b.content) qs.set('utm_content', b.content);
  const url = `https://www.neeco.live${path === '/' ? '/' : path}?${qs.toString()}`;
  const short = `https://www.neeco.live${path === '/' ? '/' : path}?ref=${b.source}${campaign.trim() ? `&utm_campaign=${slug(campaign)}` : ''}`;
  const copy = async (s: string, which: string) => { try { await navigator.clipboard.writeText(s); } catch {} setCopied(which); setTimeout(() => setCopied(''), 1500); };
  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center gap-2"><Wand2 className="h-5 w-5 text-primary" /><h3 className="font-bold text-ink">Tracked link builder</h3></div>
      <p className="mb-4 text-sm text-slate-500">Use these links when you post or share the site, so every visit is credited to the right app, even when the app hides it.</p>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="text-xs font-semibold text-slate-500">Where you'll share it
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="input mt-1 !py-2 text-sm">{BUILDER.map((x) => <option key={x.k} value={x.k}>{x.label}</option>)}</select>
        </label>
        <label className="text-xs font-semibold text-slate-500">Page
          <input value={page} onChange={(e) => setPage(e.target.value)} placeholder="/ or /services" className="input mt-1 !py-2 text-sm" />
        </label>
        <label className="text-xs font-semibold text-slate-500">Campaign (optional)
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="e.g. Diwali offer" className="input mt-1 !py-2 text-sm" />
        </label>
      </div>
      <div className="mt-4 space-y-2">
        {[{ k: 'full', label: 'Full link', v: url }, { k: 'short', label: 'Short link', v: short }].map((l) => (
          <div key={l.k} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pl-3">
            <BrandIcon name={NAME[b.source] || 'Direct'} size={20} />
            <span className="w-16 shrink-0 text-[11px] font-semibold uppercase text-slate-400">{l.label}</span>
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-700">{l.v}</span>
            <button onClick={() => copy(l.v, l.k)} className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${copied === l.k ? 'bg-emerald-500' : 'bg-primary hover:bg-primary-dark'}`}>{copied === l.k ? <><Check className="h-3.5 w-3.5" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy</>}</button>
          </div>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400"><Sparkles className="h-3 w-3" />Blog share buttons already tag their links automatically. <Link2 className="ml-1 h-3 w-3" />Visits from these links appear as {NAME[b.source]}{campaign.trim() ? ` in the “${slug(campaign)}” campaign` : ''}.</p>
    </div>
  );
}

export { chColor };
