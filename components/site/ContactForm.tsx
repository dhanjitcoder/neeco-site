'use client';
import { useState } from 'react';
import { Send, CheckCircle2, Loader2 } from 'lucide-react';

export default function ContactForm({ buttonLabel, success, subjects }: { buttonLabel: string; success?: string; subjects: string[] }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('sending'); setErr('');
    const fd = new FormData(e.currentTarget);
    const body = Object.fromEntries(fd.entries());
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, page: location.pathname }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Could not send');
      try { window.dispatchEvent(new CustomEvent('neeco-track', { detail: { name: 'Form submitted', label: 'Contact form' } })); } catch {}
      setState('done');
    } catch (e: any) { setErr(e.message); setState('error'); }
  }
  if (state === 'done') return (
    <div className="reveal in card flex flex-col items-center p-10 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-500/10 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></span>
      <h3 className="mt-5 text-xl font-bold text-ink">Message sent</h3>
      <p className="mt-2 text-slate-600">{success}</p>
    </div>
  );
  return (
    <form onSubmit={submit} className="reveal card space-y-4 p-6 sm:p-8">
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Your name *</span><input name="name" required maxLength={120} className="input" placeholder="Full name" /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Phone</span><input name="phone" type="tel" maxLength={30} className="input" placeholder="+91" /></label>
      </div>
      <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span><input name="email" type="email" maxLength={160} className="input" placeholder="you@example.com" /></label>
      {subjects.length ? (
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">I'm interested in</span>
          <select name="subject" className="input">{subjects.map((s) => <option key={s}>{s}</option>)}</select></label>
      ) : null}
      <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Message *</span><textarea name="message" required rows={5} maxLength={4000} className="input resize-y" placeholder="Tell us about your project" /></label>
      {state === 'error' ? <p className="text-sm text-red-600">{err}</p> : null}
      <button disabled={state === 'sending'} className="btn-primary w-full sm:w-auto">{state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{buttonLabel}</button>
    </form>
  );
}
