'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Pencil, Plus, Trash2, Home, Copy, Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../actions';
import { Modal, PageTitle, Toggle, slugify, toast } from '@/components/admin/ui';
import type { Page } from '@/lib/types';

export default function PagesAdmin() {
  const sb = createClient();
  const [pages, setPages] = useState<Page[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState('');
  const [title, setTitle] = useState(''); const [slug, setSlug] = useState(''); const [slugTouched, setSlugTouched] = useState(false);
  async function load() {
    const { data } = await sb.from('pages').select('*').order('position');
    setPages((data || []) as Page[]);
    const { data: s } = await sb.from('sections').select('page_id');
    const c: Record<string, number> = {}; (s || []).forEach((x: any) => (c[x.page_id] = (c[x.page_id] || 0) + 1)); setCounts(c);
  }
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function patch(p: Page, v: Partial<Page>) {
    setPages((ps) => ps!.map((x) => (x.id === p.id ? { ...x, ...v } : x)));
    const { error } = await sb.from('pages').update({ ...v, updated_at: new Date().toISOString() }).eq('id', p.id);
    if (error) toast(error.message, 'err'); else { toast('Saved'); revalidateSite(); }
  }
  async function move(i: number, d: number) {
    const list = [...pages!]; const j = i + d; if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]]; setPages(list);
    await Promise.all(list.map((p, k) => sb.from('pages').update({ position: k }).eq('id', p.id)));
    revalidateSite(); toast('Menu order updated');
  }
  async function del(p: Page) {
    if (p.slug === '') return toast("The home page can't be deleted", 'err');
    if (!confirm(`Delete the page "${p.title}" and all its sections?`)) return;
    const { error } = await sb.from('pages').delete().eq('id', p.id);
    if (error) toast(error.message, 'err'); else { toast('Page deleted'); revalidateSite(); load(); }
  }
  async function duplicatePage(p: Page) {
    let slug = `${p.slug || 'home'}-copy`; let n = 2;
    while (pages?.some((x) => x.slug === slug)) slug = `${p.slug || 'home'}-copy-${n++}`;
    const { data, error } = await sb.from('pages').insert({ title: `${p.title} (copy)`, slug, nav_label: p.nav_label, seo_title: p.seo_title, seo_description: p.seo_description, show_in_nav: false, published: false, position: pages?.length || 0 }).select().single();
    if (error) return toast(error.message, 'err');
    const { data: secs } = await sb.from('sections').select('type,visible,data,position').eq('page_id', p.id);
    if (secs?.length) await sb.from('sections').insert(secs.map((x: any) => ({ ...x, page_id: data.id })));
    toast('Page duplicated as a hidden draft'); location.href = `/admin/pages/${data.id}`;
  }
  async function create(e: React.FormEvent) {
    e.preventDefault();
    const s = slugify(slug || title);
    if (!s) return toast('Add a page address', 'err');
    const { data, error } = await sb.from('pages').insert({ title, slug: s, nav_label: title, position: pages?.length || 0 }).select().single();
    if (error) return toast(/duplicate/.test(error.message) ? 'A page with that address already exists' : error.message, 'err');
    await sb.from('sections').insert([
      { page_id: data.id, type: 'page_header', position: 0, data: { heading: title, subheading: '', background: 'dark' } },
      { page_id: data.id, type: 'rich_text', position: 1, data: { heading: '', body: 'Write your content here.', width: 'narrow', background: 'white' } },
    ]);
    revalidateSite();
    location.href = `/admin/pages/${data.id}`;
  }
  return (
    <div>
      <PageTitle title="Pages & sections" subtitle="Pages appear in the website menu in this order. Open a page to edit its sections.">
        <button onClick={() => setCreating(true)} className="btn-primary !py-2.5"><Plus className="h-4 w-4" />New page</button>
      </PageTitle>
      <label className="relative mb-3 block sm:w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages…" className="input !py-2 !pl-9" /></label>
      <div className="card divide-y divide-slate-100 overflow-hidden">
        {pages === null ? <p className="p-6 text-sm text-slate-500">Loading…</p> : pages.map((p, i) => (q && !(p.title + ' ' + p.slug).toLowerCase().includes(q.toLowerCase())) ? null : (
          <div key={p.id} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
            <div className="flex flex-col">
              <button onClick={() => move(i, -1)} className="grid h-6 w-6 place-items-center rounded hover:bg-slate-100"><ChevronUp className="h-4 w-4" /></button>
              <button onClick={() => move(i, 1)} className="grid h-6 w-6 place-items-center rounded hover:bg-slate-100"><ChevronDown className="h-4 w-4" /></button>
            </div>
            <div className="min-w-0 flex-1">
              <Link href={`/admin/pages/${p.id}`} className="flex items-center gap-2 font-semibold text-ink hover:text-primary">{p.slug === '' ? <Home className="h-4 w-4 text-primary" /> : null}{p.title}</Link>
              <div className="text-xs text-slate-500">/{p.slug} · {counts[p.id] || 0} sections</div>
            </div>
            <Toggle checked={p.show_in_nav} onChange={(v) => patch(p, { show_in_nav: v })} label="In menu" />
            <Toggle checked={p.published} onChange={(v) => patch(p, { published: v })} label="Published" />
            <div className="flex gap-1">
              <a href={'/' + p.slug} target="_blank" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" title="View"><ExternalLink className="h-4 w-4" /></a>
              <button onClick={() => duplicatePage(p)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" title="Duplicate page"><Copy className="h-4 w-4" /></button>
              <Link href={`/admin/pages/${p.id}`} className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white" title="Edit"><Pencil className="h-4 w-4" /></Link>
              <button onClick={() => del(p)} className="grid h-9 w-9 place-items-center rounded-lg text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={creating} onClose={() => setCreating(false)} title="New page">
        <form onSubmit={create} className="space-y-4">
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Page title</span><input className="input" required value={title} onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} placeholder="e.g. Careers" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Address</span><div className="flex items-center gap-2"><span className="text-sm text-slate-500">/</span><input className="input" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} placeholder="careers" /></div></label>
          <button className="btn-primary w-full">Create page</button>
        </form>
      </Modal>
    </div>
  );
}
