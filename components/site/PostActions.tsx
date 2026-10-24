'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Share2, Link2, Check, Mail, X as Close } from 'lucide-react';

const uid = () => ((crypto as any).randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
function visitorId() {
  try { let v = localStorage.getItem('neeco_vid'); if (!v) { v = uid(); localStorage.setItem('neeco_vid', v); } return v; } catch { return uid(); }
}
const fmt = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n));
const track = (name: string, label: string) => { try { window.dispatchEvent(new CustomEvent('neeco-track', { detail: { name, label } })); } catch {} };

// shared state across the multiple action bars on one page
type State = { likes: number; shares: number; liked: boolean; ready: boolean };
const listeners = new Set<(s: State) => void>();
const EMPTY: State = { likes: 0, shares: 0, liked: false, ready: false };
let shared: State = EMPTY;
let sharedId = '';
let loading = '';
const publish = (s: Partial<State>) => { shared = { ...shared, ...s }; listeners.forEach((f) => f(shared)); };

const Brand = {
  whatsapp: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41" /></svg>,
  facebook: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" /></svg>,
  x: <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.48l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93Zm-1.29 19.5h2.04L6.48 3.24H4.3l13.31 17.41Z" /></svg>,
  linkedin: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" /></svg>,
  telegram: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M11.94 0A12 12 0 1 0 24 12 12 12 0 0 0 11.94 0Zm5.86 8.17-1.97 9.28c-.15.66-.54.82-1.09.51l-3-2.21-1.45 1.4c-.16.16-.3.3-.6.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.38-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.84.91Z" /></svg>,
};

