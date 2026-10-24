'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Copy, FormInput, Inbox } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../actions';
import { Modal, PageTitle, toast } from '@/components/admin/ui';
import { FORM_TEMPLATES } from '@/lib/form-templates';
import type { FormDef } from '@/lib/types';

export default function FormsAdmin() {
  const sb = createClient();
  const [forms, setForms] = useState<FormDef[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [picking, setPicking] = useState(false);
  async function load() {
    const [{ data }, { data: m }] = await Promise.all([sb.from('forms').select('*').order('created_at'), sb.from('messages').select('form_id').not('form_id', 'is', null).limit(5000)]);
    setForms((data || []) as FormDef[]);
    const c: Record<string, number> = {}; (m || []).forEach((r: any) => { c[r.form_id] = (c[r.form_id] || 0) + 1; }); setCounts(c);
  }
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function create(key: string) {
    const t = FORM_TEMPLATES.find((x) => x.key === key)!;
    const { data, error } = await sb.from('forms').insert({ name: t.key === 'blank' ? 'Untitled form' : t.name, fields: t.fields(), settings: t.settings }).select().single();
    if (error) return toast(error.message, 'err');
    location.href = `/admin/forms/${data.id}`;
  }
  async function dup(f: FormDef) {
    const { error } = await sb.from('forms').insert({ name: f.name + ' (copy)', fields: f.fields, settings: f.settings });
    if (error) return toast(error.message, 'err'); toast('Form duplicated'); load();
  }
  async function del(f: FormDef) {
    if (!confirm(`Delete "${f.name}"? Sections using it will show nothing. Past submissions stay in Messages.`)) return;
    const { error } = await sb.from('forms').delete().eq('id', f.id);
    if (error) return toast(error.message, 'err'); toast('Deleted'); revalidateSite(); load();
  }
  return (
    <div>
      <PageTitle title="Forms" subtitle="Build any form — enquiries, quotes, job applications, demo requests. Add it to a page with a “Form” section. Submissions arrive in Messages.">
        <button onClick={() => setPicking(true)} className="btn-primary !py-2.5"><Plus className="h-4 w-4" />New form</button>
      </PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {forms === null ? <p className="text-sm text-slate-500">Loading…</p> : forms.length === 0 ? <p className="text-sm text-slate-500">No forms yet.</p> : forms.map((f) => (
          <div key={f.id} className="card flex flex-col p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><FormInput className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1"><Link href={`/admin/forms/${f.id}`} className="block truncate font-bold text-ink hover:text-primary">{f.name}</Link><p className="text-xs text-slate-500">{(f.fields || []).filter((x) => !['heading', 'paragraph'].includes(x.type)).length} fields</p></div>
            </div>
            <Link href={`/admin/messages?form=${f.id}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-primary"><Inbox className="h-4 w-4" />{counts[f.id] || 0} submission{counts[f.id] === 1 ? '' : 's'}</Link>
            <div className="mt-4 flex gap-1 border-t border-slate-100 pt-3">
              <Link href={`/admin/forms/${f.id}`} className="btn-ghost flex-1 !py-2"><Pencil className="h-4 w-4" />Edit</Link>
              <button onClick={() => dup(f)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-slate-100" title="Duplicate"><Copy className="h-4 w-4" /></button>
              <button onClick={() => del(f)} className="grid h-10 w-10 place-items-center rounded-xl text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={picking} onClose={() => setPicking(false)} title="Start a new form" wide>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FORM_TEMPLATES.map((t) => (
            <button key={t.key} onClick={() => create(t.key)} className="rounded-2xl border border-slate-200 p-4 text-left transition hover:-translate-y-0.5 hover:border-primary hover:shadow-lg">
              <div className="font-semibold text-ink">{t.name}</div><div className="mt-1 text-xs text-slate-500">{t.description}</div>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
