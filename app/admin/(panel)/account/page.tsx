'use client';
import { useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { PageTitle, toast } from '@/components/admin/ui';
export default function Account() {
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return toast('Use at least 8 characters', 'err');
    if (pw !== pw2) return toast("Passwords don't match", 'err');
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) toast(error.message, 'err'); else { toast('Password updated'); setPw(''); setPw2(''); }
  }
  return (
    <div>
      <PageTitle title="My account" subtitle="Set or change your admin password." />
      <form onSubmit={save} className="card max-w-md space-y-4 p-6">
        <label className="block"><span className="mb-1.5 block text-sm font-medium">New password</span><input className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Confirm password</span><input className="input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
        <button disabled={busy} className="btn-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}Save password</button>
      </form>
    </div>
  );
}
