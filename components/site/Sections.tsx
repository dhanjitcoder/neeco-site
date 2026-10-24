/* eslint-disable @next/next/no-img-element */
import { sectionBadgeVars } from '@/lib/badge-style';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Quote, Star, ArrowUpRight, Mail, Phone, MapPin, Clock, MessageCircle } from 'lucide-react';
import { marked } from 'marked';
import { Icon } from '@/lib/icons';
import type { Section, Post } from '@/lib/types';
import { getPosts } from '@/lib/content';
import ContactForm from './ContactForm';
import HeroVisual from './HeroVisual';
import SiteButton from './Button';
import JobsFilter from './JobsFilter';
import DynamicForm from './DynamicForm';
import { getForm, getJobs } from '@/lib/content';

const BG: Record<string, string> = {
  white: 'bg-white',
  muted: 'bg-slate-50',
  soft: 'bg-primary-soft',
  dark: 'bg-night text-white on-dark',
  brand: 'bg-gradient-to-br from-primary to-primary-dark text-white on-dark',
};
const isDark = (bg?: string) => bg === 'dark' || bg === 'brand';

const num = (v: any) => (typeof v === 'number' && !Number.isNaN(v) ? v : typeof v === 'string' && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : null);
const rgbOf = (h?: string) => { const m = /^#?([0-9a-f]{6})$/i.exec((h || '').trim()); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export function sizeStyle(d: any): React.CSSProperties {
  const st: any = {};
  const pc = (k: string, v: string) => { const n = num(d[k]); if (n) st[v] = n / 100; };
  pc('size_heading', '--h'); pc('size_text', '--t'); pc('size_button', '--b'); pc('size_image', '--i'); pc('size_form', '--f');
  const fw = num(d.form_width); if (fw) st['--fw'] = fw + 'px';
  const cw = num(d.content_width); if (cw) st['--cw'] = cw + 'px';
  const pt = num(d.pad_top); if (pt !== null && d.pad_top !== '') st.paddingTop = pt;
  const pb = num(d.pad_bottom); if (pb !== null && d.pad_bottom !== '') st.paddingBottom = pb;
  const mh = num(d.min_height); if (mh) { st.minHeight = mh + 'vh'; st.display = 'flex'; st.flexDirection = 'column'; st.justifyContent = 'center'; }
  const grad = typeof d.bg_color === 'string' && d.bg_color.includes('gradient(');
  if (d.bg_image) {
    const ov = num(d.bg_overlay) ?? 0;
    const c = isDark(d.background) ? '6 11 31' : '255 255 255';
    const layers = [`linear-gradient(rgb(${c} / ${ov / 100}), rgb(${c} / ${ov / 100}))`, `url("${String(d.bg_image).replace(/"/g, '%22')}") center / cover no-repeat`];
    if (grad) layers.push(d.bg_color);
    st.background = layers.join(', ');
    if (d.bg_color && !grad) st.backgroundColor = d.bg_color;
  } else if (d.bg_color) st.background = d.bg_color;
  if (d.text_color) st['--hc'] = d.text_color;
  Object.assign(st, sectionBadgeVars(d));
  const acc = rgbOf(d.accent_color);
  if (acc) { st['--primary'] = acc.join(' '); st['--accent'] = acc.join(' '); st['--primary-dark'] = acc.map((v) => Math.round(v * 0.78)).join(' '); st['--primary-soft'] = acc.map((v) => Math.round(v + (255 - v) * 0.9)).join(' '); }
  return st;
}

function Wrap({ d, children, className = '', pad = 'py-20 sm:py-28' }: { d: any; children: React.ReactNode; className?: string; pad?: string }) {
  const st = sizeStyle(d);
  return (
    <section id={d.anchor || undefined} data-sized={st['--cw' as keyof React.CSSProperties] ? '' : undefined} style={st} className={`sec relative scroll-mt-24 overflow-hidden ${d.text_color ? 'custom-hc' : ''} ${BG[d.background] || BG.white} ${pad} ${className}`}>
      {children}
    </section>
  );
}

