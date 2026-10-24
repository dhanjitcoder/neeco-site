'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, ExternalLink, Copy, Search, Star, Clock, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../actions';
import { PageTitle, toast } from '@/components/admin/ui';
import type { Post } from '@/lib/types';

type Tab = 'all' | 'published' | 'scheduled' | 'drafts';
const isScheduled = (p: Post) => p.published && !!p.published_at && new Date(p.published_at) > new Date();

export default function BlogAdmin() {
  const sb = useMemo(() => createClient(), []);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [creating, setCreating] = useState(false);
  const [stats, setStats] = useState<Record<string, { likes: number; shares: number }>>({});
  useEffect(() => { sb.from('post_stats').select('post_id,likes,shares').then(({ data }) => setStats(Object.fromEntries((data || []).map((r: any) => [r.post_id, r])))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function load() { const { data } = await sb.from('posts').select('id,slug,title,excerpt,cover_url,author,tags,published,published_at,created_at,updated_at,featured,reading_minutes').order('updated_at', { ascending: false }); setPosts((data || []) as Post[]); }
  useEffect(() => { load(); }, []); // eslint-disable-line
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n' && e.altKey) { e.preventDefault(); create(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }); // eslint-disable-line

  async function create() {
    if (creating) return; setCreating(true);
    const slug = 'new-post-' + Date.now().toString(36);
    const { data, error } = await sb.from('posts').insert({ title: '', slug, author: 'NeecoTech', format: 'html', content: '' }).select('id').single();
    if (error) { setCreating(false); return toast(error.message, 'err'); }
    location.href = `/admin/blog/${data.id}`;
  }
  async function duplicate(p: Post) {
    const { data: full } = await sb.from('posts').select('*').eq('id', p.id).single();
    if (!full) return;
    const { id, created_at, updated_at, ...rest } = full as any; void id; void created_at; void updated_at;
    const { data, error } = await sb.from('posts').insert({ ...rest, title: `${full.title} (copy)`, slug: `${full.slug}-copy-${Date.now().toString(36)}`, published: false, published_at: null, featured: false }).select('id').single();
    if (error) return toast(error.message, 'err');
    toast('Duplicated as a draft'); location.href = `/admin/blog/${data.id}`;
  }
  async function toggleFeatured(p: Post) { await sb.from('posts').update({ featured: !p.featured }).eq('id', p.id); load(); revalidateSite(); }
  async function del(p: Post) { if (!confirm(`Delete "${p.title || 'Untitled'}"? This can't be undone.`)) return; await sb.from('posts').delete().eq('id', p.id); toast('Deleted'); revalidateSite(); load(); }

  const counts = useMemo(() => {
    const a = posts || [];
    return { all: a.length, published: a.filter((p) => p.published && !isScheduled(p)).length, scheduled: a.filter(isScheduled).length, drafts: a.filter((p) => !p.published).length };
  }, [posts]);
  const shown = useMemo(() => (posts || []).filter((p) => {
    if (tab === 'published' && !(p.published && !isScheduled(p))) return false;
    if (tab === 'scheduled' && !isScheduled(p)) return false;
    if (tab === 'drafts' && p.published) return false;
    const s = q.toLowerCase().trim();
    return !s || (p.title || '').toLowerCase().includes(s) || (p.tags || []).some((t) => t.toLowerCase().includes(s)) || (p.excerpt || '').toLowerCase().includes(s);
  }), [posts, q, tab]);

  return (
    <div>
      <PageTitle title="Blog" subtitle="Write, schedule and publish articles. Published posts appear on /blog and in 'Latest blog posts' sections.">
        <button onClick={create} disabled={creating} className="btn-primary !py-2.5" title="New post (Ctrl+Alt+N)">{creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}New post</button>
      </PageTitle>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl bg-slate-100 p-1 text-sm">
          {(['all', 'published', 'scheduled', 'drafts'] as Tab[]).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 font-medium capitalize ${tab === t ? 'bg-white text-ink shadow-sm' : 'text-slate-500'}`}>{t} <span className="text-xs text-slate-400">{counts[t]}</span></button>)}
        </div>
        <label className="relative ml-auto w-full sm:w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, tag, summary…" className="input !py-2 !pl-9" /></label>
      </div>
      <div className="card divide-y divide-slate-100 overflow-hidden">
        {posts === null ? <p className="p-6 text-sm text-slate-500">Loading…</p> : shown.length === 0 ? (
          <div className="p-12 text-center"><p className="text-sm text-slate-500">{posts.length ? 'No posts match.' : 'No posts yet. Write your first one.'}</p>{!posts.length ? <button onClick={create} className="btn-primary mt-4 !py-2.5"><Plus className="h-4 w-4" />New post</button> : null}</div>
        ) : shown.map((p) => {
          const sch = isScheduled(p);
          return (
            <div key={p.id} className="group flex items-center gap-4 p-4 hover:bg-slate-50">
              <Link href={`/admin/blog/${p.id}`} className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-primary to-accent">{p.cover_url ? <img src={p.cover_url} alt="" className="h-full w-full object-cover" /> : null}</Link>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/blog/${p.id}`} className="block truncate font-semibold text-ink hover:text-primary">{p.title || <span className="text-slate-400">Untitled</span>}</Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${sch ? 'bg-amber-100 text-amber-700' : p.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{sch ? 'Scheduled' : p.published ? 'Published' : 'Draft'}</span>
                  {sch ? <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(p.published_at!).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span> : p.published_at ? <span>{new Date(p.published_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span> : null}
                  {p.reading_minutes ? <span>· {p.reading_minutes} min read</span> : null}
                  {stats[p.id] ? <span title="Likes · shares">· ♥ {stats[p.id].likes} · ↗ {stats[p.id].shares}</span> : null}
                  <span className="hidden sm:inline">· edited {new Date(p.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  {(p.tags || []).slice(0, 3).map((t) => <span key={t} className="hidden rounded-full bg-slate-100 px-2 py-0.5 md:inline">{t}</span>)}
                </div>
              </div>
              <button onClick={() => toggleFeatured(p)} title={p.featured ? 'Featured' : 'Mark as featured'} className={`grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100 ${p.featured ? 'text-amber-500' : 'text-slate-300 opacity-0 group-hover:opacity-100'}`}><Star className={`h-4 w-4 ${p.featured ? 'fill-current' : ''}`} /></button>
              {p.published ? <a href={`/blog/${p.slug}`} target="_blank" title="View live" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><ExternalLink className="h-4 w-4" /></a> : null}
              <button onClick={() => duplicate(p)} title="Duplicate" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Copy className="h-4 w-4" /></button>
              <Link href={`/admin/blog/${p.id}`} title="Edit" className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white"><Pencil className="h-4 w-4" /></Link>
              <button onClick={() => del(p)} title="Delete" className="grid h-9 w-9 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
