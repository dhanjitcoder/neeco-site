'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, LockKeyhole, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Wordmark } from '@/components/site/Logo';

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'password' | 'link'>('password');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; m: string } | null>(sp.get('error') ? { t: 'err', m: 'That sign-in link has expired. Request a new one.' } : null);
  const next = sp.get('next') || '/admin';

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const sb = createClient();
    if (mode === 'password') {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { setMsg({ t: 'err', m: error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message }); setBusy(false); return; }
      localStorage.setItem('neeco_admin', '1');
      router.replace(next); router.refresh();
    } else {
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
      setBusy(false);
      if (error) setMsg({ t: 'err', m: /signups not allowed|not found/i.test(error.message) ? 'This email is not an admin.' : error.message });
      else { localStorage.setItem('neeco_admin', '1'); setMsg({ t: 'ok', m: `Sign-in link sent to ${email}. Open it on this device.` }); }
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-night px-4">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[50rem] -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center text-white">
          <div className="flex items-center justify-center gap-2.5"><Wordmark light className="h-10" /></div>
          <p className="mt-3 text-sm text-white/60">Website admin</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-8 shadow-2xl">
          <h1 className="text-xl font-bold text-ink">Sign in</h1>
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-medium">
            <button type="button" onClick={() => setMode('password')} className={`rounded-lg py-2 ${mode === 'password' ? 'bg-white shadow text-ink' : 'text-slate-500'}`}>Password</button>
            <button type="button" onClick={() => setMode('link')} className={`rounded-lg py-2 ${mode === 'link' ? 'bg-white shadow text-ink' : 'text-slate-500'}`}>Email link</button>
          </div>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          {mode === 'password' && <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Password</span><input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>}
          {msg && <p className={`rounded-xl px-4 py-3 text-sm ${msg.t === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.m}</p>}
          <button disabled={busy} className="btn-primary w-full">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === 'password' ? <LockKeyhole className="h-4 w-4" /> : <Mail className="h-4 w-4" />}{mode === 'password' ? 'Sign in' : 'Email me a sign-in link'}</button>
          {mode === 'password' && <p className="text-center text-xs text-slate-500">No password yet? Use <button type="button" className="font-semibold text-primary" onClick={() => setMode('link')}>Email link</button>, then set one under Account.</p>}
        </form>
      </div>
    </div>
  );
}
export default function Login() { return <Suspense><LoginInner /></Suspense>; }