function Head({ d, className = '' }: { d: any; className?: string }) {
  if (!d.eyebrow && !d.heading && !d.subheading) return null;
  const center = (d.align || 'center') === 'center';
  const dark = isDark(d.background);
  return (
    <div className={`reveal ${center ? 'mx-auto text-center' : ''} mb-14 max-w-3xl ${className}`}>
      {d.eyebrow ? <span className={`eyebrow ${dark ? 'is-dark' : ''}`}>{d.eyebrow}</span> : null}
      {d.heading ? <h2 className={`mt-4 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[2.75rem] ${dark ? 'text-white' : 'text-ink'}`}>{d.heading}</h2> : null}
      {d.subheading ? <p className={`mt-5 text-lg leading-8 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{d.subheading}</p> : null}
    </div>
  );
}

function Btn({ l, variant = 'primary', dark = false }: { l?: any; variant?: 'primary' | 'ghost'; dark?: boolean }) {
  return <SiteButton b={l} variant={variant === 'primary' ? 'primary' : 'secondary'} dark={dark} />;
}

const md = (s?: string) => ({ __html: marked.parse(s || '', { async: false }) as string });

/* ---------------- sections ---------------- */

function Hero({ d }: { d: any }) {
  const center = d.layout === 'center';
  const dark = isDark(d.background);
  return (
    <Wrap d={d} pad="pt-14 pb-20 sm:pt-20 sm:pb-28">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-32 right-0 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 top-40 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
      <div className={`container-x relative grid items-center gap-14 ${center ? '' : 'lg:grid-cols-[1.05fr_1fr]'}`}>
        <div className={center ? 'mx-auto max-w-4xl text-center' : ''}>
          {d.eyebrow ? (
            <span className={`badge-hero animate-fade-up ${dark ? 'is-dark' : ''}`}>
              <span className="hero-dot relative h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full" /></span>
              {d.eyebrow}
            </span>
          ) : null}
          <h1 className={`animate-fade-up mt-6 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl ${dark ? 'text-white' : 'text-ink'}`} style={{ animationDelay: '.05s' }}>
            {d.heading} {d.highlight ? <span className="text-gradient">{d.highlight}</span> : null}
          </h1>
          {d.subheading ? <p className={`animate-fade-up mt-6 text-lg leading-8 sm:text-xl ${center ? 'mx-auto max-w-2xl' : 'max-w-xl'} ${dark ? 'text-white/70' : 'text-slate-600'}`} style={{ animationDelay: '.1s' }}>{d.subheading}</p> : null}
          <div className={`animate-fade-up mt-9 flex flex-wrap gap-3 ${center ? 'justify-center' : ''}`} style={{ animationDelay: '.15s' }}>
            <Btn l={d.primary} dark={dark} />
            <Btn l={d.secondary} variant="ghost" dark={dark} />
          </div>
          {d.badges?.length ? (
            <ul className={`animate-fade-up mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium ${center ? 'justify-center' : ''} ${dark ? 'text-white/80' : 'text-slate-600'}`} style={{ animationDelay: '.2s' }}>
              {d.badges.map((b: any, i: number) => <li key={i} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-600"><Check className="h-3.5 w-3.5" /></span>{b.text}</li>)}
            </ul>
          ) : null}
        </div>
        {!center && (
          <div className="animate-fade-up relative" style={{ animationDelay: '.2s' }}>
            {d.image ? <img src={d.image} alt={d.heading || ''} className="simg w-full rounded-[calc(var(--radius)+8px)] shadow-2xl shadow-primary/20" /> : <HeroVisual />}
          </div>
        )}
        {center && d.image ? <img src={d.image} alt="" className="simg mx-auto mt-4 w-full max-w-5xl rounded-[calc(var(--radius)+8px)] shadow-2xl shadow-primary/20" /> : null}
      </div>
    </Wrap>
  );
}

function PageHeader({ d }: { d: any }) {
  return (
    <Wrap d={{ ...d, background: d.background || 'dark' }} pad="py-20 sm:py-28">
      {d.image ? <img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" /> : null}
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[50rem] -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" />
      <div className="container-x relative text-center">
        {d.eyebrow ? <span className={`eyebrow ${isDark(d.background || 'dark') ? 'is-dark' : ''}`}>{d.eyebrow}</span> : null}
        <h1 className={`animate-fade-up mx-auto mt-5 max-w-4xl text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl ${isDark(d.background || 'dark') ? 'text-white' : 'text-ink'}`}>{d.heading}</h1>
        {d.subheading ? <p className={`animate-fade-up mx-auto mt-5 max-w-2xl text-lg ${isDark(d.background || 'dark') ? 'text-white/70' : 'text-slate-600'}`}>{d.subheading}</p> : null}
      </div>
    </Wrap>
  );
}

function Logos({ d }: { d: any }) {
  const items = d.items || [];
  if (!items.length) return null;
  const dark = isDark(d.background);
  const Item = ({ it }: { it: any }) => (
    <div className={`flex h-14 shrink-0 items-center justify-center px-8 ${dark ? 'text-white/60' : 'text-slate-400'}`}>
      {it.image ? <img src={it.image} alt={it.name} className="h-9 w-auto opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" /> : <span className="font-display text-xl font-bold tracking-tight">{it.name}</span>}
    </div>
  );
  return (
    <Wrap d={d} pad="py-12">
      <div className="container-x">
        {d.heading ? <p className={`mb-6 text-center text-sm font-semibold uppercase tracking-wider ${dark ? 'text-white/60' : 'text-slate-500'}`}>{d.heading}</p> : null}
        {d.marquee ? (
          <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
            <div className="flex w-max animate-marquee">{[...items, ...items].map((it: any, i: number) => <Item key={i} it={it} />)}</div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center">{items.map((it: any, i: number) => <Item key={i} it={it} />)}</div>
        )}
      </div>
    </Wrap>
  );
}

function Services({ d }: { d: any }) {
  const cols = { '2': 'md:grid-cols-2', '3': 'md:grid-cols-2 lg:grid-cols-3', '4': 'md:grid-cols-2 lg:grid-cols-4' }[String(d.columns || '3')];
  const dark = isDark(d.background);
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className={`grid gap-6 ${cols}`}>
          {(d.items || []).map((it: any, i: number) => {
            const inner = (
              <>
                <div className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-primary to-accent transition-transform duration-500 group-hover:scale-x-100" />
                <div className={`grid h-14 w-14 place-items-center rounded-2xl transition group-hover:scale-110 ${dark ? 'bg-white/10 text-white' : 'bg-gradient-to-br from-primary to-accent text-white shadow-lg shadow-primary/25'}`}><Icon name={it.icon} className="h-6 w-6" /></div>
                <h3 className={`mt-6 text-xl font-bold ${dark ? 'text-white' : 'text-ink'}`}>{it.title}</h3>
                {it.description ? <p className={`mt-3 leading-7 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{it.description}</p> : null}
                {it.points?.length ? (
                  <ul className="mt-5 space-y-2.5">
                    {it.points.map((p: any, j: number) => <li key={j} className={`flex items-start gap-2.5 text-sm ${dark ? 'text-white/80' : 'text-slate-700'}`}><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{p.text}</li>)}
                  </ul>
                ) : null}
                {it.href ? <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span> : null}
              </>
            );
            const cls = `reveal group relative overflow-hidden rounded-theme border p-7 transition duration-300 hover:-translate-y-1.5 ${dark ? 'border-white/10 bg-white/5 hover:bg-white/10' : 'border-slate-200/80 bg-white shadow-sm hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/10'}`;
            return it.href ? <Link key={i} href={it.href} className={cls} style={{ transitionDelay: `${(i % 3) * 60}ms` }}>{inner}</Link> : <div key={i} className={cls}>{inner}</div>;
          })}
        </div>
      </div>
    </Wrap>
  );
}

