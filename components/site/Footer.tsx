import Link from 'next/link';
import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import Logo from './Logo';
import Social from './Social';

export default function Footer({ settings, nav }: { settings: any; nav: { label: string; href: string }[] }) {
  const f = settings.footer || {}; const c = settings.contact || {};
  const cols = (f.columns && f.columns.length ? f.columns : [{ title: 'Pages', links: nav }]) as any[];
  return (
    <footer className="relative overflow-hidden bg-night text-white/70">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
      <div className="container-x relative grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo settings={settings} light />
          {f.about ? <p className="mt-5 max-w-sm text-sm leading-7">{f.about}</p> : null}
          <div className="mt-6"><Social social={settings.social} /></div>
        </div>
        {cols.map((col, i) => (
          <div key={i} className="md:col-span-2">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">{col.title}</h4>
            <ul className="mt-5 space-y-3 text-sm">
              {(col.links || []).map((l: any, j: number) => <li key={j}><Link href={l.href || '#'} className="transition hover:text-white">{l.label}</Link></li>)}
            </ul>
          </div>
        ))}
        <div className="md:col-span-4 lg:col-span-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h4>
          <ul className="mt-5 space-y-4 text-sm">
            {c.phone && <li><a href={`tel:${c.phone.replace(/\s/g, '')}`} className="flex gap-3 hover:text-white"><Phone className="h-5 w-5 shrink-0 text-accent" />{c.phone}</a></li>}
            {c.email && <li><a href={`mailto:${c.email}`} className="flex gap-3 break-all hover:text-white"><Mail className="h-5 w-5 shrink-0 text-accent" />{c.email}</a></li>}
            {c.address && <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-accent" /><span className="whitespace-pre-line">{c.address}</span></li>}
            {c.hours && <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-accent" />{c.hours}</li>}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs sm:flex-row">
          <p>{(f.copyright || '© {year}').replace('{year}', String(new Date().getFullYear()))}</p>
          {settings.brand?.tagline ? <p>{settings.brand.tagline}</p> : null}
        </div>
      </div>
    </footer>
  );
}
