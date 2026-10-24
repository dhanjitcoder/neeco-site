'use client';
import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../actions';
import { SETTINGS_GROUPS } from '@/lib/schema';
import { Fields } from '@/components/admin/FieldEditor';
import { PageTitle, toast } from '@/components/admin/ui';
import { DEFAULT_SETTINGS } from '@/lib/defaults';

export default function SettingsAdmin() {
  const sb = createClient();
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [group, setGroup] = useState(SETTINGS_GROUPS[0].key);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => { sb.from('site_settings').select('data').eq('id', 1).maybeSingle().then(({ data }) => setData({ ...DEFAULT_SETTINGS, ...(data?.data || {}) })); }, []); // eslint-disable-line
  async function save() {
    setSaving(true);
    const { error } = await sb.from('site_settings').upsert({ id: 1, data, updated_at: new Date().toISOString() });
    if (error) toast(error.message, 'err'); else { await revalidateSite(); toast('Settings published'); setDirty(false); }
    setSaving(false);
  }
  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;
  const g = SETTINGS_GROUPS.find((x) => x.key === group)!;
  return (
    <div>
      <PageTitle title="Site settings" subtitle="Brand, colours, contact details, footer, SEO and more — applied across the whole website.">
        <button onClick={save} disabled={!dirty || saving} className="btn-primary !py-2.5">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{dirty ? 'Publish changes' : 'All saved'}</button>
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {SETTINGS_GROUPS.map((x) => (
            <button key={x.key} onClick={() => setGroup(x.key)} className={`shrink-0 rounded-xl px-4 py-2.5 text-left text-sm font-medium ${group === x.key ? 'bg-white text-primary shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white'}`}>{x.label}</button>
          ))}
        </nav>
        <div className="card p-6">
          <h2 className="text-lg font-bold">{g.label}</h2><p className="mb-6 text-sm text-slate-500">{g.description}</p>
          <Fields fields={g.fields} value={data[g.key] || {}} onChange={(v) => { setData({ ...data, [g.key]: v }); setDirty(true); }} />
        </div>
      </div>
    </div>
  );
}