function Features({ d }: { d: any }) {
  const dark = isDark(d.background);
  const imgLeft = d.image_side !== 'right';
  const list = (
    <div className="grid gap-5 sm:grid-cols-2">
      {(d.items || []).map((it: any, i: number) => (
        <div key={i} className={`reveal rounded-theme border p-6 transition hover:-translate-y-1 ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200/70 bg-white hover:shadow-xl hover:shadow-primary/5'}`}>
          <div className={`grid h-11 w-11 place-items-center rounded-xl ${dark ? 'bg-white/10 text-white' : 'bg-primary/10 text-primary'}`}><Icon name={it.icon} className="h-5 w-5" /></div>
          <h3 className={`mt-4 text-lg font-bold ${dark ? 'text-white' : 'text-ink'}`}>{it.title}</h3>
          {it.description ? <p className={`mt-2 text-sm leading-6 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{it.description}</p> : null}
        </div>
      ))}
    </div>
  );
  return (
    <Wrap d={d}>
      <div className="container-x">
        {d.image ? (
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div className={`reveal ${imgLeft ? '' : 'lg:order-2'}`}><img src={d.image} alt={d.heading || ''} className="simg w-full rounded-[calc(var(--radius)+8px)] object-cover shadow-2xl" /></div>
            <div><Head d={{ ...d, align: 'left' }} className="!mb-10" />{list}<div className="mt-8"><Btn l={d.button} dark={dark} /></div></div>
          </div>
        ) : (
          <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="lg:sticky lg:top-28 lg:self-start"><Head d={{ ...d, align: 'left' }} className="!mb-8" /><Btn l={d.button} dark={dark} /></div>
            {list}
          </div>
        )}
      </div>
    </Wrap>
  );
}

function Stats({ d }: { d: any }) {
  const dark = isDark(d.background);
  const items = d.items || [];
  return (
    <Wrap d={d} pad="py-16 sm:py-20">
      {dark ? <div className="grid-bg pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgb(255_255_255/.08)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.08)_1px,transparent_1px)]" /> : null}
      <div className="container-x relative">
        {d.heading ? <h2 className={`mb-12 text-center text-3xl font-extrabold ${dark ? 'text-white' : 'text-ink'}`}>{d.heading}</h2> : null}
        <div className={`grid grid-cols-2 gap-8 ${items.length >= 4 ? 'lg:grid-cols-4' : items.length === 3 ? 'lg:grid-cols-3' : items.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}>
          {items.map((it: any, i: number) => (
            <div key={i} className="reveal text-center">
              <div className={`font-display text-4xl font-extrabold sm:text-5xl ${dark ? 'text-white' : 'text-gradient'}`}>{it.value}</div>
              <div className={`mt-2 text-sm font-medium sm:text-base ${dark ? 'text-white/75' : 'text-slate-600'}`}>{it.label}</div>
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function Process({ d }: { d: any }) {
  const dark = isDark(d.background);
  const items = d.items || [];
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className={`relative grid gap-8 md:grid-cols-2 ${items.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          <div className={`absolute left-0 right-0 top-8 hidden h-px lg:block ${dark ? 'bg-white/15' : 'bg-gradient-to-r from-transparent via-primary/30 to-transparent'}`} />
          {items.map((it: any, i: number) => (
            <div key={i} className="reveal relative text-center" style={{ transitionDelay: `${i * 80}ms` }}>
              <div className={`relative mx-auto grid h-16 w-16 place-items-center rounded-2xl border-4 ${dark ? 'border-night bg-white/10 text-white' : 'border-white bg-gradient-to-br from-primary to-accent text-white shadow-xl shadow-primary/25'}`}>
                <Icon name={it.icon} className="h-6 w-6" />
                <span className={`absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${dark ? 'bg-white text-ink' : 'bg-ink text-white'}`}>{i + 1}</span>
              </div>
              <h3 className={`mt-6 text-lg font-bold ${dark ? 'text-white' : 'text-ink'}`}>{it.title}</h3>
              {it.description ? <p className={`mx-auto mt-2 max-w-xs text-sm leading-6 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{it.description}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function About({ d }: { d: any }) {
  const dark = isDark(d.background);
  const imgRight = d.image_side !== 'left';
  return (
    <Wrap d={d}>
      <div className={`container-x grid items-center gap-14 ${d.image ? 'lg:grid-cols-2' : ''}`}>
        <div className={`${d.image && !imgRight ? 'lg:order-2' : ''} ${d.image ? '' : 'mx-auto max-w-3xl'}`}>
          <Head d={{ ...d, align: 'left' }} className="!mb-6" />
          {d.body ? <div className="prose-site reveal" dangerouslySetInnerHTML={md(d.body)} /> : null}
          {d.bullets?.length ? (
            <ul className="reveal mt-6 grid gap-3 sm:grid-cols-2">
              {d.bullets.map((b: any, i: number) => <li key={i} className={`flex items-start gap-3 font-medium ${dark ? 'text-white/85' : 'text-slate-700'}`}><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-white"><Check className="h-3.5 w-3.5" /></span>{b.text}</li>)}
            </ul>
          ) : null}
          {d.button?.label ? <div className="mt-9"><Btn l={d.button} dark={dark} /></div> : null}
        </div>
        {d.image ? (
          <div className="reveal relative">
            <div className="absolute -inset-4 -z-0 rounded-[calc(var(--radius)+16px)] bg-gradient-to-br from-primary/20 to-accent/20 blur-2xl" />
            <img src={d.image} alt={d.heading || ''} className="simg relative w-full rounded-[calc(var(--radius)+8px)] object-cover shadow-2xl" />
          </div>
        ) : null}
      </div>
    </Wrap>
  );
}

function Portfolio({ d }: { d: any }) {
  const dark = isDark(d.background);
  const items = d.items || [];
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className={`grid gap-8 ${items.length === 1 ? 'mx-auto max-w-5xl' : 'md:grid-cols-2'} ${items.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
          {items.map((it: any, i: number) => {
            const body = (
              <>
                <div className={`relative overflow-hidden ${items.length === 1 ? 'md:w-1/2' : ''} ${items.length === 1 ? 'aspect-[4/3] md:aspect-auto' : 'aspect-[16/10]'} bg-gradient-to-br from-primary to-accent`}>
                  {it.image ? <img src={it.image} alt={it.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /> : (
                    <div className="absolute inset-0 grid place-items-center p-8">
                      <div className="grid-bg absolute inset-0 opacity-40 [background-image:linear-gradient(rgb(255_255_255/.12)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.12)_1px,transparent_1px)]" />
                      <span className="relative text-center font-display text-3xl font-extrabold text-white/95">{it.title?.split('—')[0]}</span>
                    </div>
                  )}
                </div>
                <div className={`flex flex-1 flex-col p-7 ${items.length === 1 ? 'md:justify-center md:p-10' : ''}`}>
                  {it.category ? <span className="text-xs font-semibold uppercase tracking-wider text-primary">{it.category}</span> : null}
                  <h3 className={`mt-2 text-xl font-bold sm:text-2xl ${dark ? 'text-white' : 'text-ink'}`}>{it.title}</h3>
                  {it.description ? <p className={`mt-3 leading-7 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{it.description}</p> : null}
                  {it.tags?.length ? <div className="mt-5 flex flex-wrap gap-2">{it.tags.map((t: any, j: number) => <span key={j} className={`rounded-full px-3 py-1 text-xs font-medium ${dark ? 'bg-white/10 text-white/80' : 'bg-slate-100 text-slate-700'}`}>{t.text}</span>)}</div> : null}
                  {it.href ? <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">View project <ArrowUpRight className="h-4 w-4" /></span> : null}
                </div>
              </>
            );
            const cls = `reveal group flex flex-col overflow-hidden rounded-theme border transition duration-300 hover:-translate-y-1 ${items.length === 1 ? 'md:flex-row' : ''} ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200/80 bg-white shadow-sm hover:shadow-2xl hover:shadow-primary/10'}`;
            return it.href ? <a key={i} href={it.href} target="_blank" rel="noopener" className={cls}>{body}</a> : <div key={i} className={cls}>{body}</div>;
          })}
        </div>
      </div>
    </Wrap>
  );
}

function Testimonials({ d }: { d: any }) {
  const dark = isDark(d.background);
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(d.items || []).map((it: any, i: number) => (
            <figure key={i} className={`reveal relative flex flex-col rounded-theme border p-7 ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200/80 bg-white shadow-sm'}`}>
              <Quote className="h-8 w-8 text-primary/30" />
              <div className="mt-3 flex gap-0.5">{Array.from({ length: Math.max(0, Math.min(5, Number(it.rating) || 0)) }).map((_, j) => <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />)}</div>
              <blockquote className={`mt-4 flex-1 leading-7 ${dark ? 'text-white/85' : 'text-slate-700'}`}>“{it.quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                {it.avatar ? <img src={it.avatar} alt={it.name} className="h-11 w-11 rounded-full object-cover" /> : <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-primary to-accent font-bold text-white">{(it.name || '?').charAt(0)}</span>}
                <div><div className={`font-semibold ${dark ? 'text-white' : 'text-ink'}`}>{it.name}</div><div className={`text-sm ${dark ? 'text-white/60' : 'text-slate-500'}`}>{it.role}</div></div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function Pricing({ d }: { d: any }) {
  const items = d.items || [];
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className={`mx-auto grid max-w-6xl gap-6 md:grid-cols-2 ${items.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
          {items.map((it: any, i: number) => (
            <div key={i} className={`reveal relative flex flex-col rounded-theme border p-8 transition hover:-translate-y-1 ${it.highlighted ? 'border-primary bg-night text-white shadow-2xl shadow-primary/30' : 'border-slate-200 bg-white shadow-sm'}`}>
              {it.badge ? <span className="absolute -top-3 left-8 rounded-full bg-gradient-to-r from-primary to-accent px-3 py-1 text-xs font-bold text-white">{it.badge}</span> : null}
              <h3 className={`text-lg font-bold ${it.highlighted ? 'text-white' : 'text-ink'}`}>{it.name}</h3>
              {it.description ? <p className={`mt-2 text-sm ${it.highlighted ? 'text-white/70' : 'text-slate-600'}`}>{it.description}</p> : null}
              <div className="mt-6 flex items-end gap-1"><span className="font-display text-4xl font-extrabold">{it.price}</span>{it.period ? <span className={`pb-1 text-sm ${it.highlighted ? 'text-white/60' : 'text-slate-500'}`}>{it.period}</span> : null}</div>
              <ul className="mt-7 flex-1 space-y-3">
                {(it.features || []).map((f: any, j: number) => <li key={j} className={`flex items-start gap-3 text-sm ${it.highlighted ? 'text-white/85' : 'text-slate-700'}`}><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f.text}</li>)}
              </ul>
              {it.button?.label ? <div className="mt-8 [&>a]:w-full"><SiteButton b={it.button} variant={it.highlighted ? 'primary' : 'secondary'} /></div> : null}
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function Team({ d }: { d: any }) {
  const dark = isDark(d.background);
  const items = d.items || [];
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className={`mx-auto grid gap-8 sm:grid-cols-2 ${items.length >= 3 ? 'lg:grid-cols-3' : 'max-w-3xl'} ${items.length === 1 ? '!max-w-sm !grid-cols-1' : ''}`}>
          {items.map((it: any, i: number) => (
            <div key={i} className={`reveal overflow-hidden rounded-theme border text-center ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200/80 bg-white shadow-sm'}`}>
              <div className="aspect-square bg-gradient-to-br from-primary/15 to-accent/15">
                {it.photo ? <img src={it.photo} alt={it.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><span className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-primary to-accent font-display text-4xl font-extrabold text-white">{(it.name || '?').split(' ').map((w: string) => w[0]).slice(0, 2).join('')}</span></div>}
              </div>
              <div className="p-6">
                <h3 className={`text-lg font-bold ${dark ? 'text-white' : 'text-ink'}`}>{it.name}</h3>
                <p className="text-sm font-medium text-primary">{it.role}</p>
                {it.bio ? <p className={`mt-3 text-sm leading-6 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{it.bio}</p> : null}
                <div className="mt-4 flex justify-center gap-2">
                  {it.linkedin ? <a href={it.linkedin} target="_blank" rel="noopener" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-primary hover:text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"/></svg></a> : null}
                  {it.email ? <a href={`mailto:${it.email}`} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-primary hover:text-white"><Mail className="h-4 w-4" /></a> : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function Faq({ d }: { d: any }) {
  const dark = isDark(d.background);
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        <div className="mx-auto max-w-3xl space-y-3">
          {(d.items || []).map((it: any, i: number) => (
            <details key={i} className={`reveal group rounded-2xl border px-6 open:shadow-lg ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white open:shadow-primary/5'}`} {...(i === 0 ? { open: true } : {})}>
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-semibold [&::-webkit-details-marker]:hidden ${dark ? 'text-white' : 'text-ink'}`}>
                {it.question}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary transition group-open:rotate-180"><ChevronDown className="h-4 w-4" /></span>
              </summary>
              <p className={`-mt-1 whitespace-pre-line pb-5 leading-7 ${dark ? 'text-white/70' : 'text-slate-600'}`}>{it.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function Cta({ d }: { d: any }) {
  return (
    <Wrap d={d} pad="py-16 sm:py-24">
      <div className="container-x">
        <div className="reveal relative overflow-hidden rounded-[calc(var(--radius)+12px)] bg-gradient-to-br from-primary via-primary-dark to-night px-6 py-14 text-center text-white shadow-2xl shadow-primary/25 sm:px-14 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">{d.heading}</h2>
            {d.subheading ? <p className="mx-auto mt-5 max-w-2xl text-lg text-white/80">{d.subheading}</p> : null}
            <div className="mt-9 flex flex-wrap justify-center gap-3"><Btn l={d.primary} dark /><Btn l={d.secondary} variant="ghost" dark /></div>
          </div>
        </div>
      </div>
    </Wrap>
  );
}

function Contact({ d, settings }: { d: any; settings: any }) {
  const c = settings.contact || {};
  const dark = isDark(d.background);
  const items = [
    c.phone && { icon: Phone, label: 'Call us', value: c.phone, href: `tel:${c.phone.replace(/\s/g, '')}` },
    c.whatsapp && { icon: MessageCircle, label: 'WhatsApp', value: 'Chat with us', href: `https://wa.me/${String(c.whatsapp).replace(/\D/g, '')}` },
    c.email && { icon: Mail, label: 'Email', value: c.email, href: `mailto:${c.email}` },
    c.address && { icon: MapPin, label: 'Visit', value: c.address },
    c.hours && { icon: Clock, label: 'Hours', value: c.hours },
  ].filter(Boolean) as any[];
  return (
    <Wrap d={d}>
      <div className="container-x grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <Head d={{ ...d, align: 'left' }} className="!mb-10" />
          <div className="space-y-4">
            {items.map((it, i) => {
              const inner = (<><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><it.icon className="h-5 w-5" /></span><div><div className={`text-sm ${dark ? 'text-white/60' : 'text-slate-500'}`}>{it.label}</div><div className={`whitespace-pre-line break-all font-semibold ${dark ? 'text-white' : 'text-ink'}`}>{it.value}</div></div></>);
              const cls = `reveal flex items-center gap-4 rounded-2xl border p-4 transition ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white hover:border-primary/30 hover:shadow-lg'}`;
              return it.href ? <a key={i} href={it.href} target={it.href.startsWith('http') ? '_blank' : undefined} rel="noopener" className={cls}>{inner}</a> : <div key={i} className={cls}>{inner}</div>;
            })}
          </div>
        </div>
        <div className="space-y-6">
          {d.show_form !== false ? <ContactForm buttonLabel={d.form_button || 'Send message'} success={d.success} subjects={(d.subjects || []).map((s: any) => s.text).filter(Boolean)} /> : null}
          {d.show_map && (c.map_query || c.address) ? (
            <div className="reveal overflow-hidden rounded-theme border border-slate-200 shadow-sm">
              <iframe title="Map" src={`https://www.google.com/maps?q=${encodeURIComponent(c.map_query || c.address)}&output=embed`} className="h-72 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          ) : null}
        </div>
      </div>
    </Wrap>
  );
}

export function PostCard({ p }: { p: Post }) {
  return (
    <Link href={`/blog/${p.slug}`} className="reveal group flex flex-col overflow-hidden rounded-theme border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/10">
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary to-accent">
        {p.cover_url ? <img src={p.cover_url} alt={p.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="grid h-full place-items-center p-6 text-center font-display text-lg font-bold text-white/90">{p.title}</div>}
      </div>
      <div className="flex flex-1 flex-col p-6 text-left">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          {p.tags?.[0] ? <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">{p.tags[0]}</span> : null}
          {p.published_at ? <time>{new Date(p.published_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time> : null}
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug text-ink group-hover:text-primary">{p.title}</h3>
        {p.excerpt ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{p.excerpt}</p> : null}
        <span className="mt-auto pt-5 text-sm font-semibold text-primary">Read more →</span>
      </div>
    </Link>
  );
}

async function BlogList({ d }: { d: any }) {
  const posts = await getPosts(Number(d.count) || 3);
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        {posts.length ? (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div>
        ) : <p className="text-center text-slate-500">No posts yet.</p>}
        {d.button?.label ? <div className="mt-12 text-center"><Btn l={d.button} variant="ghost" dark={isDark(d.background)} /></div> : null}
      </div>
    </Wrap>
  );
}

function RichText({ d }: { d: any }) {
  return (
    <Wrap d={d} pad="py-16 sm:py-20">
      <div className={`container-x ${d.width === 'wide' ? '' : 'max-w-3xl'}`}>
        {d.heading ? <h2 className={`mb-6 text-3xl font-extrabold ${isDark(d.background) ? 'text-white' : 'text-ink'} ${d.align === 'center' ? 'text-center' : ''}`}>{d.heading}</h2> : null}
        <div className="prose-site" dangerouslySetInnerHTML={md(d.body)} />
      </div>
    </Wrap>
  );
}

function ytId(u: string) {
  const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(u || '');
  return m?.[1];
}
function Video({ d }: { d: any }) {
  const id = ytId(d.youtube);
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        {id ? <div className="reveal mx-auto aspect-video max-w-5xl overflow-hidden rounded-theme shadow-2xl"><iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}`} title={d.heading || 'Video'} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div> : null}
      </div>
    </Wrap>
  );
}

async function FormSection({ d }: { d: any }) {
  const form = await getForm(d.form);
  const dark = isDark(d.background);
  const split = d.layout === 'split';
  const formEl = form ? (
    <div className="form-wrap mx-auto w-full" style={{ maxWidth: split ? undefined : 'var(--fw, 760px)' }}>
      <DynamicForm form={form} card={d.card !== false} dark={dark} submitIcon={form.settings?.submit?.icon ? <Icon name={form.settings.submit.icon} className="h-4 w-4" /> : undefined} />
    </div>
  ) : <p className="text-center text-sm text-slate-400">Choose a form for this section in the admin.</p>;
  return (
    <Wrap d={d}>
      <div className="container-x">
        {split ? (
          <div className="grid items-start gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div><Head d={{ ...d, align: 'left' }} className="!mb-6" />{d.side ? <div className="prose-site reveal" dangerouslySetInnerHTML={md(d.side)} /> : null}</div>
            <div style={{ maxWidth: 'var(--fw, none)' }} className="w-full lg:ml-auto">{formEl}</div>
          </div>
        ) : (
          <>
            <Head d={d} className="!mb-10" />
            {d.side ? <div className="prose-site reveal mx-auto mb-10 max-w-2xl text-center" dangerouslySetInnerHTML={md(d.side)} /> : null}
            {formEl}
          </>
        )}
      </div>
    </Wrap>
  );
}

function ButtonsSection({ d }: { d: any }) {
  const dark = isDark(d.background);
  const j = { start: 'justify-start', end: 'justify-end', center: 'justify-center' }[d.justify as string] || 'justify-center';
  return (
    <Wrap d={d} pad="py-12 sm:py-16">
      <div className="container-x">
        <Head d={d} className="!mb-8" />
        <div className={`reveal flex flex-wrap items-center gap-3 ${j} ${d.stack_mobile ? 'max-sm:flex-col max-sm:[&>a]:w-full' : ''}`}>
          {(d.items || []).map((it: any, i: number) => <SiteButton key={i} b={it.button} variant={i === 0 ? 'primary' : 'secondary'} dark={dark} />)}
        </div>
      </div>
    </Wrap>
  );
}

function ImageSection({ d }: { d: any }) {
  if (!d.image) return null;
  const im = <img src={d.image} alt={d.alt || d.caption || ''} className={`simg block w-full ${d.rounded !== false ? 'rounded-theme' : ''} ${d.shadow ? 'shadow-2xl' : ''}`} />;
  return (
    <Wrap d={d} pad="py-12 sm:py-16">
      <figure className="container-x reveal">
        {d.href ? <a href={d.href} target={/^https?:/.test(d.href) ? '_blank' : undefined} rel="noopener">{im}</a> : im}
        {d.caption ? <figcaption className={`mt-4 text-center text-sm ${isDark(d.background) ? 'text-white/60' : 'text-slate-500'}`}>{d.caption}</figcaption> : null}
      </figure>
    </Wrap>
  );
}

async function JobsSection({ d }: { d: any }) {
  const jobs = await getJobs();
  const dark = isDark(d.background);
  const depts = Array.from(new Set(jobs.map((j) => j.department).filter(Boolean))) as string[];
  return (
    <Wrap d={d}>
      <div className="container-x">
        <Head d={d} />
        {jobs.length ? (
          <div className="mx-auto max-w-5xl">
            {d.filters && depts.length > 1 ? <JobsFilter depts={depts} /> : null}
            <div className="space-y-4" id="job-list">
              {jobs.map((j) => (
                <Link key={j.id} href={`/careers/${j.slug}`} data-dept={j.department || ''} className={`job-card reveal group flex flex-col gap-4 rounded-theme border p-6 transition hover:-translate-y-0.5 sm:flex-row sm:items-center sm:justify-between ${dark ? 'border-white/10 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-white shadow-sm hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5'}`}>
                  <div className="min-w-0">
                    {j.department ? <span className="text-xs font-semibold uppercase tracking-wider text-primary">{j.department}</span> : null}
                    <h3 className={`mt-1 text-xl font-bold ${dark ? 'text-white' : 'text-ink'} group-hover:text-primary`}>{j.title}</h3>
                    {j.summary ? <p className={`mt-1.5 line-clamp-2 text-sm ${dark ? 'text-white/70' : 'text-slate-600'}`}>{j.summary}</p> : null}
                    <div className={`mt-3 flex flex-wrap gap-2 text-xs font-medium ${dark ? 'text-white/70' : 'text-slate-600'}`}>
                      {[j.location && ['MapPin', j.location], j.employment_type && ['Briefcase', j.employment_type], j.experience && ['Clock', j.experience], j.salary && ['Wallet', j.salary]].filter(Boolean).map((x: any, k) => (
                        <span key={k} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${dark ? 'bg-white/10' : 'bg-slate-100'}`}><Icon name={x[0]} className="h-3.5 w-3.5" />{x[1]}</span>
                      ))}
                    </div>
                  </div>
                  <span className="btn-primary shrink-0 !py-2.5">View & apply<ArrowRight className="h-4 w-4" /></span>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className={`reveal mx-auto max-w-2xl rounded-theme border border-dashed p-10 text-center ${dark ? 'border-white/20' : 'border-slate-300 bg-white'}`}>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name="Briefcase" className="h-6 w-6" /></span>
            <p className={`mt-5 text-lg ${dark ? 'text-white/80' : 'text-slate-600'}`}>{d.empty}</p>
            {d.empty_button?.label ? <div className="mt-6"><SiteButton b={d.empty_button} dark={dark} /></div> : null}
          </div>
        )}
      </div>
    </Wrap>
  );
}

function CustomHtml({ d }: { d: any }) {
  return <Wrap d={d} pad="py-12"><div className="container-x" dangerouslySetInnerHTML={{ __html: d.html || '' }} /></Wrap>;
}

export default function RenderSections({ sections, settings, preview = false }: { sections: Section[]; settings: any; preview?: boolean }) {
  if (preview) return <>{sections.map((s) => <div key={s.id} data-sid={s.id} data-stype={s.type} style={{ display: 'contents' }}><RenderSections sections={[s]} settings={settings} /></div>)}</>;
  return (
    <>
      {sections.map((s) => {
        const d = s.data || {};
        switch (s.type) {
          case 'hero': return <Hero key={s.id} d={d} />;
          case 'page_header': return <PageHeader key={s.id} d={d} />;
          case 'logos': return <Logos key={s.id} d={d} />;
          case 'services': return <Services key={s.id} d={d} />;
          case 'features': return <Features key={s.id} d={d} />;
          case 'stats': return <Stats key={s.id} d={d} />;
          case 'process': return <Process key={s.id} d={d} />;
          case 'about': return <About key={s.id} d={d} />;
          case 'portfolio': return <Portfolio key={s.id} d={d} />;
          case 'testimonials': return <Testimonials key={s.id} d={d} />;
          case 'pricing': return <Pricing key={s.id} d={d} />;
          case 'team': return <Team key={s.id} d={d} />;
          case 'faq': return <Faq key={s.id} d={d} />;
          case 'cta': return <Cta key={s.id} d={d} />;
          case 'contact': return <Contact key={s.id} d={d} settings={settings} />;
          case 'blog_list': return <BlogList key={s.id} d={d} />;
          case 'rich_text': return <RichText key={s.id} d={d} />;
          case 'video': return <Video key={s.id} d={d} />;
          case 'form': return <FormSection key={s.id} d={d} />;
          case 'buttons': return <ButtonsSection key={s.id} d={d} />;
          case 'jobs': return <JobsSection key={s.id} d={d} />;
          case 'image': return <ImageSection key={s.id} d={d} />;
          case 'custom_html': return <CustomHtml key={s.id} d={d} />;
          default: return null;
        }
      })}
    </>
  );
}
