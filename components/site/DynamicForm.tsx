'use client';
import { useState } from 'react';
import { CheckCircle2, Loader2, Send, UploadCloud, X } from 'lucide-react';
import { buttonLook } from '@/lib/button-style';
import type { FormDef, FormField } from '@/lib/types';

const W: Record<string, string> = { full: 'sm:col-span-6', half: 'sm:col-span-3', third: 'sm:col-span-2' };
const opts = (f: FormField) => (f.options || '').split('\n').map((s) => s.trim()).filter(Boolean);

function FileInput({ f, name }: { f: FormField; name: string }) {
  const [file, setFile] = useState<File | null>(null);
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-4 py-4 text-sm transition hover:border-primary hover:bg-primary/5">
      <UploadCloud className="h-6 w-6 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        {file ? <span className="block truncate font-semibold text-ink">{file.name}</span> : <span className="font-semibold text-ink">Choose a file</span>}
        <span className="block text-xs text-slate-500">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : `${f.accept ? f.accept.replace(/\./g, '').toUpperCase() : 'Any file'} · up to ${Math.min(f.max_mb || 4, 4)} MB`}</span>
      </span>
      {file ? <button type="button" onClick={(e) => { e.preventDefault(); setFile(null); const i = (e.currentTarget.closest('label')?.querySelector('input[type=file]') as HTMLInputElement); if (i) i.value = ''; }} className="grid h-7 w-7 place-items-center rounded-full hover:bg-slate-200"><X className="h-4 w-4" /></button> : null}
      <input type="file" name={name} required={f.required} accept={f.accept || undefined} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
    </label>
  );
}

export function FieldControl({ f, dark }: { f: FormField; dark?: boolean }) {
  const name = 'f_' + f.id;
  const cls = 'input';
  switch (f.type) {
    case 'textarea': return <textarea name={name} required={f.required} rows={5} maxLength={5000} placeholder={f.placeholder} defaultValue={f.default} className={cls + ' resize-y'} />;
    case 'select': return (
      <select name={name} required={f.required} defaultValue={f.default || ''} className={cls}>
        <option value="" disabled>{f.placeholder || 'Select…'}</option>
        {opts(f).map((o) => <option key={o}>{o}</option>)}
      </select>
    );
    case 'radio': return <div className="flex flex-wrap gap-2">{opts(f).map((o) => <label key={o} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:text-primary"><input type="radio" name={name} value={o} required={f.required} className="accent-[rgb(var(--primary))]" />{o}</label>)}</div>;
    case 'checkboxes': return <div className="flex flex-wrap gap-2">{opts(f).map((o) => <label key={o} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:text-primary"><input type="checkbox" name={name} value={o} className="accent-[rgb(var(--primary))]" />{o}</label>)}</div>;
    case 'checkbox': return <label className={`inline-flex cursor-pointer items-start gap-2.5 text-sm ${dark ? 'text-white/80' : 'text-slate-700'}`}><input type="checkbox" name={name} value="Yes" required={f.required} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" />{f.placeholder || f.label}</label>;
    case 'file': return <FileInput f={f} name={name} />;
    default: return <input name={name} type={['email', 'tel', 'number', 'date', 'url'].includes(f.type) ? f.type : 'text'} required={f.required} maxLength={f.type === 'number' ? undefined : 500} placeholder={f.placeholder} defaultValue={f.default} className={cls} />;
  }
}

export default function DynamicForm({ form, card = true, dark = false, preview = false, extra, submitIcon }: { form: FormDef; card?: boolean; dark?: boolean; preview?: boolean; extra?: Record<string, string>; submitIcon?: React.ReactNode }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');
  const st = form.settings || {};
  const fields = form.fields || [];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) { setState('done'); return; }
    setState('sending'); setErr('');
    const fd = new FormData(e.currentTarget);
    for (const f of fields.filter((x) => x.type === 'file')) {
      const file = fd.get('f_' + f.id) as File | null;
      if (file && file.size > Math.min(f.max_mb || 4, 4) * 1024 * 1024) { setErr(`"${f.label}" is too large (max ${Math.min(f.max_mb || 4, 4)} MB).`); setState('error'); return; }
    }
    fd.set('_form', form.id); fd.set('_page', location.pathname);
    Object.entries(extra || {}).forEach(([k, v]) => fd.set('_x_' + k, v));
    try {
      const r = await fetch('/api/forms/submit', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not send. Please try again or call us.');
      try { window.dispatchEvent(new CustomEvent('neeco-track', { detail: { name: 'Form submitted', label: form.name } })); } catch {}
      if (st.redirect) { location.href = st.redirect; return; }
      setState('done');
    } catch (e: any) { setErr(e.message); setState('error'); }
  }
  const shell = card ? `card p-6 sm:p-8 ${dark ? '!border-white/10 !bg-white/5' : ''}` : '';
  if (state === 'done') return (
    <div className={`form-shell flex flex-col items-center p-10 text-center ${card ? 'card' : ''}`}>
      <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-500/10 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></span>
      <h3 className={`mt-5 text-xl font-bold ${dark && !card ? 'text-white' : 'text-ink'}`}>{st.success_title || 'Thank you!'}</h3>
      <p className="mt-2 max-w-md text-slate-600">{st.success_message || 'We have received your submission and will get back to you soon.'}</p>
      {preview ? <button onClick={() => setState('idle')} className="btn-ghost mt-5 !py-2">Back to form</button> : null}
    </div>
  );
  const b = st.submit || {};
  const look = buttonLook({ style: 'solid', ...b }, 'primary', false, b.full === false ? '' : 'w-full sm:w-auto');
  const lbl = dark && !card ? 'text-white/85' : 'text-slate-700';
  return (
    <form onSubmit={submit} className={`reveal in ${shell}`} encType="multipart/form-data" noValidate={preview}>
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {st.intro ? <p className="mb-6 text-slate-600">{st.intro}</p> : null}
      <div className="grid gap-5 sm:grid-cols-6">
        {fields.map((f) => {
          if (f.type === 'heading') return <h3 key={f.id} className={`col-span-full pt-2 text-lg font-bold ${dark && !card ? 'text-white' : 'text-ink'}`}>{f.label}</h3>;
          if (f.type === 'paragraph') return <p key={f.id} className="col-span-full text-sm leading-6 text-slate-500">{f.label}</p>;
          return (
            <div key={f.id} className={`col-span-full ${W[f.width || 'full']}`}>
              {f.type !== 'checkbox' ? <span className={`mb-1.5 block text-sm font-medium ${lbl}`}>{f.label}{f.required ? <span className="text-red-500"> *</span> : null}</span> : null}
              <FieldControl f={f} dark={dark && !card} />
              {f.help ? <span className="mt-1 block text-xs text-slate-400">{f.help}</span> : null}
            </div>
          );
        })}
      </div>
      {st.consent ? <p className="mt-5 text-xs text-slate-400">{st.consent}</p> : null}
      {state === 'error' ? <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{err}</p> : null}
      <div className={`mt-6 flex ${b.align === 'center' ? 'justify-center' : b.align === 'right' ? 'justify-end' : ''}`}>
        <button disabled={state === 'sending'} className={look.cls} style={look.inline}>
          {state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : (b.icon_pos === 'left' ? (submitIcon ?? <Send className="h-4 w-4" />) : null)}
          <span>{state === 'sending' ? 'Sending…' : b.label || 'Submit'}</span>
          {state !== 'sending' && b.icon_pos !== 'left' && b.icon_pos !== 'none' ? (submitIcon ?? <Send className="h-4 w-4" />) : null}
        </button>
      </div>
    </form>
  );
}
