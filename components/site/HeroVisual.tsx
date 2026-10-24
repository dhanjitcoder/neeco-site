import { GraduationCap, Receipt, CalendarCheck, TrendingUp, Bell, Users } from 'lucide-react';
export default function HeroVisual() {
  const bars = [38, 52, 44, 66, 58, 74, 62, 88, 70, 92, 81, 96];
  return (
    <div className="relative mx-auto max-w-xl">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-primary/25 via-accent/20 to-transparent blur-2xl" />
      <div className="relative overflow-hidden rounded-[calc(var(--radius)+8px)] border border-slate-200/80 bg-white shadow-2xl shadow-primary/20">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-400" /><span className="h-3 w-3 rounded-full bg-amber-400" /><span className="h-3 w-3 rounded-full bg-emerald-400" />
          <span className="ml-3 h-6 flex-1 rounded-md bg-white text-[11px] leading-6 text-slate-400 shadow-inner"><span className="px-3">app.neeco.live/dashboard</span></span>
        </div>
        <div className="grid grid-cols-[64px_1fr]">
          <div className="flex flex-col items-center gap-4 border-r border-slate-100 bg-night py-5">
            <img src="/neeco-mark.png" alt="" className="h-8 w-8 rounded-full bg-white p-0.5" />
            {[GraduationCap, Receipt, CalendarCheck, Users, Bell].map((I, i) => <span key={i} className={`grid h-9 w-9 place-items-center rounded-lg ${i === 0 ? 'bg-white/15 text-white' : 'text-white/50'}`}><I className="h-4 w-4" /></span>)}
          </div>
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div><div className="text-xs text-slate-400">Good morning</div><div className="font-display text-base font-bold text-ink">School overview</div></div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600">● Live</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[['Students', '1,248', 'text-primary'], ['Attendance', '96%', 'text-emerald-600'], ['Fees today', '₹84k', 'text-accent']].map(([l, v, c]) => (
                <div key={l} className="rounded-xl border border-slate-100 p-3"><div className="text-[11px] text-slate-400">{l}</div><div className={`mt-1 font-display text-lg font-extrabold ${c}`}>{v}</div></div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-100 p-4">
              <div className="mb-3 flex items-center justify-between text-xs"><span className="font-semibold text-ink">Fee collection</span><span className="flex items-center gap-1 font-semibold text-emerald-600"><TrendingUp className="h-3.5 w-3.5" />+18%</span></div>
              <div className="flex h-24 items-end gap-1.5">{bars.map((h, i) => <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary to-accent" style={{ height: `${h}%`, opacity: 0.45 + i * 0.045 }} />)}</div>
            </div>
            <div className="space-y-2">
              {[['Class 8A attendance saved', '2 min ago'], ['Receipt #1042 generated', '6 min ago']].map(([t, ago]) => (
                <div key={t} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"><span className="font-medium text-slate-700">{t}</span><span className="text-slate-400">{ago}</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -left-10 -bottom-6 hidden animate-float rounded-2xl border border-slate-100 bg-white p-3 shadow-xl sm:flex sm:items-center sm:gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600"><CalendarCheck className="h-5 w-5" /></span>
        <div><div className="text-xs text-slate-400">Teachers checked in</div><div className="font-display text-sm font-bold text-ink">42 / 44</div></div>
      </div>
      <div className="absolute -right-4 top-16 hidden animate-float rounded-2xl border border-slate-100 bg-white p-3 shadow-xl [animation-delay:1.5s] sm:flex sm:items-center sm:gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Bell className="h-5 w-5" /></span>
        <div><div className="text-xs text-slate-400">Notice sent</div><div className="font-display text-sm font-bold text-ink">All parents</div></div>
      </div>
    </div>
  );
}
