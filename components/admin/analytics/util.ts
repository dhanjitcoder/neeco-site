'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export type Bucket = 'hour' | 'day' | 'week' | 'month';
export type RangeKey = 'today' | 'yesterday' | '7d' | '30d' | '90d' | '12m' | 'all' | 'custom';
export const RANGES: { key: RangeKey; label: string; short: string }[] = [
  { key: 'today', label: 'Today', short: 'Today' },
  { key: 'yesterday', label: 'Yesterday', short: 'Yest.' },
  { key: '7d', label: 'Last 7 days', short: '7D' },
  { key: '30d', label: 'Last 30 days', short: '30D' },
  { key: '90d', label: 'Last 90 days', short: '90D' },
  { key: '12m', label: 'Last 12 months', short: '12M' },
  { key: 'all', label: 'All time', short: 'All' },
];
export const FILTER_KEYS = ['page', 'channel', 'source', 'campaign', 'country', 'region', 'city', 'device', 'browser', 'os', 'lang'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export type Filters = Partial<Record<FilterKey, string>>;
export const FILTER_LABEL: Record<FilterKey, string> = { page: 'Page', channel: 'Channel', source: 'Source', campaign: 'Campaign', country: 'Country', region: 'Region', city: 'City', device: 'Device', browser: 'Browser', os: 'OS', lang: 'Language' };

const IST = 5.5 * 3600e3;
const DAY = 864e5;
/** UTC instant of IST midnight `daysAgo` days ago (negative = future). */
export function istMidnight(daysAgo: number, base = Date.now()) {
  const ist = new Date(base + IST);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - daysAgo) - IST);
}
/** Parse a YYYY-MM-DD date as IST midnight */
export function istDate(d: string) { return new Date(new Date(d + 'T00:00:00+05:30').getTime()); }
export function istYmd(dt: Date) { const x = new Date(dt.getTime() + IST); return x.toISOString().slice(0, 10); }
export const SITE_START = '2026-10-14';

export function rangeBounds(key: RangeKey, custom?: { from: string; to: string }) {
  let from: Date, to: Date;
  switch (key) {
    case 'today': from = istMidnight(0); to = istMidnight(-1); break;
    case 'yesterday': from = istMidnight(1); to = istMidnight(0); break;
    case '7d': from = istMidnight(6); to = istMidnight(-1); break;
    case '30d': from = istMidnight(29); to = istMidnight(-1); break;
    case '90d': from = istMidnight(89); to = istMidnight(-1); break;
    case '12m': { const ist = new Date(Date.now() + IST); from = new Date(Date.UTC(ist.getUTCFullYear() - 1, ist.getUTCMonth() + 1, 1) - IST); to = istMidnight(-1); break; }
    case 'all': from = istDate(SITE_START); to = istMidnight(-1); break;
    default: {
      const f = custom?.from || istYmd(new Date()); const t = custom?.to || f;
      from = istDate(f < t ? f : t); to = new Date(istDate(f < t ? t : f).getTime() + DAY);
    }
  }
  return { from, to };
}
export function bucketsFor(from: Date, to: Date): Bucket[] {
  const days = (to.getTime() - from.getTime()) / DAY;
  if (days <= 2) return ['hour', 'day'].filter((b) => b !== 'day' || days > 1) as Bucket[];
  if (days <= 31) return ['day', 'week'];
  if (days <= 120) return ['day', 'week', 'month'];
  return ['week', 'month'];
}
export function defaultBucket(from: Date, to: Date): Bucket {
  const days = (to.getTime() - from.getTime()) / DAY;
  return days <= 2 ? 'hour' : days <= 120 ? 'day' : 'month';
}

export function useReport(from: Date, to: Date, filters: Filters, bucket: Bucket) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = `${from.toISOString()}|${to.toISOString()}|${JSON.stringify(filters)}|${bucket}`;
  const seq = useRef(0);
  const cache = useRef(new Map<string, any>());
  const load = useCallback(async (quiet = false) => {
    const n = ++seq.current;
    const hit = cache.current.get(key);
    if (hit) setData(hit);
    if (!quiet) setLoading(true);
    const { data: d, error: e } = await createClient().rpc('analytics_report', { p_from: from.toISOString(), p_to: to.toISOString(), p_filters: filters, p_bucket: bucket });
    if (n !== seq.current) return;
    if (e) setError(e.message); else { setError(''); cache.current.set(key, d); setData(d); }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(true), 60000);
    const f = () => load(true);
    window.addEventListener('focus', f);
    return () => { clearInterval(t); window.removeEventListener('focus', f); };
  }, [load]);
  return { data, loading, error, reload: () => load() };
}

export function useLive(enabled = true, every = 5000) {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    if (!enabled) return;
    let stop = false;
    const go = async () => { const { data: d } = await createClient().rpc('analytics_live'); if (!stop && d) setData(d); };
    go();
    const t = setInterval(() => document.visibilityState === 'visible' && go(), every);
    return () => { stop = true; clearInterval(t); };
  }, [enabled, every]);
  return data;
}

export const nf = (n: number | null | undefined) => (n == null ? '—' : n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(n).toLocaleString('en-IN'));
export const full = (n: number | null | undefined) => (n == null ? '—' : Math.round(n).toLocaleString('en-IN'));
export function dur(sec: number | null | undefined) {
  if (sec == null) return '—';
  sec = Math.round(sec);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60), s = sec % 60;
  if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
export function pct(cur: number | null | undefined, prev: number | null | undefined) {
  if (cur == null || prev == null) return null;
  if (!prev) return cur ? null : 0;
  return Math.round(((cur - prev) / prev) * 100);
}
export const ago = (d: string | number) => {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 10) return 'just now'; if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
export const bucketDate = (t: string) => new Date(t + ':00+05:30');
export function fmtBucket(t: string, b: Bucket, long = false) {
  const d = bucketDate(t);
  const o: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Kolkata' };
  if (b === 'hour') return d.toLocaleString('en-IN', { ...o, hour: 'numeric', ...(long ? { day: 'numeric', month: 'short' } : {}) });
  if (b === 'month') return d.toLocaleDateString('en-IN', { ...o, month: long ? 'long' : 'short', year: long ? 'numeric' : '2-digit' });
  if (b === 'week') return (long ? 'Week of ' : '') + d.toLocaleDateString('en-IN', { ...o, day: 'numeric', month: 'short' });
  return d.toLocaleDateString('en-IN', { ...o, day: 'numeric', month: 'short', ...(long ? { weekday: 'short', year: 'numeric' } : {}) });
}
export function fmtRange(from: Date, to: Date) {
  const o: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' };
  const a = from.toLocaleDateString('en-IN', o), b = new Date(to.getTime() - 1).toLocaleDateString('en-IN', o);
  return a === b ? a : `${a} – ${b}`;
}
export const flag = (cc?: string | null) => (cc && /^[A-Za-z]{2}$/.test(cc) ? `https://flagcdn.com/w40/${cc.toLowerCase()}.png` : '');
export const favicon = (host: string) => `https://icons.duckduckgo.com/ip3/${host}.ico`;

export function toCsv(rows: Record<string, any>[]) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v: any) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}
export function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
