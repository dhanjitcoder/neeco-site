'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

type T = { id: number; msg: React.ReactNode; kind: 'ok' | 'err' };
export function toast(msg: React.ReactNode, kind: 'ok' | 'err' = 'ok') { window.dispatchEvent(new CustomEvent('neeco-toast', { detail: { msg, kind } })); }
export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const f = (e: any) => { const id = Date.now() + Math.random(); setItems((x) => [...x, { id, ...e.detail }]); setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3500); };
    window.addEventListener('neeco-toast', f); return () => window.removeEventListener('neeco-toast', f);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] space-y-2">
      {items.map((t) => (
        <div key={t.id} className={`pointer-events-auto flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl ${t.kind === 'ok' ? 'bg-ink' : 'bg-red-600'}`}>
          {t.kind === 'ok' ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4" />}{t.msg}
        </div>
      ))}
    </div>
  );
}

export function PageTitle({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>{subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}</div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
      <button type="button" onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-primary' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      {label}
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); if (open) window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-4">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative max-h-[90vh] w-full overflow-hidden rounded-3xl bg-white shadow-2xl ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><h3 className="font-bold text-ink">{title}</h3><button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
        <div className="max-h-[calc(90vh-64px)] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-/]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

export type AdminTheme = 'light' | 'dim' | 'dark' | 'dev';
export const ADMIN_THEMES: { key: AdminTheme; label: string }[] = [{ key: 'light', label: 'Light' }, { key: 'dim', label: 'Dim' }, { key: 'dark', label: 'Dark' }, { key: 'dev', label: 'Developer' }];
export function setAdminTheme(t: AdminTheme) {
  localStorage.setItem('neeco_admin_theme', t);
  if (t === 'light') delete document.documentElement.dataset.at; else document.documentElement.dataset.at = t;
  window.dispatchEvent(new CustomEvent('neeco-admin-theme', { detail: t }));
}
export function useAdminTheme(): AdminTheme {
  const [t, setT] = useState<AdminTheme>('light');
  useEffect(() => {
    setT((localStorage.getItem('neeco_admin_theme') as AdminTheme) || 'light');
    const f = (e: any) => setT(e.detail); window.addEventListener('neeco-admin-theme', f); return () => window.removeEventListener('neeco-admin-theme', f);
  }, []);
  return t;
}
