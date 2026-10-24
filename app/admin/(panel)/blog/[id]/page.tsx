'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import type { Editor } from '@tiptap/core';
import { ArrowLeft, Loader2, ExternalLink, Eye, Maximize2, Minimize2, PanelRightClose, PanelRightOpen, ImagePlus, X, Check, Cloud, CloudOff, Globe, Clock, Star, Search, ListTree, History, Images } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../../actions';
import { Toggle, slugify, toast, Modal } from '@/components/admin/ui';
import { uploadMedia, MediaPickerModal } from '@/components/admin/MediaPicker';
import type { EditorStats } from '@/components/admin/blog/RichEditor';
import type { Post } from '@/lib/types';

const RichEditor = dynamic(() => import('@/components/admin/blog/RichEditor'), { ssr: false, loading: () => <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-slate-400" /></div> });

type P = Post & { format?: string; seo_title?: string | null; seo_description?: string | null; featured?: boolean; reading_minutes?: number | null };
type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error' | 'local';
const toLocalInput = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); const off = d.getTimezoneOffset(); return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16); };
const Label = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{children}</span>;

function AutoText({ value, onChange, className, placeholder, onEnter }: { value: string; onChange: (v: string) => void; className: string; placeholder: string; onEnter?: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current; if (t) { t.style.height = '0px'; t.style.height = t.scrollHeight + 'px'; } }, [value]);
  return <textarea ref={ref} rows={1} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }} className={`block w-full resize-none overflow-hidden border-0 bg-transparent outline-none ${className}`} />;
}