export default function PostActions({ postId, title, url, variant = 'bar' }: { postId: string; title: string; url: string; variant?: 'bar' | 'end' }) {
  if (sharedId !== postId) { sharedId = postId; shared = EMPTY; }
  const [s, setS] = useState<State>(shared);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [burst, setBurst] = useState(0);
  const busy = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listeners.add(setS);
    setS(shared);
    if (!shared.ready && loading !== postId) {
      loading = postId;
      fetch(`/api/posts/${postId}/react?v=${encodeURIComponent(visitorId())}`, { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (sharedId === postId && d && typeof d.likes === 'number') publish({ ...d, ready: true }); }).catch(() => {}).finally(() => { if (loading === postId) loading = ''; });
    }
    return () => { listeners.delete(setS); };
  }, [postId]);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open]);

  const post = useCallback(async (body: object) => {
    const r = await fetch(`/api/posts/${postId}/react`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ visitor: visitorId(), ...body }) });
    const d = await r.json().catch(() => null);
    if (d && typeof d.likes === 'number') publish({ ...d, ready: true });
  }, [postId]);

  const toggleLike = async () => {
    if (busy.current) return; busy.current = true;
    const like = !shared.liked;
    publish({ liked: like, likes: Math.max(0, shared.likes + (like ? 1 : -1)) }); // optimistic
    if (like) { setBurst((b) => b + 1); track('Post liked', title); }
    try { await post({ action: like ? 'like' : 'unlike' }); } catch { publish({ liked: !like, likes: Math.max(0, shared.likes + (like ? -1 : 1)) }); }
    busy.current = false;
  };

  const share = (channel: string) => { publish({ shares: shared.shares + 1 }); track('Post shared', `${channel}: ${title}`); post({ action: 'share', channel }).catch(() => {}); };
  const openShare = async () => {
    if (typeof navigator !== 'undefined' && (navigator as any).share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title, text: title, url: tag('share_sheet') }); share('native'); return; } catch (e: any) { if (e?.name === 'AbortError') return; }
    }
    setOpen((o) => !o);
  };
  const copy = async () => {
    const link = tag('copied_link');
    try { await navigator.clipboard.writeText(link); } catch { const t = document.createElement('textarea'); t.value = link; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    setCopied(true); share('copy'); setTimeout(() => setCopied(false), 1800);
  };
  // tag each shared link so analytics knows which app the visit came from
  const tag = (src: string) => `${url}${url.includes('?') ? '&' : '?'}utm_source=${src}&utm_medium=share&utm_campaign=blog_share`;
  const t = encodeURIComponent(title);
  const u = (src: string) => encodeURIComponent(tag(src));
  const targets = [
    { k: 'whatsapp', label: 'WhatsApp', icon: Brand.whatsapp, href: `https://wa.me/?text=${t}%20${u('whatsapp')}`, c: 'bg-[#25D366]' },
    { k: 'facebook', label: 'Facebook', icon: Brand.facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${u('facebook')}`, c: 'bg-[#1877F2]' },
    { k: 'x', label: 'X', icon: Brand.x, href: `https://twitter.com/intent/tweet?text=${t}&url=${u('x')}`, c: 'bg-black' },
    { k: 'linkedin', label: 'LinkedIn', icon: Brand.linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${u('linkedin')}`, c: 'bg-[#0A66C2]' },
    { k: 'telegram', label: 'Telegram', icon: Brand.telegram, href: `https://t.me/share/url?url=${u('telegram')}&text=${t}`, c: 'bg-[#229ED9]' },
    { k: 'email', label: 'Email', icon: <Mail className="h-5 w-5" />, href: `mailto:?subject=${t}&body=${t}%0A%0A${u('email')}`, c: 'bg-slate-600' },
  ];

  const likeBtn = (
    <button type="button" onClick={toggleLike} aria-pressed={s.liked} aria-label={s.liked ? 'Unlike this post' : 'Like this post'} data-track-skip
      className={`group relative inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition active:scale-95 ${s.liked ? 'border-rose-200 bg-rose-50 text-rose-600' : 'border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:text-rose-600'}`}>
      <span className="relative grid place-items-center">
        <Heart key={burst} className={`h-5 w-5 transition ${s.liked ? 'fill-rose-500 text-rose-500 animate-[pa-pop_.45s_ease]' : 'group-hover:scale-110'}`} />
        {burst > 0 && s.liked && <span key={`b${burst}`} className="pointer-events-none absolute inset-0 animate-[pa-ring_.6s_ease-out_forwards] rounded-full border-2 border-rose-400" />}
      </span>
      <span className="tabular-nums">{s.ready ? fmt(s.likes) : '\u00a0'}</span>
      <span className="sr-only">likes</span>
    </button>
  );

  const shareBtn = (
    <div ref={boxRef} className="relative">
      <button type="button" onClick={openShare} aria-expanded={open} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/40 hover:text-primary active:scale-95">
        <Share2 className="h-5 w-5" />Share{s.ready && s.shares > 0 ? <span className="tabular-nums text-slate-400">{fmt(s.shares)}</span> : null}
      </button>
      {open && (
        <div className={`absolute z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl animate-[pa-in_.15s_ease] ${variant === 'end' ? 'bottom-full mb-2 left-1/2 -translate-x-1/2' : 'left-0'}`} role="dialog" aria-label="Share this post">
          <div className="mb-3 flex items-center justify-between"><span className="text-sm font-bold text-ink">Share this post</span><button onClick={() => setOpen(false)} className="grid h-7 w-7 place-items-center rounded-full text-slate-400 hover:bg-slate-100" aria-label="Close"><Close className="h-4 w-4" /></button></div>
          <div className="grid grid-cols-3 gap-3">
            {targets.map((x) => (
              <a key={x.k} href={x.href} target="_blank" rel="noopener noreferrer" data-track-skip onClick={() => { share(x.k); setOpen(false); }} className="flex flex-col items-center gap-1.5 rounded-xl p-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50">
                <span className={`grid h-11 w-11 place-items-center rounded-full text-white shadow-sm ${x.c}`}>{x.icon}</span>{x.label}
              </a>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pl-3">
            <span className="min-w-0 flex-1 truncate text-xs text-slate-500">{url.replace(/^https?:\/\//, '')}</span>
            <button onClick={copy} className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${copied ? 'bg-emerald-500' : 'bg-primary hover:bg-primary-dark'}`}>{copied ? <><Check className="h-3.5 w-3.5" />Copied</> : <><Link2 className="h-3.5 w-3.5" />Copy</>}</button>
          </div>
        </div>
      )}
    </div>
  );

  if (variant === 'end') return (
    <div className="mt-14 rounded-theme border border-slate-200 bg-slate-50 p-6 text-center sm:p-8">
      <p className="text-lg font-bold text-ink">{s.liked ? 'Thanks for the love!' : 'Enjoyed this article?'}</p>
      <p className="mt-1 text-sm text-slate-500">{s.liked ? 'Share it with someone who would find it useful.' : 'Give it a like or share it with your friends.'}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{likeBtn}{shareBtn}</div>
    </div>
  );
  return <div className="flex flex-wrap items-center gap-3">{likeBtn}{shareBtn}</div>;
}
