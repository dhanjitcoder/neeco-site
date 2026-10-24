'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, FileText, Inbox, Newspaper, Settings, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AreaChart, BarList } from '@/components/admin/Charts';
import StatCards from '@/components/admin/StatCards';
import { useStats } from '@/components/admin/useStats';

export default function Dashboard() {
  const { stats: s } = useStats('7d');
  const [msgs, setMsgs] = useState<any[]>([]);
  useEffect(() => { createClient().from('messages').select('id,name,subject,message,read,created_at').order('created_at', { ascending: false }).limit(5).then(({ data }) => setMsgs(data || [])); }, []);
  const quick = [
    { href: '/admin/pages', label: 'Edit pages', icon: FileText }, { href: '/admin/blog', label: 'Write a post', icon: Newspaper },
    { href: '/admin/media', label: 'Upload images', icon: ImageIcon }, { href: '/admin/settings', label: 'Brand & contact', icon: Settings },
  ];
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary-dark to-night p-7 text-white shadow-xl shadow-primary/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-accent/40 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm text-white/70">Welcome back</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Your website at a glance</h1><p className="mt-1 text-sm text-white/70">Last 7 days</p></div>
          <a href="/" target="_blank" className="btn-light !py-2.5"><ExternalLink className="h-4 w-4" />View website</a>
        </div>
      </div>
      {s ? <StatCards s={s} /> : <div className="h-32 animate-pulse rounded-3xl bg-slate-200/60" />}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Traffic</h3><Link href="/admin/analytics" className="flex items-center gap-1 text-sm font-semibold text-primary">Full report<ArrowRight className="h-4 w-4" /></Link></div>
          {s ? <AreaChart data={s.daily} height={220} /> : null}
        </div>
        <div className="card p-5"><h3 className="mb-3 font-bold">Top pages</h3>{s ? <BarList items={(s.pages || []).slice(0, 6)} /> : null}</div>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Latest messages</h3><Link href="/admin/messages" className="flex items-center gap-1 text-sm font-semibold text-primary">Inbox<ArrowRight className="h-4 w-4" /></Link></div>
          {msgs.length === 0 ? <p className="py-8 text-center text-sm text-slate-400"><Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />No messages yet</p> : (
            <div className="divide-y divide-slate-100">{msgs.map((m) => <Link key={m.id} href="/admin/messages" className="flex items-start gap-3 py-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-primary">{m.name[0]}</span><div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><span className={`truncate text-sm ${m.read ? '' : 'font-bold'}`}>{m.name}{m.subject ? ` · ${m.subject}` : ''}</span><span className="shrink-0 text-xs text-slate-400">{new Date(m.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></div><p className="truncate text-sm text-slate-500">{m.message}</p></div></Link>)}</div>
          )}
        </div>
        <div className="card p-5"><h3 className="mb-3 font-bold">Quick actions</h3><div className="grid grid-cols-2 gap-3">{quick.map((q) => <Link key={q.href} href={q.href} className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-lg"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><q.icon className="h-5 w-5" /></span><span className="text-sm font-semibold">{q.label}</span></Link>)}</div></div>
      </div>
    </div>
  );
}
