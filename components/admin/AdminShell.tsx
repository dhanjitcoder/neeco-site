'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, BarChart3, FileText, Newspaper, Inbox, Image as ImageIcon, Settings, Users, UserCog, ExternalLink, Menu, X, FormInput, Briefcase, Sun, CloudMoon, Moon, Terminal, BadgeCheck } from 'lucide-react';
import SignOut from './SignOut';
import { Wordmark } from '../site/Logo';
import { Toaster, ADMIN_THEMES, setAdminTheme, useAdminTheme, type AdminTheme } from './ui';

const THEME_ICON: Record<AdminTheme, any> = { light: Sun, dim: CloudMoon, dark: Moon, dev: Terminal };
export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const t = useAdminTheme();
  return (
    <div className={`flex rounded-xl p-1 ${compact ? 'bg-slate-100' : 'bg-white/10'}`} role="radiogroup" aria-label="Admin theme">
      {ADMIN_THEMES.map((x) => { const I = THEME_ICON[x.key]; const on = t === x.key; return (
        <button key={x.key} type="button" role="radio" aria-checked={on} title={x.label} onClick={() => setAdminTheme(x.key)} className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${on ? 'bg-primary text-white shadow' : compact ? 'text-slate-500' : 'text-white/60 hover:text-white'}`}>
          <I className="h-3.5 w-3.5" />{compact ? null : <span className="hidden xl:inline">{x.key === 'dev' ? 'Dev' : x.label}</span>}
        </button>); })}
    </div>
  );
}

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/analytics', label: 'Traffic & views', icon: BarChart3 },
  { href: '/admin/pages', label: 'Pages & sections', icon: FileText },
  { href: '/admin/blog', label: 'Blog', icon: Newspaper },
  { href: '/admin/forms', label: 'Forms', icon: FormInput },
  { href: '/admin/careers', label: 'Careers & jobs', icon: Briefcase },
  { href: '/admin/messages', label: 'Messages', icon: Inbox },
  { href: '/admin/media', label: 'Media library', icon: ImageIcon },
  { href: '/admin/badges', label: 'Badges', icon: BadgeCheck },
  { href: '/admin/settings', label: 'Site settings', icon: Settings },
  { href: '/admin/users', label: 'Admins', icon: Users },
  { href: '/admin/account', label: 'My account', icon: UserCog },
];

export default function AdminShell({ email, unread, children }: { email: string; unread: number; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); localStorage.setItem('neeco_admin', '1'); }, [path]);
  useEffect(() => { const t = localStorage.getItem('neeco_admin_theme'); if (t && t !== 'light') document.documentElement.dataset.at = t; return () => { delete document.documentElement.dataset.at; }; }, []);
  const active = (h: string) => (h === '/admin' ? path === h : path.startsWith(h));
  const side = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 py-6">
        <Wordmark light className="h-7" />
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/70">Admin</span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active(n.href) ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
            <n.icon className="h-4 w-4" />{n.label}
            {n.href === '/admin/messages' && unread > 0 ? <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">{unread}</span> : null}
          </Link>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <div className="px-1 pb-2"><p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-white/40">Theme</p><ThemeSwitch /></div>
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white"><ExternalLink className="h-4 w-4" />View website</a>
        <SignOut compact />
        <p className="truncate px-3 pt-2 text-xs text-white/40">{email}</p>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-slate-50">
      <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('neeco_admin_theme');if(t&&t!=='light')document.documentElement.dataset.at=t}catch(e){}" }} />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-night lg:block">{side}</aside>
      {open && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-72 bg-night">{side}</aside></div>}
      <div className="lg:pl-64">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200"><Menu className="h-5 w-5" /></button>
          <ThemeSwitch compact />
          <a href="/" target="_blank" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200"><ExternalLink className="h-4 w-4" /></a>
        </div>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
