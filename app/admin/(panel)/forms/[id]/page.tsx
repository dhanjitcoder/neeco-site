'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Copy, Loader2, Plus, Save, Trash2, GripVertical, Inbox } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../../actions';
import { FORM_FIELD_TYPES } from '@/lib/schema';
import { ButtonField } from '@/components/admin/FieldEditor';
import { Toggle, toast } from '@/components/admin/ui';
import DynamicForm from '@/components/site/DynamicForm';
import { LazyIcon as Icon } from '@/lib/icons-lazy';
import type { FormDef, FormField } from '@/lib/types';

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15';
const lbl = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const typeLabel = (t: string) => FORM_FIELD_TYPES.find((x) => x.value === t)?.label || t;
const typeIcon = (t: string) => FORM_FIELD_TYPES.find((x) => x.value === t)?.icon || 'Type';
const newId = () => Math.random().toString(36).slice(2, 9);

export default function FormBuilder({ params }: { params: { id: string } }) {
  const sb = createClient();
  const [form, setForm] = useState<FormDef | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<'fields' | 'settings'>('fields');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  useEffect(() => { sb.from('forms').select('*').eq('id', params.id).single().then(({ data }) => setForm(data as FormDef)); }, [params.id]); // eslint-disable-line
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f); }, [dirty]);
  if (!form) return <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading…</div>;

  const fields = form.fields || [];
  const st = form.settings || {};
  const upd = (patch: Partial<FormDef>) => { setForm({ ...form, ...patch }); setDirty(true); };
  const setFields = (fs: FormField[]) => upd({ fields: fs });
  const setField = (i: number, patch: Partial<FormField>) => setFields(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const setSt = (k: string, v: any) => upd({ settings: { ...st, [k]: v } });
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= fields.length) return; const n = [...fields]; [n[i], n[j]] = [n[j], n[i]]; setFields(n); };
  function addField(type: string) {
    const f: FormField = { id: newId(), type, label: type === 'heading' ? 'Section heading' : type === 'paragraph' ? 'Some helpful text for the visitor.' : typeLabel(type), required: false, width: 'full', ...(['select', 'radio', 'checkboxes'].includes(type) ? { options: 'Option 1\nOption 2\nOption 3' } : {}), ...(type === 'file' ? { accept: '.pdf,.doc,.docx,.jpg,.png', max_mb: 4 } : {}) };
    setFields([...fields, f]); setOpen(f.id); setAdding(false);
  }
  async function save() {
    setSaving(true);
    const { error } = await sb.from('forms').update({ name: form!.name, fields: form!.fields, settings: form!.settings, updated_at: new Date().toISOString() }).eq('id', form!.id);
    if (error) toast(error.message, 'err'); else { await revalidateSite(); setDirty(false); toast('Form saved & published'); }
    setSaving(false);
  }

  return (
    <div className="xl:-mr-8 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] xl:gap-6">
      <div className="min-w-0">
        <div className="sticky top-14 z-20 -mx-4 mb-5 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-8 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/admin/forms" className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /></Link>
            <input value={form.name} onChange={(e) => upd({ name: e.target.value })} className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-lg font-extrabold text-ink outline-none hover:bg-white focus:bg-white focus:ring-2 focus:ring-primary/20" />
            <Link href={`/admin/messages?form=${form.id}`} className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 sm:inline-flex"><Inbox className="h-4 w-4" />Submissions</Link>
            <button onClick={save} disabled={!dirty || saving} className="btn-primary !px-5 !py-2.5">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{dirty ? 'Save & publish' : 'All saved'}</button>
          </div>
        </div>

        <div className="mb-4 flex gap-1 rounded-xl bg-white p-1 text-sm shadow-sm ring-1 ring-slate-200">
          {(['fields', 'settings'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-lg px-3 py-2 font-semibold ${tab === t ? 'bg-primary text-white' : 'text-slate-600'}`}>{t === 'fields' ? `Fields (${fields.length})` : 'Button & after submit'}</button>)}
        </div>

        {tab === 'fields' ? (
          <div className="space-y-2">
            {fields.map((f, i) => {
              const isOpen = open === f.id;
              const hasOpts = ['select', 'radio', 'checkboxes'].includes(f.type);
              const deco = ['heading', 'paragraph'].includes(f.type);
              return (
                <div key={f.id} className={`rounded-2xl border bg-white ${isOpen ? 'border-primary/50 shadow-lg shadow-primary/5' : 'border-slate-200 shadow-sm'}`}>
                  <div className="flex items-center gap-2 p-2.5">
                    <GripVertical className="h-4 w-4 shrink-0 text-slate-300" />
                    <button onClick={() => setOpen(isOpen ? null : f.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon name={typeIcon(f.type)} className="h-4 w-4" /></span>
                      <span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{f.label || 'Untitled'}{f.required ? <span className="text-red-500"> *</span> : null}</span><span className="text-xs text-slate-500">{typeLabel(f.type)}{!deco ? ` · ${f.width === 'half' ? 'Half width' : f.width === 'third' ? 'One third' : 'Full width'}` : ''}</span></span>
                    </button>
                    <button onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100" title="Move up"><ChevronUp className="h-4 w-4" /></button>
                    <button onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100" title="Move down"><ChevronDown className="h-4 w-4" /></button>
                    <button onClick={() => { const n = [...fields]; n.splice(i + 1, 0, { ...f, id: newId(), label: f.label + ' (copy)' }); setFields(n); }} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100" title="Duplicate"><Copy className="h-4 w-4" /></button>
                    <button onClick={() => { if (confirm('Remove this field?')) setFields(fields.filter((x) => x.id !== f.id)); }} className="grid h-8 w-8 place-items-center rounded-lg text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  {isOpen && (
                    <div className="grid gap-4 border-t border-slate-100 p-4 sm:grid-cols-2">
                      <label className="block sm:col-span-2"><span className={lbl}>{deco ? 'Text' : 'Question / label'}</span>{f.type === 'paragraph' ? <textarea rows={3} className={inputCls} value={f.label} onChange={(e) => setField(i, { label: e.target.value })} /> : <input className={inputCls} value={f.label} onChange={(e) => setField(i, { label: e.target.value })} />}</label>
                      {!deco && (
                        <>
                          <label className="block"><span className={lbl}>Field type</span>
                            <select className={inputCls} value={f.type} onChange={(e) => setField(i, { type: e.target.value })}>{FORM_FIELD_TYPES.filter((t) => !['heading', 'paragraph'].includes(t.value)).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
                          <label className="block"><span className={lbl}>Width</span>
                            <select className={inputCls} value={f.width || 'full'} onChange={(e) => setField(i, { width: e.target.value as any })}><option value="full">Full width</option><option value="half">Half (2 per row)</option><option value="third">One third (3 per row)</option></select></label>
                          {!['radio', 'checkboxes', 'file'].includes(f.type) ? <label className="block sm:col-span-2"><span className={lbl}>{f.type === 'checkbox' ? 'Checkbox text' : f.type === 'select' ? 'Dropdown prompt' : 'Placeholder'}</span><input className={inputCls} value={f.placeholder || ''} onChange={(e) => setField(i, { placeholder: e.target.value })} /></label> : null}
                          {hasOpts ? <label className="block sm:col-span-2"><span className={lbl}>Options (one per line)</span><textarea rows={4} className={inputCls} value={f.options || ''} onChange={(e) => setField(i, { options: e.target.value })} /></label> : null}
                          {f.type === 'file' ? (
                            <>
                              <label className="block"><span className={lbl}>Allowed file types</span><input className={inputCls} placeholder=".pdf,.doc,.docx" value={f.accept || ''} onChange={(e) => setField(i, { accept: e.target.value })} /></label>
                              <label className="block"><span className={lbl}>Max size (MB, up to 4)</span><input type="number" min={1} max={4} className={inputCls} value={f.max_mb || 4} onChange={(e) => setField(i, { max_mb: Math.min(4, Math.max(1, Number(e.target.value) || 4)) })} /></label>
                            </>
                          ) : null}
                          <label className="block sm:col-span-2"><span className={lbl}>Help text (optional)</span><input className={inputCls} value={f.help || ''} onChange={(e) => setField(i, { help: e.target.value })} /></label>
                          <div className="sm:col-span-2"><Toggle checked={!!f.required} onChange={(v) => setField(i, { required: v })} label="Required" /></div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {adding ? (
              <div className="card p-4">
                <div className="mb-3 flex items-center justify-between"><span className="text-sm font-bold text-ink">Add a field</span><button onClick={() => setAdding(false)} className="text-xs font-semibold text-slate-500">Cancel</button></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {FORM_FIELD_TYPES.map((t) => <button key={t.value} onClick={() => addField(t.value)} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:border-primary hover:bg-primary/5 hover:text-primary"><Icon name={t.icon} className="h-4 w-4 shrink-0" />{t.label}</button>)}
                </div>
              </div>
            ) : <button onClick={() => setAdding(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 py-4 text-sm font-semibold text-slate-600 hover:border-primary hover:text-primary"><Plus className="h-4 w-4" />Add field</button>}
          </div>
        ) : (
          <div className="card space-y-5 p-5">
            <div><span className={lbl}>Submit button</span><ButtonField value={st.submit || { label: 'Submit' }} onChange={(v) => setSt('submit', v)} noLink /></div>
            <label className="block"><span className={lbl}>Button alignment</span><select className={inputCls} value={st.submit?.align || ''} onChange={(e) => setSt('submit', { ...(st.submit || {}), align: e.target.value })}><option value="">Left</option><option value="center">Centre</option><option value="right">Right</option></select></label>
            <label className="block"><span className={lbl}>Intro text above the fields (optional)</span><textarea rows={2} className={inputCls} value={st.intro || ''} onChange={(e) => setSt('intro', e.target.value)} /></label>
            <label className="block"><span className={lbl}>Small print below the fields (optional)</span><input className={inputCls} value={st.consent || ''} onChange={(e) => setSt('consent', e.target.value)} placeholder="e.g. We never share your details." /></label>
            <label className="block"><span className={lbl}>Thank-you heading</span><input className={inputCls} value={st.success_title || ''} onChange={(e) => setSt('success_title', e.target.value)} placeholder="Thank you!" /></label>
            <label className="block"><span className={lbl}>Thank-you message</span><textarea rows={2} className={inputCls} value={st.success_message || ''} onChange={(e) => setSt('success_message', e.target.value)} /></label>
            <label className="block"><span className={lbl}>Or send visitors to a page after submitting (optional)</span><input className={inputCls} value={st.redirect || ''} onChange={(e) => setSt('redirect', e.target.value)} placeholder="/thank-you" /></label>
            <p className="rounded-xl bg-primary/5 p-3 text-xs text-slate-600">To show this form on a page: Pages → choose a page → Add section → <b>Form</b> → pick “{form.name}”. Every submission arrives in Messages, with uploaded files attached.</p>
          </div>
        )}
      </div>

      <div className="mt-6 xl:mt-0">
        <div className="sticky top-4">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Live preview (submitting here does nothing)</span>
          <div className="keep-light max-h-[calc(100vh-60px)] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <DynamicForm key={JSON.stringify(st.submit)} form={form} preview submitIcon={st.submit?.icon ? <Icon name={st.submit.icon} className="h-4 w-4" /> : undefined} />
          </div>
        </div>
      </div>
    </div>
  );
}
