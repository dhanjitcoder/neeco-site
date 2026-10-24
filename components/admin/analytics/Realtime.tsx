'use client';
import { BrandIcon } from './brands';
import { useEffect, useState } from 'react';
import { Monitor, Smartphone, Tablet, Zap, MousePointerClick, Phone, Mail, MessageCircle, Download, ExternalLink, Send, ArrowRight } from 'lucide-react';
import { MinuteBars } from './charts';
import { ago, dur, flag, full } from './util';

export const DeviceIcon = ({ d, className = 'h-3.5 w-3.5' }: { d?: string; className?: string }) => (d === 'Mobile' ? <Smartphone className={className} /> : d === 'Tablet' ? <Tablet className={className} /> : <Monitor className={className} />);
export const Flag = ({ cc }: { cc?: string | null }) => (flag(cc) ? <img src={flag(cc)} alt="" className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-sm" loading="lazy" /> : <span className="h-3.5 w-5 shrink-0 rounded-[2px] bg-slate-200" />);
export const Fav = ({ host }: { host: string }) => <BrandIcon name={host} size={16} />;
export function EventIcon({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const n = name.toLowerCase();
  if (n.includes('phone')) return <Phone className={className} />;
  if (n.includes('email')) return <Mail className={className} />;
  if (n.includes('whatsapp')) return <MessageCircle className={className} />;
  if (n.includes('download')) return <Download className={className} />;
  if (n.includes('outbound')) return <ExternalLink className={className} />;
  if (n.includes('form')) return <Send className={className} />;
  return <MousePointerClick className={className} />;
}

export default function Realtime({ live }: { live: any }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 5000); return () => clearInterval(t); }, []);
  if (!live) return <div className="grid gap-5 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-56 animate-pulse rounded-3xl bg-slate-200/60" />)}</div>;
  const nowMs = new Date(live.now).getTime();
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>Live now</div>
          <div className="mt-3 font-display text-6xl font-extrabold tabular-nums text-ink">{live.live}</div>
          <p className="mt-1 text-sm text-slate-500">{live.live === 1 ? 'visitor' : 'visitors'} in the last 5 minutes</p>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
            <div><div className="text-xl font-bold tabular-nums text-ink">{full(live.visitors_30)}</div><div className="text-xs text-slate-500">visitors · 30 min</div></div>
            <div><div className="text-xl font-bold tabular-nums text-ink">{full(live.views_30)}</div><div className="text-xs text-slate-500">page views · 30 min</div></div>
          </div>
        </div>
        <div className="card p-6 lg:col-span-2">
          <h3 className="mb-4 font-bold text-ink">Page views per minute</h3>
          <MinuteBars minutes={live.minutes || []} />
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Active pages</div>
              {(live.pages || []).length ? live.pages.map((p: any) => <div key={p.k} className="flex justify-between py-1 text-sm"><span className="truncate font-medium text-ink">{p.k}</span><span className="font-semibold tabular-nums">{p.views}</span></div>) : <p className="text-sm text-slate-400">Nobody right now</p>}
            </div>
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Active locations</div>
              {(live.places || []).length ? live.places.map((p: any) => <div key={p.k} className="flex items-center justify-between py-1 text-sm"><span className="flex min-w-0 items-center gap-2"><Flag cc={p.cc} /><span className="truncate font-medium text-ink">{p.k}</span></span><span className="font-semibold tabular-nums">{p.views}</span></div>) : <p className="text-sm text-slate-400">—</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between"><h3 className="font-bold text-ink">Visitor journeys</h3><span className="text-xs text-slate-400">last 48 hours</span></div>
          {!(live.sessions || []).length ? <p className="py-10 text-center text-sm text-slate-400">No visits yet</p> : (
            <div className="space-y-3">
              {live.sessions.map((s: any) => {
                const isLive = nowMs - new Date(s.last_at).getTime() < 5 * 60e3;
                const span = (new Date(s.last_at).getTime() - new Date(s.st).getTime()) / 1000 + (s.steps[s.steps.length - 1]?.d || 0) / 1000;
                return (
                  <div key={s.sid} className={`rounded-2xl border p-4 transition ${isLive ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-200'}`}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                      <Flag cc={s.cc} />
                      <span className="font-semibold text-ink">{[s.city, s.country].filter(Boolean).join(', ') || 'Unknown location'}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.is_new ? 'bg-primary/10 text-primary' : 'bg-amber-100 text-amber-700'}`}>{s.is_new ? 'New' : 'Returning'}</span>
                      {isLive && <span className="flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-semibold text-white"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />Live</span>}
                      <span className="ml-auto text-xs text-slate-400">{ago(s.st)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5"><DeviceIcon d={s.device} />{s.device} · {s.browser} · {s.os}</span>
                      <span className="flex items-center gap-1.5"><Fav host={s.source} />{s.source}</span>
                      <span>{s.n} page{s.n === 1 ? '' : 's'} · {dur(span)}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {s.steps.slice(0, 12).map((st: any, i: number) => (
                        <span key={i} className="flex items-center gap-1.5">
                          {i > 0 && <ArrowRight className="h-3 w-3 text-slate-300" />}
                          <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-ink" title={`${new Date(st.at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}${st.d ? ` · ${dur(st.d / 1000)} on page` : ''}`}>{st.path}{st.d ? <span className="ml-1 text-slate-400">{dur(st.d / 1000)}</span> : null}</span>
                        </span>
                      ))}
                      {s.steps.length > 12 && <span className="text-xs text-slate-400">+{s.steps.length - 12} more</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="card p-5">
          <h3 className="mb-4 font-bold text-ink">Latest actions</h3>
          {!(live.events || []).length ? <p className="py-10 text-center text-sm text-slate-400">Clicks on call, WhatsApp, email, downloads, outbound links and form submissions show here.</p> : (
            <div className="space-y-3">{live.events.map((e: any, i: number) => (
              <div key={i} className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><EventIcon name={e.name} /></span>
                <div className="min-w-0 flex-1"><div className="flex justify-between gap-2 text-sm"><span className="truncate font-semibold text-ink">{e.name}</span><span className="shrink-0 text-xs text-slate-400">{ago(e.created_at)}</span></div><p className="truncate text-xs text-slate-500">{e.label || '—'} · {e.path}</p></div>
              </div>
            ))}</div>
          )}
          <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><Zap className="mb-1 h-3.5 w-3.5 text-primary" />Updates every 5 seconds.</div>
        </div>
      </div>
    </div>
  );
}
