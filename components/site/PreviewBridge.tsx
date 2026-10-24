'use client';
import { useEffect } from 'react';

const SRC = 'neeco-preview';
export default function PreviewBridge({ pageId }: { pageId: string }) {
  useEffect(() => {
    if (window.parent === window) return;
    const key = 'pv_scroll_' + pageId;
    const post = (m: any) => window.parent.postMessage({ src: SRC, ...m }, location.origin);
    const box = (sid: string) => (document.querySelector(`[data-sid="${CSS.escape(sid)}"]`)?.firstElementChild as HTMLElement | null) || null;

    // restore scroll instantly so swaps feel seamless
    document.documentElement.style.scrollBehavior = 'auto';
    const y = Number(sessionStorage.getItem(key) || 0);
    window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y));
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
    let t: any; const onScroll = () => { clearTimeout(t); t = setTimeout(() => sessionStorage.setItem(key, String(window.scrollY)), 60); };
    window.addEventListener('scroll', onScroll, { passive: true });

    const mk = (color: string, dashed: boolean) => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;pointer-events:none;z-index:2147483646;border:2px ${dashed ? 'dashed' : 'solid'} ${color};border-radius:6px;display:none;transition:all .12s ease`;
      const tag = document.createElement('span');
      tag.style.cssText = `position:absolute;left:-2px;top:-24px;background:${color};color:#fff;font:600 11px/1 Inter,system-ui,sans-serif;padding:5px 8px;border-radius:6px 6px 6px 0;white-space:nowrap;text-transform:capitalize`;
      d.appendChild(tag); document.body.appendChild(d); return { d, tag };
    };
    const hover = mk('rgba(0,96,248,.55)', true);
    const sel = mk('rgb(0,96,248)', false);
    let selId: string | null = null; let hovId: string | null = null;
    const place = (o: { d: HTMLDivElement; tag: HTMLSpanElement }, sid: string | null) => {
      const el = sid ? box(sid) : null;
      if (!el) { o.d.style.display = 'none'; return; }
      const r = el.getBoundingClientRect();
      o.d.style.display = 'block'; o.d.style.left = r.left + window.scrollX + 2 + 'px'; o.d.style.top = r.top + window.scrollY + 2 + 'px'; o.d.style.width = r.width - 4 + 'px'; o.d.style.height = r.height - 4 + 'px';
      o.tag.textContent = (el.parentElement?.getAttribute('data-stype') || '').replace(/_/g, ' ');
      o.tag.style.top = r.top + window.scrollY < 30 ? '4px' : '-24px'; o.tag.style.left = r.top + window.scrollY < 30 ? '4px' : '-2px';
    };
    const sidOf = (n: EventTarget | null) => ((n as HTMLElement | null)?.closest?.('[data-sid]') as HTMLElement | null)?.getAttribute('data-sid') || null;
    const onMove = (e: MouseEvent) => { const s = sidOf(e.target); if (s !== hovId) { hovId = s; place(hover, s && s !== selId ? s : null); post({ type: 'hover', id: s }); } };
    const onLeave = () => { hovId = null; place(hover, null); post({ type: 'hover', id: null }); };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a,button,form,input,textarea,select,label');
      const s = sidOf(e.target);
      if (a && !(a as HTMLElement).matches('input,textarea,select')) e.preventDefault();
      if (s) { e.preventDefault(); e.stopPropagation(); selId = s; place(sel, s); place(hover, null); post({ type: 'select', id: s }); }
    };
    const onSubmit = (e: Event) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); const mod = e.metaKey || e.ctrlKey;
      if (k === 'escape' || (mod && ['s', 'z', 'y', 'd', 'c', 'v'].includes(k)) || (!mod && ['arrowup', 'arrowdown', 'delete', 'backspace', 'a', 'h', '?'].includes(k))) {
        if (mod || k.startsWith('arrow') || k === 'backspace') e.preventDefault();
        post({ type: 'key', key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey });
      }
    };
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.src !== 'neeco-editor') return;
      const m = e.data;
      if (m.type === 'select') { selId = m.id; place(sel, m.id); if (m.scroll && m.id) { const el = box(m.id); if (el) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) window.scrollTo({ top: Math.max(0, r.top + window.scrollY - 80), behavior: m.smooth ? 'smooth' : 'auto' }); } } }
      if (m.type === 'hover') { hovId = m.id; place(hover, m.id && m.id !== selId ? m.id : null); }
    };
    const relayout = () => { place(sel, selId); place(hover, hovId && hovId !== selId ? hovId : null); };
    const ro = new ResizeObserver(relayout); ro.observe(document.body);
    document.addEventListener('mousemove', onMove); document.addEventListener('mouseleave', onLeave);
    document.addEventListener('click', onClick, true); document.addEventListener('submit', onSubmit, true);
    window.addEventListener('message', onMsg); document.addEventListener('keydown', onKey);
    post({ type: 'ready' });
    return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseleave', onLeave); document.removeEventListener('click', onClick, true); document.removeEventListener('submit', onSubmit, true); window.removeEventListener('message', onMsg); document.removeEventListener('keydown', onKey); ro.disconnect(); hover.d.remove(); sel.d.remove(); };
  }, [pageId]);
  return null;
}
