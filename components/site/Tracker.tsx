'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const uid = () => ((crypto as any).randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
function visitorId() {
  let v = localStorage.getItem('neeco_vid');
  if (!v) { v = uid(); localStorage.setItem('neeco_vid', v); }
  return v;
}
// Where this visit came from. Read once per page load: the referrer, utm/ref tags and ad click IDs.
type Attr = { ref?: string; utm?: string; medium?: string; campaign?: string; content?: string; term?: string; click?: string };
const CLICK_IDS = ['gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'fbclid', 'igshid', 'ttclid', 'twclid', 'li_fat_id', 'sccid', 'epik', 'rdt_cid', 'yclid', 'srsltid', 'mc_cid'];
let firstLoad = true;
function readAttribution(): Attr | null {
  const p = new URLSearchParams(location.search);
  const a: Attr = {};
  const g = (k: string, n: number) => (p.get(k) || '').trim().slice(0, n);
  const utm = g('utm_source', 80) || g('ref', 80) || g('source', 80) || g('src', 80) || g('via', 80);
  if (utm) { a.utm = utm; a.medium = g('utm_medium', 60); a.campaign = g('utm_campaign', 100); a.content = g('utm_content', 100); a.term = g('utm_term', 100); }
  const click = CLICK_IDS.find((k) => p.get(k)); if (click) a.click = click;
  const r = document.referrer;
  if (firstLoad && r) {
    let ext = true;
    try { const u = new URL(r); ext = u.hostname.replace(/^www\./, '') !== location.hostname.replace(/^www\./, ''); } catch {}
    if (ext) a.ref = r.slice(0, 500);
  }
  return Object.keys(a).length ? a : null;
}
const hostOf = (r?: string) => { try { return r ? new URL(r).hostname : ''; } catch { return r || ''; } };
const sig = (a?: Attr | null) => JSON.stringify([hostOf(a?.ref), a?.utm || '', a?.campaign || '', a?.click || '']);
type Ses = { id: string; t: number; a: Attr };
function readSession(): Ses | null { try { const s = JSON.parse(localStorage.getItem('neeco_ses') || 'null'); return s && s.id ? { a: {}, ...s } : null; } catch { return null; } }
// A visit (session) ends after 30 minutes of inactivity, across tabs, or when someone arrives again from a new source.
function session(withAttribution = false): Ses {
  const now = Date.now();
  let s = readSession();
  const fresh = withAttribution ? readAttribution() : null;
  if (!s || now - s.t > 30 * 60e3) s = { id: uid(), t: now, a: fresh || {} };
  else if (fresh && sig(fresh) !== sig(s.a)) s = { id: uid(), t: now, a: fresh };
  s.t = now; localStorage.setItem('neeco_ses', JSON.stringify(s));
  return s;
}
const sessionId = () => session().id;
function send(body: object) {
  const json = JSON.stringify(body);
  try {
    if (navigator.sendBeacon && navigator.sendBeacon('/api/track', new Blob([json], { type: 'application/json' }))) return;
  } catch {}
  fetch('/api/track', { method: 'POST', body: json, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
}

export default function Tracker({ trackAdmins }: { trackAdmins: boolean }) {
  const path = usePathname();
  const cur = useRef<{ id: string; path: string; shown: number; engaged: number; scroll: number; sent: number } | null>(null);
  const off = useRef(false);

  // one-time: engagement + click/event listeners
  useEffect(() => {
    try {
      if ((!trackAdmins && localStorage.getItem('neeco_admin') === '1') || navigator.webdriver || location.pathname.startsWith('/editor-preview')) { off.current = true; return; }
    } catch { off.current = true; return; }
    const onScroll = () => {
      const c = cur.current; if (!c) return;
      const el = document.documentElement;
      const pct = Math.min(100, Math.round(((window.scrollY + window.innerHeight) / Math.max(1, el.scrollHeight)) * 100));
      if (pct > c.scroll) c.scroll = pct;
    };
    const flush = () => {
      const c = cur.current; if (!c) return;
      if (c.shown) { c.engaged += Date.now() - c.shown; c.shown = 0; }
      if (c.engaged - c.sent < 500) return;
      c.sent = c.engaged;
      send({ t: 'l', id: c.id, d: Math.round(c.engaged), s: c.scroll });
    };
    const onVis = () => {
      const c = cur.current; if (!c) return;
      if (document.visibilityState === 'hidden') flush(); else c.shown = Date.now();
    };
    const event = (name: string, label?: string) => { try { send({ t: 'e', name, label: label?.slice(0, 300), path: location.pathname, visitor: visitorId(), session: sessionId() }); } catch {} };
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null; if (!t || !t.closest) return;
      if (t.closest('[data-track-skip]')) return;
      const tagged = t.closest('[data-track]') as HTMLElement | null;
      if (tagged) { event(tagged.dataset.track || 'Click', tagged.dataset.trackLabel || tagged.innerText?.trim().slice(0, 80)); return; }
      const a = t.closest('a[href]') as HTMLAnchorElement | null; if (!a) return;
      const href = a.getAttribute('href') || '';
      const text = (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 80);
      if (href.startsWith('tel:')) return event('Phone call', href.slice(4));
      if (href.startsWith('mailto:')) return event('Email click', href.slice(7).split('?')[0]);
      if (/wa\.me|whatsapp\.com|api\.whatsapp/i.test(href)) return event('WhatsApp click', text || href);
      if (/\.(pdf|apk|zip|docx?|xlsx?|pptx?|csv|mp4|rar)(\?|$)/i.test(href)) return event('File download', href.split('/').pop()?.split('?')[0]);
      try {
        const u = new URL(href, location.href);
        if (u.host !== location.host && /^https?:$/.test(u.protocol)) return event('Outbound link', u.host + u.pathname.replace(/\/$/, ''));
        if (a.className.includes('btn') || a.closest('header')) event('Button click', text || u.pathname);
      } catch {}
    };
    const onCustom = (e: Event) => { const d = (e as CustomEvent).detail || {}; if (d.name) event(String(d.name), d.label ? String(d.label) : undefined); };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    document.addEventListener('click', onClick, { capture: true });
    window.addEventListener('neeco-track', onCustom);
    const tick = setInterval(() => { if (document.visibilityState === 'visible') { flush(); const c = cur.current; if (c) c.shown = Date.now(); } }, 15000);
    return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', flush); document.removeEventListener('click', onClick, { capture: true }); window.removeEventListener('neeco-track', onCustom); clearInterval(tick); };
  }, [trackAdmins]);

  // page views
  useEffect(() => {
    if (!path || off.current) return;
    try {
      if ((!trackAdmins && localStorage.getItem('neeco_admin') === '1') || navigator.webdriver || path.startsWith('/editor-preview')) return;
      if (cur.current?.path === path) return;
      // finish previous page
      const prev = cur.current;
      if (prev) { if (prev.shown) { prev.engaged += Date.now() - prev.shown; prev.shown = 0; } if (prev.engaged - prev.sent >= 500) send({ t: 'l', id: prev.id, d: Math.round(prev.engaged), s: prev.scroll }); }
      const id = uid();
      cur.current = { id, path, shown: document.visibilityState === 'visible' ? Date.now() : 0, engaged: 0, scroll: 0, sent: 0 };
      const ses = session(true); const a = ses.a || {};
      firstLoad = false;
      send({
        t: 'v', id, path, title: document.title.slice(0, 150), referrer: a.ref || '', visitor: visitorId(), session: ses.id,
        utm: a.utm || '', medium: a.medium || '', campaign: a.campaign || '', content: a.content || '', term: a.term || '', click: a.click || '',
        w: window.innerWidth, sw: screen.width, sh: screen.height, lang: navigator.language || '',
      });
      // initial scroll depth after render
      setTimeout(() => { const c = cur.current; if (c && c.id === id) { const el = document.documentElement; c.scroll = Math.max(c.scroll, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / Math.max(1, el.scrollHeight)) * 100))); } }, 800);
    } catch {}
  }, [path, trackAdmins]);
  return null;
}
