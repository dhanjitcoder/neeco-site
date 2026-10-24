'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ExternalLink, Loader2, Save, X, Briefcase, Copy, ChevronUp, ChevronDown, Inbox } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../actions';
import { JOB_FIELDS } from '@/lib/schema';
import { Fields } from '@/components/admin/FieldEditor';
import { PageTitle, Toggle, slugify, toast } from '@/components/admin/ui';
import type { Job } from '@/lib/types';

export default function CareersAdmin() {
  const sb = createClient();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [edit, setEdit] = useState<Job | null>(null);
  const [saving, setSaving] = useState(false);
  const [apps, setApps] = useState<Record<string, number>>({});
  async function load() {
    const [{ data }, { data: m }] = await Promise.all([sb.from('jobs').select('*').order('position').order('created_at', { ascending: false }), sb.from('messages').select('subject').like('subject', 'Application:%').limit(5000)]);
    setJobs((data || []) as Job[]);
    const c: Record<string, number> = {}; (m || []).forEach((r: any) => { const t = r.subject.replace(/^Application:\s*/, ''); c[t] = (c[t] || 0) + 1; }); setApps(c);
  }
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function create() {
    const { data, error } = await sb.from('jobs').insert({ title: 'New role', slug: 'new-role-' + Date.now().toString(36), employment_type: 'Full-time', location: 'Sapatgram, Dhubri, Assam', position: (jobs?.length || 0), description: '## About the role\n\nWrite a few lines about the role.\n\n## What you will do\n\n- \n\n## What we are looking for\n\n- \n\n## Nice to have\n\n- ' }).select().single();
    if (error) return toast(error.message, 'err');
    await load(); setEdit(data as Job);
  }
  async function save(publish?: boolean) {
    if (!edit) return; setSaving(true);
    const j = { ...edit, slug: slugify(edit.slug || edit.title) || 'role', published: publish ?? edit.published, closes_on: edit.closes_on || null, form_id: edit.form_id || null, updated_at: new Date().toISOString() };
    const { id, created_at, ...rest } = j as any;
    const { error } = await sb.from('jobs').update(rest).eq('id', id);
    if (error) toast(error.message.includes('duplicate') ? 'Another job already uses this web address' : error.message, 'err');
    else { await revalidateSite(); toast(j.published ? 'Job published' : 'Saved as draft'); setEdit(null); load(); }
    setSaving(false);
  }
  async function del(j: Job) { if (!confirm(`Delete "${j.title}"?`)) return; await sb.from('jobs').delete().eq('id', j.id); toast('Deleted'); revalidateSite(); load(); }
  async function dup(j: Job) { const { id, created_at, updated_at, ...rest } = j as any; const { error } = await sb.from('jobs').insert({ ...rest, title: j.title + ' (copy)', slug: j.slug + '-copy-' + Date.now().toString(36).slice(-3), published: false }); if (error) return toast(error.message, 'err'); toast('Duplicated as draft'); load(); }
  async function togglePub(j: Job) { await sb.from('jobs').update({ published: !j.published }).eq('id', j.id); toast(j.published ? 'Unpublished' : 'Published'); revalidateSite(); load(); }
  async function move(i: number, d: number) { if (!jobs) return; const k = i + d; if (k < 0 || k >= jobs.length) return; const n = [...jobs]; [n[i], n[k]] = [n[k], n[i]]; setJobs(n); await Promise.all(n.map((x, p) => sb.from('jobs').update({ position: p }).eq('id', x.id))); revalidateSite(); }

  return (
    <div>
      <PageTitle title="Careers" subtitle="Post job openings. Published jobs appear on /careers (in the “Job openings” section) and each gets its own page with an application form.">
        <a href="/careers" target="_blank" className="btn-ghost !py-2.5"><ExternalLink className="h-4 w-4" />View careers page</a>
        <button onClick={create} className="btn-primary !py-2.5"><Plus className="h-4 w-4" />New job</button>
      </PageTitle>

      {edit ? (
        <div className="card mb-6 p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Edit job</h2>
            <button onClick={() => setEdit(null)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
          </div>
          <Fields fields={JOB_FIELDS} value={edit as any} onChange={(v) => setEdit({ ...(v as any), slug: v.slug === edit.slug && v.title !== edit.title && /^new-role/.test(edit.slug) ? slugify(v.title) : v.slug })} />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Toggle checked={edit.published} onChange={(v) => setEdit({ ...edit, published: v })} label={edit.published ? 'Published (visible on the website)' : 'Draft (hidden)'} />
            <div className="flex gap-2">
              <button onClick={() => setEdit(null)} className="btn-ghost !py-2.5">Cancel</button>
              <button onClick={() => save()} disabled={saving} className="btn-primary !py-2.5">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save</button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="card divide-y divide-slate-100 overflow-hidden">
        {jobs === null ? <p className="p-6 text-sm text-slate-500">Loading…</p> : jobs.length === 0 ? (
          <div className="p-12 text-center"><Briefcase className="mx-auto h-10 w-10 text-slate-300" /><p className="mt-3 text-sm text-slate-500">No jobs yet. The careers page shows a “send your CV” message until you publish one.</p></div>
        ) : jobs.map((j, i) => (
          <div key={j.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="flex flex-col"><button onClick={() => move(i, -1)} className="grid h-6 w-6 place-items-center rounded hover:bg-slate-100"><ChevronUp className="h-4 w-4" /></button><button onClick={() => move(i, 1)} className="grid h-6 w-6 place-items-center rounded hover:bg-slate-100"><ChevronDown className="h-4 w-4" /></button></div>
            <div className="min-w-0 flex-1">
              <button onClick={() => setEdit(j)} className="block truncate text-left font-semibold text-ink hover:text-primary">{j.title}</button>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <button onClick={() => togglePub(j)} className={`rounded-full px-2 py-0.5 font-semibold ${j.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{j.published ? 'Published' : 'Draft'}</button>
                {[j.department, j.location, j.employment_type].filter(Boolean).join(' · ')}
                {j.closes_on ? <span>· closes {new Date(j.closes_on).toLocaleDateString('en-IN')}</span> : null}
              </div>
            </div>
            <Link href={`/admin/messages?q=${encodeURIComponent('Application: ' + j.title)}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"><Inbox className="h-4 w-4" />{apps[j.title] || 0} applications</Link>
            {j.published ? <a href={`/careers/${j.slug}`} target="_blank" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" title="View"><ExternalLink className="h-4 w-4" /></a> : null}
            <button onClick={() => dup(j)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" title="Duplicate"><Copy className="h-4 w-4" /></button>
            <button onClick={() => setEdit(j)} className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white" title="Edit"><Pencil className="h-4 w-4" /></button>
            <button onClick={() => del(j)} className="grid h-9 w-9 place-items-center rounded-lg text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
