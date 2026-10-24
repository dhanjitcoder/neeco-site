'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: '365d', label: '12 months' },
] as const;
export type RangeKey = (typeof RANGES)[number]['key'];

function istMidnight(daysAgo: number) {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600e3);
  const d = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - daysAgo) - 5.5 * 3600e3;
  return new Date(d);
}

export function useStats(range: RangeKey) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    const days = range === 'today' ? 0 : parseInt(range) - 1;
    const from = istMidnight(days);
    const to = istMidnight(-1);
    const { data, error } = await createClient().rpc('traffic_stats', { p_from: from.toISOString(), p_to: to.toISOString() });
    if (!error) setStats(data);
    setLoading(false);
  }, [range]);
  useEffect(() => { setLoading(true); load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  return { stats, loading, reload: load };
}

export function delta(cur: number, prev: number) {
  if (!prev) return cur ? 100 : 0;
  return Math.round(((cur - prev) / prev) * 100);
}