export default function PostEditor({ params }: { params: { id: string } }) {
  const sb = useMemo(() => createClient(), []);
  const [p, setP] = useState<P | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [state, setState] = useState<SaveState>('idle');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [stats, setStats] = useState<EditorStats>({ words: 0, chars: 0, minutes: 1 });
  const [zen, setZen] = useState(false);
  const [side, setSide] = useState(true);
  const [preview, setPreview] = useState(false);
  const [coverPick, setCoverPick] = useState(false);
  const [backup, setBackup] = useState<{ html: string; title: string; at: number } | null>(null);
  const [outline, setOutline] = useState<{ level: number; text: string; pos: number }[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const editorRef = useRef<Editor | null>(null);
  const pRef = useRef<P | null>(null); pRef.current = p;
  const htmlRef = useRef(''); 
  const timer = useRef<any>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const BK = `neeco_post_backup_${params.id}`;

  useEffect(() => {
    sb.from('posts').select('*').eq('id', params.id).single().then(({ data }) => {
      if (!data) return;
      const post = data as P;
      const h = post.format === 'html' ? post.content || '' : (marked.parse(post.content || '', { async: false }) as string);
      htmlRef.current = h; setHtml(h); setP(post);
      try { const b = JSON.parse(localStorage.getItem(BK) || 'null'); if (b && b.at > new Date(post.updated_at).getTime() + 2000 && b.html !== h) setBackup(b); } catch {}
    });
  }, [params.id]); // eslint-disable-line

  const persist = useCallback(async (opts: { publish?: boolean; silent?: boolean } = {}) => {
    const cur = pRef.current; if (!cur) return;
    const publishing = opts.publish ?? cur.published;
    setState('saving');
    const content = editorRef.current?.getHTML() ?? htmlRef.current;
    const words = editorRef.current?.storage.characterCount?.words?.() ?? stats.words;
    const published_at = publishing ? cur.published_at || new Date().toISOString() : cur.published_at;
    const text = editorRef.current?.getText() || '';
    const excerpt = cur.excerpt?.trim() ? cur.excerpt : text.replace(/\s+/g, ' ').slice(0, 180).trim() || null;
    const row = { title: cur.title || 'Untitled post', slug: slugify(cur.slug) || slugify(cur.title) || cur.slug, excerpt, content, format: 'html', cover_url: cur.cover_url, author: cur.author, tags: cur.tags, published: publishing, published_at, seo_title: cur.seo_title || null, seo_description: cur.seo_description || null, featured: !!cur.featured, reading_minutes: Math.max(1, Math.round(words / 200)), updated_at: new Date().toISOString() };
    const { error } = await sb.from('posts').update(row).eq('id', cur.id);
    if (error) { setState('error'); toast(/duplicate/.test(error.message) ? 'Another post already uses this address' : error.message, 'err'); return; }
    setP((x) => x ? { ...x, published: row.published, published_at: row.published_at, format: 'html', reading_minutes: row.reading_minutes, slug: x.slug === cur.slug ? row.slug : x.slug } : x);
    localStorage.removeItem(BK);
    setSavedAt(new Date()); setState('saved');
    if (publishing || cur.published) await revalidateSite();
    if (!opts.silent) toast(publishing ? (cur.published ? 'Changes are live' : 'Post published 🎉') : 'Draft saved');
  }, [sb, stats.words, BK]);

  // autosave: drafts → database, published → local backup until you press Update
  const schedule = useCallback(() => {
    setState('dirty');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const cur = pRef.current; if (!cur) return;
      if (!cur.published) persist({ silent: true });
      else { localStorage.setItem(BK, JSON.stringify({ html: editorRef.current?.getHTML() ?? htmlRef.current, title: cur.title, at: Date.now() })); setState('local'); }
    }, 1200);
  }, [persist, BK]);

  const set = (v: Partial<P>) => { setP((x) => x ? { ...x, ...v } : x); schedule(); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); clearTimeout(timer.current); persist(); }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); setZen((z) => !z); }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); setPreview(true); }
      if (e.key === 'Escape' && zen) setZen(false);
    };
    const bu = (e: BeforeUnloadEvent) => { if (state === 'dirty' || state === 'saving' || state === 'local') { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('keydown', k); window.addEventListener('beforeunload', bu);
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('beforeunload', bu); };
  }, [persist, state, zen]);

  function refreshOutline(e: Editor) {
    const out: { level: number; text: string; pos: number }[] = [];
    e.state.doc.descendants((n, pos) => { if (n.type.name === 'heading') out.push({ level: n.attrs.level, text: n.textContent, pos }); return n.type.name !== 'heading'; });
    setOutline(out);
  }
  const outlineTimer = useRef<any>(null);
  const onChange = (h: string) => { htmlRef.current = h; schedule(); clearTimeout(outlineTimer.current); outlineTimer.current = setTimeout(() => editorRef.current && refreshOutline(editorRef.current), 400); };

  async function uploadCover(f?: File) { if (!f) return; try { toast('Uploading cover…'); const url = await uploadMedia(f); set({ cover_url: url }); } catch (e: any) { toast(e.message, 'err'); } }
  function addTag(t: string) { const v = t.trim().replace(/,$/, ''); if (!v || !p) return; if (!(p.tags || []).includes(v)) set({ tags: [...(p.tags || []), v] }); setTagDraft(''); }

  if (!p || html === null) return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;

  const scheduled = p.published && p.published_at && new Date(p.published_at) > new Date();
  const seoTitle = p.seo_title || p.title || 'Untitled post';
  const seoDesc = p.seo_description || p.excerpt || '';
  const statusText = state === 'saving' ? 'Saving…' : state === 'dirty' ? 'Editing…' : state === 'local' ? 'Unpublished changes' : state === 'error' ? 'Save failed' : savedAt ? `Saved ${savedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : p.published ? 'Up to date' : 'Draft';
  const StatusIcon = state === 'saving' ? Loader2 : state === 'error' ? CloudOff : state === 'local' || state === 'dirty' ? Cloud : Check;

  return (
    <div className={zen ? 'fixed inset-0 z-[60] overflow-y-auto bg-white' : ''}>
      {/* Top bar */}
      <div className={`sticky top-[57px] z-40 -mx-4 lg:top-0 mb-6 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:-mt-8 lg:px-8 ${zen ? '!top-0 !m-0 bg-white/95' : ''}`}>
        {zen ? <button onClick={() => setZen(false)} className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white" title="Exit focus mode (Esc)"><Minimize2 className="h-4 w-4" /></button>
          : <Link href="/admin/blog" className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white" title="All posts"><ArrowLeft className="h-4 w-4" /></Link>}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className={`hidden rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide sm:inline ${scheduled ? 'bg-amber-100 text-amber-700' : p.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{scheduled ? 'Scheduled' : p.published ? 'Published' : 'Draft'}</span>
          <span className={`flex items-center gap-1.5 truncate text-xs ${state === 'error' ? 'text-red-600' : state === 'local' ? 'text-amber-600' : 'text-slate-500'}`}><StatusIcon className={`h-3.5 w-3.5 ${state === 'saving' ? 'animate-spin' : ''}`} />{statusText}</span>
          <span className="hidden truncate text-xs text-slate-400 md:inline">· {stats.words.toLocaleString('en-IN')} words · {stats.minutes} min read</span>
        </div>
        <button onClick={() => setPreview(true)} className="btn-ghost !px-3 !py-2" title="Preview (Ctrl+Shift+P)"><Eye className="h-4 w-4" /><span className="hidden sm:inline">Preview</span></button>
        {!zen ? <button onClick={() => setZen(true)} className="btn-ghost hidden !px-3 !py-2 sm:inline-flex" title="Focus mode (Ctrl+Shift+F)"><Maximize2 className="h-4 w-4" /></button> : null}
        {!zen ? <button onClick={() => setSide(!side)} className="btn-ghost hidden !px-3 !py-2 lg:inline-flex" title="Toggle settings">{side ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}</button> : null}
        {p.published ? <a href={`/blog/${p.slug}`} target="_blank" className="btn-ghost !px-3 !py-2" title="View live"><ExternalLink className="h-4 w-4" /></a> : null}
        {p.published ? (<>
          <button onClick={() => { if (confirm('Unpublish this post? It will be hidden from the website.')) persist({ publish: false }); }} className="btn-ghost !px-3 !py-2 text-xs">Unpublish</button>
          <button onClick={() => { clearTimeout(timer.current); persist(); }} disabled={state === 'saving'} className="btn-primary !py-2"><Globe className="h-4 w-4" />Update</button>
        </>) : (<>
          <button onClick={() => { clearTimeout(timer.current); persist(); }} disabled={state === 'saving'} className="btn-ghost !px-3 !py-2 text-xs">Save draft</button>
          <button onClick={() => { clearTimeout(timer.current); persist({ publish: true }); }} disabled={state === 'saving'} className="btn-primary !py-2"><Globe className="h-4 w-4" />Publish</button>
        </>)}
      </div>

      {backup ? (
        <div className="mx-auto mb-5 flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <History className="h-4 w-4" /><span className="flex-1">There are unsaved edits from {new Date(backup.at).toLocaleString('en-IN')}.</span>
          <button onClick={() => { editorRef.current?.commands.setContent(backup.html); setP({ ...p, title: backup.title }); setBackup(null); setState('local'); }} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white">Restore</button>
          <button onClick={() => { localStorage.removeItem(BK); setBackup(null); }} className="rounded-lg px-3 py-1.5 font-semibold">Discard</button>
        </div>
      ) : null}

      <div className={`mx-auto grid gap-8 ${side && !zen ? 'max-w-[1240px] lg:grid-cols-[minmax(0,1fr)_320px]' : 'max-w-[860px]'}`}>
        {/* Writing canvas */}
        <div className={`min-w-0 ${zen ? 'px-4 pb-32' : ''}`}>
          <div className="keep-light rounded-3xl bg-white px-5 pb-24 pt-6 shadow-sm ring-1 ring-slate-200 sm:px-10 lg:px-14">
            {p.cover_url ? (
              <div className="group relative -mx-5 -mt-6 mb-8 overflow-hidden rounded-t-3xl sm:-mx-10 lg:-mx-14">
                <img src={p.cover_url} alt="" className="max-h-[360px] w-full object-cover" />
                <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition group-hover:opacity-100">
                  <button onClick={() => coverInput.current?.click()} className="rounded-lg bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">Change</button>
                  <button onClick={() => setCoverPick(true)} className="rounded-lg bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">Library</button>
                  <button onClick={() => set({ cover_url: null })} className="rounded-lg bg-black/60 px-2 py-1.5 text-white backdrop-blur"><X className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ) : (
              <div className="mb-4 flex gap-2 opacity-60 transition hover:opacity-100">
                <button onClick={() => coverInput.current?.click()} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"><ImagePlus className="h-3.5 w-3.5" />Add cover</button>
                <button onClick={() => setCoverPick(true)} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"><Images className="h-3.5 w-3.5" />From library</button>
              </div>
            )}
            <AutoText value={p.title} onChange={(v) => set({ title: v, ...(!p.published && (p.slug.startsWith('new-post-') || p.slug === slugify(p.title)) ? { slug: slugify(v) || p.slug } : {}) })} placeholder="Post title" onEnter={() => document.getElementById('post-excerpt')?.focus()} className="font-display text-3xl font-extrabold leading-tight text-ink placeholder:text-slate-300 sm:text-[2.6rem]" />
            <div id="post-excerpt-wrap" className="mt-3">
              <textarea id="post-excerpt" rows={2} value={p.excerpt || ''} onChange={(e) => set({ excerpt: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); editorRef.current?.commands.focus('start'); } }} placeholder="Add a short summary (shown on cards and Google)…" className="block w-full resize-none border-0 bg-transparent text-lg leading-relaxed text-slate-500 outline-none placeholder:text-slate-300" />
            </div>
            <div className="mb-6 mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 pb-5 text-xs text-slate-400">
              <span>{p.author || 'NeecoTech'}</span><span>·</span><span>{stats.minutes} min read</span>
              {(p.tags || []).map((t) => <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-500">{t}</span>)}
            </div>
            <RichEditor initialHTML={html} onChange={onChange} onStats={setStats} onEditor={(e) => { editorRef.current = e; refreshOutline(e); }} />
          </div>
          <p className="mt-3 text-center text-[11px] text-slate-400">Type <kbd className="rounded border border-slate-200 bg-white px-1">/</kbd> for blocks · Markdown shortcuts work (# , - , 1. , &gt; , ```) · Drag &amp; drop or paste images · <kbd className="rounded border border-slate-200 bg-white px-1">Ctrl S</kbd> save · <kbd className="rounded border border-slate-200 bg-white px-1">Ctrl K</kbd> link</p>
        </div>

        {/* Sidebar */}
        {side && !zen ? (
          <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-6">
            <div className="card space-y-4 p-5">
              <Toggle checked={!!p.featured} onChange={(v) => set({ featured: v })} label={<span className="flex items-center gap-1.5"><Star className="h-3.5 w-3.5" />Featured post</span> as any} />
              <label className="block"><Label>Publish date &amp; time</Label>
                <input type="datetime-local" className="input !py-2" value={toLocalInput(p.published_at)} onChange={(e) => set({ published_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400"><Clock className="h-3 w-3" />Pick a future time to schedule it.</span></label>
              <label className="block"><Label>Address</Label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-white pl-3 text-sm text-slate-400 focus-within:border-primary">/blog/<input className="w-full bg-transparent py-2 pr-3 text-ink outline-none" value={p.slug} onChange={(e) => set({ slug: e.target.value })} onBlur={() => set({ slug: slugify(p.slug) || slugify(p.title) })} /></div>
                <button type="button" onClick={() => set({ slug: slugify(p.title) })} className="mt-1 text-[11px] font-semibold text-primary">Generate from title</button></label>
              <label className="block"><Label>Author</Label><input className="input !py-2" value={p.author || ''} onChange={(e) => set({ author: e.target.value })} /></label>
              <div><Label>Tags</Label>
                <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2 focus-within:border-primary">
                  {(p.tags || []).map((t) => <span key={t} className="flex items-center gap-1 rounded-full bg-primary/10 py-0.5 pl-2.5 pr-1 text-xs font-medium text-primary">{t}<button onClick={() => set({ tags: p.tags.filter((x) => x !== t) })} className="grid h-4 w-4 place-items-center rounded-full hover:bg-primary/20"><X className="h-3 w-3" /></button></span>)}
                  <input value={tagDraft} onChange={(e) => { if (e.target.value.endsWith(',')) addTag(e.target.value); else setTagDraft(e.target.value); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagDraft); } if (e.key === 'Backspace' && !tagDraft && p.tags?.length) set({ tags: p.tags.slice(0, -1) }); }} onBlur={() => addTag(tagDraft)} placeholder={p.tags?.length ? '' : 'Type and press Enter'} className="min-w-[6rem] flex-1 bg-transparent px-1 text-sm text-ink outline-none" />
                </div></div>
            </div>

            <div className="card p-5">
              <Label>Cover image</Label>
              {p.cover_url ? <img src={p.cover_url} alt="" className="mb-2 aspect-[16/9] w-full rounded-xl object-cover" /> : null}
              <div className="flex gap-2"><button onClick={() => coverInput.current?.click()} className="btn-ghost flex-1 !py-2 text-xs"><ImagePlus className="h-3.5 w-3.5" />Upload</button><button onClick={() => setCoverPick(true)} className="btn-ghost flex-1 !py-2 text-xs"><Images className="h-3.5 w-3.5" />Library</button></div>
            </div>

            <div className="card space-y-3 p-5">
              <Label><span className="flex items-center gap-1.5"><Search className="h-3 w-3" />Google / SEO</span></Label>
              <div className="keep-light rounded-xl border border-slate-200 bg-white p-3">
                <p className="truncate text-[11px] text-slate-500">neeco.live › blog › {p.slug}</p>
                <p className="truncate text-[15px] leading-snug text-[#1a0dab]">{seoTitle}</p>
                <p className="line-clamp-2 text-xs leading-snug text-slate-600">{seoDesc || 'Add a summary or SEO description so Google shows a good snippet.'}</p>
              </div>
              <label className="block"><span className="mb-1 flex justify-between text-[11px] text-slate-500"><span>SEO title</span><span className={(p.seo_title || p.title).length > 60 ? 'text-amber-600' : ''}>{(p.seo_title || p.title).length}/60</span></span><input className="input !py-2" placeholder={p.title} value={p.seo_title || ''} onChange={(e) => set({ seo_title: e.target.value })} /></label>
              <label className="block"><span className="mb-1 flex justify-between text-[11px] text-slate-500"><span>Meta description</span><span className={seoDesc.length > 160 ? 'text-amber-600' : ''}>{seoDesc.length}/160</span></span><textarea rows={3} className="input !py-2" placeholder={p.excerpt || ''} value={p.seo_description || ''} onChange={(e) => set({ seo_description: e.target.value })} /></label>
            </div>

            <div className="card p-5">
              <Label><span className="flex items-center gap-1.5"><ListTree className="h-3 w-3" />Outline</span></Label>
              {outline.length ? <nav className="space-y-0.5">{outline.map((h, i) => (
                <button key={i} onClick={() => { const e = editorRef.current; if (!e) return; e.chain().focus().setTextSelection(h.pos + 1).run(); const dom = e.view.nodeDOM(h.pos) as HTMLElement | null; dom?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
                  className="block w-full truncate rounded-md px-2 py-1 text-left text-xs text-slate-600 hover:bg-slate-100" style={{ paddingLeft: 8 + (h.level - 1) * 12 }}>{h.text || <em className="text-slate-400">Empty heading</em>}</button>))}</nav>
                : <p className="text-xs text-slate-400">Headings you add appear here.</p>}
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
                <div><p className="text-lg font-bold text-ink">{stats.words.toLocaleString('en-IN')}</p><p className="text-[10px] uppercase tracking-wide text-slate-400">Words</p></div>
                <div><p className="text-lg font-bold text-ink">{stats.chars.toLocaleString('en-IN')}</p><p className="text-[10px] uppercase tracking-wide text-slate-400">Characters</p></div>
                <div><p className="text-lg font-bold text-ink">{stats.minutes}</p><p className="text-[10px] uppercase tracking-wide text-slate-400">Min read</p></div>
              </div>
            </div>
          </aside>
        ) : null}
      </div>

      <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => { uploadCover(e.target.files?.[0]); e.target.value = ''; }} />
      <MediaPickerModal open={coverPick} onClose={() => setCoverPick(false)} onPick={(url) => { setCoverPick(false); set({ cover_url: url }); }} />

      <Modal open={preview} onClose={() => setPreview(false)} title="Preview" wide>
        <div className="keep-light -m-6 max-h-[78vh] overflow-y-auto bg-white">
          <div className="bg-night px-6 py-12 text-white sm:px-12">
            <div className="mx-auto max-w-3xl">
              <div className="flex flex-wrap gap-2 text-sm text-white/60">{(p.tags || []).map((t) => <span key={t} className="rounded-full bg-white/10 px-3 py-1 text-white">{t}</span>)}<span>{p.author}</span><span>· {stats.minutes} min read</span></div>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">{p.title}</h1>
              {p.excerpt ? <p className="mt-4 text-lg text-white/70">{p.excerpt}</p> : null}
            </div>
          </div>
          <div className="mx-auto max-w-3xl px-6 py-10">
            {p.cover_url ? <img src={p.cover_url} alt="" className="mb-10 w-full rounded-theme shadow-xl" /> : null}
            <div className="prose-site" dangerouslySetInnerHTML={{ __html: editorRef.current?.getHTML() || htmlRef.current }} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
