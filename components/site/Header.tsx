'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X, ArrowRight, Phone } from 'lucide-react';
import Logo from './Logo';

export default function Header({ settings, nav, cta, ctaMobile }: { settings: any; nav: { label: string; href: string }[]; cta?: React.ReactNode; ctaMobile?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const h = settings.header || {};
  useEffect(() => { const f = () => setScrolled(window.scrollY > 10); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));
  return (
    <>
      {h.announcement_on && h.announcement ? (
        <div className="bg-gradient-to-r from-primary to-accent text-white">
          <div className="container-x flex items-center justify-center gap-2 py-2 text-center text-xs font-medium sm:text-sm">
            {h.announcement_href ? <Link href={h.announcement_href} className="inline-flex items-center gap-1.5 hover:underline">{h.announcement}<ArrowRight className="h-3.5 w-3.5" /></Link> : <span>{h.announcement}</span>}
          </div>
        </div>
      ) : null}
      <header className={`sticky top-0 z-50 transition-all ${scrolled ? 'border-b border-slate-200/70 bg-white/85 shadow-sm backdrop-blur-xl' : 'bg-white/60 backdrop-blur'}`}>
        <div className="container-x flex h-[72px] items-center justify-between gap-6">
          <span className="site-logo"><Logo settings={settings} /></span>
          <nav className="hidden items-center gap-1 lg:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={`rounded-full px-4 py-2 text-sm font-medium transition ${active(n.href) ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:text-ink'}`}>{n.label}</Link>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            {settings.contact?.phone ? <a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-primary"><Phone className="h-4 w-4" />{settings.contact.phone}</a> : null}
            {cta ?? null}
          </div>
          <button onClick={() => setOpen(!open)} className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 lg:hidden" aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
        {open && (
          <div className="border-t border-slate-100 bg-white lg:hidden">
            <nav className="container-x flex flex-col py-4">
              {nav.map((n) => <Link key={n.href} href={n.href} className={`rounded-xl px-4 py-3 text-base font-medium ${active(n.href) ? 'bg-primary/10 text-primary' : 'text-slate-700'}`}>{n.label}</Link>)}
              {ctaMobile ? <div className="mt-3 flex [&>a]:w-full">{ctaMobile}</div> : null}
              {settings.contact?.phone ? <a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} className="btn-ghost mt-2"><Phone className="h-4 w-4" />{settings.contact.phone}</a> : null}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
