'use client';
import { useEffect, useState } from 'react';
import { Mail, Phone, Trash2, MessageCircle, CheckCheck, Circle, Inbox, Download, Paperclip, Search, FileDown } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { PageTitle, toast } from '@/components/admin/ui';
import { useRouter, useSearchParams } from 'next/navigation';

type M = { id: string; name: string; email: string | null; phone: string | null; subject: string | null; message: string | null; page: string | null; read: boolean; created_at: string; form_id: string | null; form_name: string | null; data: Record<string, string> | null; files: { label: string; path: string; name: string; size: number }[] | null };

export default function MessagesAdmin() {
  const sb = createClient(); const router = useRouter(); const sp = useSearchParams();
  const [formFilter, setFormFilter] = useState(sp.get('form') || '');
  const [q, setQ] = useState(sp.get('q') || '');
  const [forms, setForms] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => { sb.from('forms').select('id,name').order('created_at').then(({ data }) => setForms(data || [])); }, []); // eslint-disable-line
  async function openFile(path: string) {
    const { data, error } = await sb.storage.from('submissions').createSignedUrl(path, 600);
    if (error || !data) return toast(error?.message || 'Could not open file', 'err');
    window.open(data.signedUrl, '_blank');
  }
  const [items, setItems] = useState<M[] | null>(null);
  const [sel, setSel] = useState<M | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  async function load() { const { data } = await sb.from('messages').select('*').order('created_at', { ascending: false }).limit(500); setItems((data || []) as M[]); }
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function open(m: M) {
    setSel(m);
    if (!m.read) { await sb.from('messages').update({ read: true }).eq('id', m.id); setItems((x) => x!.map((y) => (y.id === m.id ? { ...y, read: true } : y))); router.refresh(); }
  }
  async function markUnread(m: M) { await sb.from('messages').update({ read: false }).eq('id', m.id); setItems((x) => x!.map((y) => (y.id === m.id ? { ...y, read: false } : y))); setSel(null); router.refresh(); }
  async function del(m: M) { if (!confirm('Delete this message?')) return; if (m.files?.length) await sb.storage.from('submissions').remove(m.files.map((f) => f.path)); await sb.from('messages').delete().eq('id', m.id); setSel(null); toast('Deleted'); load(); router.refresh(); }
  function exportCsv() {
    const src = list;
    const keys = Array.from(new Set(src.flatMap((m) => Object.keys(m.data || {}))));
    const rows = [['Date', 'Form', 'Name', 'Email', 'Phone', 'Subject', 'Message', ...keys], ...src.map((m) => [new Date(m.created_at).toLocaleString('en-IN'), m.form_name || 'Contact form', m.name, m.email || '', m.phone || '', m.subject || '', m.message || '', ...keys.map((k) => m.data?.[k] || '')])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'messages.csv'; a.click();
  }
  const ql = q.trim().toLowerCase();
  const list = (items || []).filter((m) => (filter === 'all' || !m.read) && (!formFilter || (formFilter === 'contact' ? !m.form_id : m.form_id === formFilter)) && (!ql || [m.name, m.email, m.phone, m.subject, m.message, ...Object.values(m.data || {})].join(' ').toLowerCase().includes(ql)));
  const fmt = (d: string) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  return (
    <div>
      <PageTitle title="Messages" subtitle="Everything sent from the website: contact enquiries, form submissions and job applications.">
        <label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-40 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary sm:w-52" /></label>
        <select value={formFilter} onChange={(e) => setFormFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"><option value="">All forms</option><option value="contact">Contact form</option>{forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
        <div className="flex rounded-xl bg-white p-1 text-sm shadow-sm ring-1 ring-slate-200">{(['all', 'unread'] as const).map((f) => <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 font-medium capitalize ${filter === f ? 'bg-primary text-white' : 'text-slate-600'}`}>{f}</button>)}</div>
        <button onClick={exportCsv} className="btn-ghost !py-2"><Download className="h-4 w-4" />CSV</button>
      </PageTitle>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_1fr]">
        <div className="card max-h-[75vh] divide-y divide-slate-100 overflow-y-auto">
          {items === null ? <p className="p-6 text-sm text-slate-500">Loading…</p> : list.length === 0 ? <div className="p-10 text-center text-sm text-slate-500"><Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />No messages</div> : list.map((m) => (
            <button key={m.id} onClick={() => open(m)} className={`block w-full p-4 text-left hover:bg-slate-50 ${sel?.id === m.id ? 'bg-primary/5' : ''}`}>
              <div className="flex items-center justify-between gap-2"><span className={`flex items-center gap-2 truncate text-sm ${m.read ? 'text-slate-700' : 'font-bold text-ink'}`}>{!m.read && <Circle className="h-2 w-2 shrink-0 fill-primary text-primary" />}{m.name}</span><span className="shrink-0 text-xs text-slate-400">{fmt(m.created_at)}</span></div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-primary">{m.subject || m.form_name || 'Contact form'}{m.files?.length ? <Paperclip className="h-3 w-3 text-slate-400" /> : null}</div>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">{m.message || Object.entries(m.data || {}).slice(0, 3).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
            </button>
          ))}
        </div>
        <div className="card p-6">
          {!sel ? <p className="py-20 text-center text-sm text-slate-400">Select a message to read it.</p> : (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="text-xl font-bold text-ink">{sel.name}</h2><p className="text-sm text-slate-500">{new Date(sel.created_at).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}{sel.page ? ` · from ${sel.page}` : ''}</p></div>
                <div className="flex gap-1">
                  <button onClick={() => markUnread(sel)} className="btn-ghost !px-3 !py-2" title="Mark unread"><CheckCheck className="h-4 w-4" /></button>
                  <button onClick={() => del(sel)} className="btn-ghost !px-3 !py-2 !text-red-600" title="Delete"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">{sel.form_name ? <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{sel.form_name}</span> : null}{sel.subject && sel.subject !== sel.form_name ? <span className="eyebrow">{sel.subject}</span> : null}</div>
              {sel.data && Object.keys(sel.data).length ? (
                <dl className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                  {Object.entries(sel.data).map(([k, v]) => <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_1fr]"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</dt><dd className="whitespace-pre-wrap break-words text-sm text-ink">{/^https?:\/\//.test(v) ? <a href={v} target="_blank" className="text-primary underline">{v}</a> : v || '—'}</dd></div>)}
                </dl>
              ) : <p className="mt-5 whitespace-pre-wrap leading-7 text-slate-700">{sel.message}</p>}
              {sel.files?.length ? <div className="mt-4 flex flex-wrap gap-2">{sel.files.map((f) => <button key={f.path} onClick={() => openFile(f.path)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:border-primary hover:text-primary"><FileDown className="h-4 w-4" />{f.label}: {f.name} <span className="text-xs text-slate-400">{(f.size / 1024 / 1024).toFixed(1)} MB</span></button>)}</div> : null}
              <div className="mt-8 flex flex-wrap gap-2">
                {sel.email ? <a href={`mailto:${sel.email}?subject=${encodeURIComponent('Re: ' + (sel.subject || 'Your enquiry'))}`} className="btn-primary !py-2.5"><Mail className="h-4 w-4" />{sel.email}</a> : null}
                {sel.phone ? <a href={`tel:${sel.phone}`} className="btn-ghost !py-2.5"><Phone className="h-4 w-4" />{sel.phone}</a> : null}
                {sel.phone ? <a href={`https://wa.me/${sel.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" className="btn-ghost !py-2.5"><MessageCircle className="h-4 w-4" />WhatsApp</a> : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
