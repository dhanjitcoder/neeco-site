'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { isCustomIcon } from './icon-meta';
export { POPULAR_ICONS, isCustomIcon } from './icon-meta';

// The full Lucide registry (~1,900 icons) is loaded on demand, so admin pages open instantly.
let registry: Record<string, any> | null = null;
let pending: Promise<Record<string, any>> | null = null;
export function loadIcons() { return (pending ??= import('lucide-react').then((m) => (registry = m.icons as any))); }
export function useIcons() {
  const [r, setR] = useState(registry);
  useEffect(() => { if (!r) loadIcons().then(setR); }, []); // eslint-disable-line
  return r;
}
export function useIconNames() { const r = useIcons(); return r ? Object.keys(r) : []; }
export function LazyIcon({ name, className, style }: { name?: string; className?: string; style?: React.CSSProperties }) {
  const r = useIcons();
  if (isCustomIcon(name)) return <img src={name} alt="" className={`${className || ''} object-contain`} style={style} />;
  const C = (name && r?.[name]) || r?.Sparkles;
  if (!C) return <span className={className} style={{ display: 'inline-block', ...style }} />;
  return <C className={className} style={style} />;
}
