'use client';
import { useEffect, useRef, useState } from 'react';

export type Device = 'desktop' | 'tablet' | 'mobile';
const WIDTH: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };

/** Double-buffered, zoom-to-fit preview: new versions load in a hidden frame and swap in when ready (no flash, scroll kept). */
export default function LivePreview({ base, version, device, selected, hovered, onSelect, onHover, onLoadingChange }: {
  base: string; version: number; device: Device; selected: string | null; hovered: string | null;
  onSelect: (id: string) => void; onHover?: (id: string | null) => void; onLoadingChange?: (b: boolean) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const frames = [useRef<HTMLIFrameElement>(null), useRef<HTMLIFrameElement>(null)];
  const [src, setSrc] = useState<[string, string]>([`${base}?v=${version}`, '']);
  const [active, setActive] = useState(0);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const want = useRef(version);
  const activeRef = useRef(0); activeRef.current = active;
  const selRef = useRef(selected); selRef.current = selected;
  const cbs = useRef({ onSelect, onHover }); cbs.current = { onSelect, onHover };

  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(wrap.current); return () => ro.disconnect();
  }, []);

  // new version → load into the hidden frame
  useEffect(() => {
    if (version === 0) return;
    want.current = version;
    const next = 1 - activeRef.current;
    onLoadingChange?.(true);
    setSrc((s) => { const n = [...s] as [string, string]; n[next] = `${base}?v=${version}`; return n; });
  }, [version, base]); // eslint-disable-line

  const send = (i: number, m: any) => frames[i].current?.contentWindow?.postMessage({ src: 'neeco-editor', ...m }, location.origin);
  function loaded(i: number) {
    const v = Number(new URL(src[i] || 'http://x/?v=-1', location.origin).searchParams.get('v'));
    if (v !== want.current) return;
    setActive(i); onLoadingChange?.(false);
    send(i, { type: 'select', id: selRef.current, scroll: false });
  }

  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.src !== 'neeco-preview') return;
      if (e.source !== frames[activeRef.current].current?.contentWindow) return;
      if (e.data.type === 'select') cbs.current.onSelect(e.data.id);
      if (e.data.type === 'hover') cbs.current.onHover?.(e.data.id);
      if (e.data.type === 'key') { const { key, ctrlKey, metaKey, shiftKey, altKey } = e.data; window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, metaKey, shiftKey, altKey, cancelable: true })); }
    };
    window.addEventListener('message', f); return () => window.removeEventListener('message', f);
  }, []); // eslint-disable-line

  useEffect(() => { send(active, { type: 'select', id: selected, scroll: true, smooth: true }); }, [selected]); // eslint-disable-line
  useEffect(() => { send(active, { type: 'hover', id: hovered }); }, [hovered]); // eslint-disable-line

  const W = WIDTH[device];
  const pad = device === 'desktop' ? 0 : 24;
  const scale = Math.min(1, (size.w - pad * 2) / W);
  const H = (size.h - pad * 2) / scale;

  return (
    <div ref={wrap} className={`keep-light relative h-full w-full overflow-hidden ${device === 'desktop' ? 'bg-white' : 'bg-slate-200/70'}`}>
      <div className="absolute left-1/2 top-0" style={{ width: W, height: H, marginTop: pad, transform: `translateX(-50%) scale(${scale})`, transformOrigin: 'top center' }}>
        {[0, 1].map((i) => (
          <iframe key={i} ref={frames[i]} src={src[i] || undefined} title={`Preview ${i}`} onLoad={() => src[i] && loaded(i)}
            className={`absolute inset-0 h-full w-full bg-white transition-opacity duration-150 ${device !== 'desktop' ? 'rounded-[28px] shadow-2xl ring-[10px] ring-slate-900' : ''} ${active === i ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`} />
        ))}
      </div>
    </div>
  );
}
