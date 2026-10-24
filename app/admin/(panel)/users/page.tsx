'use client';
import { useEffect, useState } from 'react';
import { Loader2, Trash2, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { addAdmin, removeAdmin } from '../../actions';
import { PageTitle, toast } from '@/components/admin/ui';

export default function UsersAdmin() {
  const sb = createClient();
  const [list, setList] = useState<{ email: string; created_at: string }[]>([]);
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [busy, setBusy] = useState(false);
  async function load() { const { data } = await sb.from('admins').select('*').order('created_at'); setList(data || []); }
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await addAdmin(email, pw || undefined);
    setBusy(false);
    if (r.error) toast(r.error, 'err'); else { toast('Admin added'); setEmail(''); setPw(''); load(); }
  }
  async function del(e: string) { if (!confirm(`Remove ${e} as admin?`)) return; const r = await removeAdmin(e); if (r.error) toast(r.error, 'err'); else { toast('Removed'); load(); } }
  return (
    <div>
      <PageTitle title="Admins" subtitle="People who can sign in to this admin panel." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="card divide-y divide-slate-100">
          {list.map((a) => (
            <div key={a.email} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-primary to-accent font-bold uppercase text-white">{a.email[0]}</span><div><div className="font-medium text-ink">{a.email}</div><div className="text-xs text-slate-500">Added {new Date(a.created_at).toLocaleDateString('en-IN')}</div></div></div>
              <button onClick={() => del(a.email)} className="grid h-9 w-9 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <form onSubmit={add} className="card h-fit space-y-4 p-6">
          <h2 className="font-bold">Add an admin</h2>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Password (optional)</span><input className="input" type="text" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Leave empty to use email link" /></label>
          <button disabled={busy} className="btn-primary w-full">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}Add admin</button>
        </form>
      </div>
    </div>
  );
}
