'use client';
import Link from 'next/link';
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, Loader2, Monitor, Plus, Smartphone, Tablet, Trash2, ExternalLink, Settings2, Undo2, Redo2,
  GripVertical, Search, X, ClipboardPaste, ClipboardCopy, Globe, RotateCcw, Check, Cloud, PanelLeft, LayoutTemplate, Sparkles, Image as ImageIcon, Type, Grid3x3,
  BarChart3, ListOrdered, Info, Briefcase, Quote, BadgeIndianRupee, Users, HelpCircle, Megaphone, Mail, Newspaper, FileText, PlayCircle, FormInput, MousePointerClick, Code2, Heading, Layers, Keyboard,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../../actions';
import { COMMON_FIELDS, SECTION_DEFS, SECTION_MAP } from '@/lib/schema';
import { Fields } from '@/components/admin/FieldEditor';
import { Modal, Toggle, slugify, toast, useAdminTheme } from '@/components/admin/ui';
import LivePreview, { type Device } from '@/components/admin/LivePreview';
import PalettePanel from '@/components/admin/PalettePanel';
import { palettePatch, PALETTE_RESET } from '@/lib/palettes';
import type { Page, Section } from '@/lib/types';

type S = Pick<Section, 'id' | 'type' | 'visible' | 'data'>;
type PageFields = Pick<Page, 'title' | 'slug' | 'nav_label' | 'seo_title' | 'seo_description' | 'published' | 'show_in_nav'>;
type Snap = { sections: S[]; page: PageFields };

const ICONS: Record<string, any> = { hero: Sparkles, page_header: Heading, logos: Layers, services: Grid3x3, features: ImageIcon, stats: BarChart3, process: ListOrdered, about: Info, portfolio: Briefcase, testimonials: Quote, pricing: BadgeIndianRupee, team: Users, faq: HelpCircle, cta: Megaphone, contact: Mail, blog_list: Newspaper, rich_text: FileText, video: PlayCircle, form: FormInput, buttons: MousePointerClick, jobs: Briefcase, image: ImageIcon, custom_html: Code2 };
const PAGE_KEYS: (keyof PageFields)[] = ['title', 'slug', 'nav_label', 'seo_title', 'seo_description', 'published', 'show_in_nav'];
const pickPage = (p: any): PageFields => Object.fromEntries(PAGE_KEYS.map((k) => [k, p?.[k] ?? (k === 'published' || k === 'show_in_nav' ? false : '')])) as any;
const secKey = (s: S) => JSON.stringify([s.type, s.visible, s.data]);
const newId = () => 'new-' + Math.random().toString(36).slice(2, 10);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const CLIP = 'neeco_section_clip';
const isTyping = () => { const a = document.activeElement as HTMLElement | null; return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };

function summaryOf(s: S) {
  const d = s.data || {};
  const txt = d.heading || d.eyebrow || d.title || (typeof d.body === 'string' ? d.body.replace(/[#*_>`-]/g, '').slice(0, 80) : '');
  return txt || (Array.isArray(d.items) && d.items.length ? `${d.items.length} items` : SECTION_MAP[s.type]?.description || '');
}

export default function PageEditor({ params }: { params: { id: string } }) {
  const sb = useMemo(() => createClient(), []);
  const dev = useAdminTheme() === 'dev';
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState<PageFields | null>(null);
  const [sections, setSections] = useState<S[]>([]);
  const [baseline, setBaseline] = useState<{ page: string; secs: Record<string, string>; order: string }>({ page: '', secs: {}, order: '' });
  const [hist, setHist] = useState<{ past: Snap[]; future: Snap[] }>({ past: [], future: [] });
  const lastEdit = useRef<{ key: string; t: number }>({ key: '', t: 0 });
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [tab, setTab] = useState<'content' | 'style' | 'json'>('content');
  const [showPage, setShowPage] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);
  const [filter, setFilter] = useState('');
  const [device, setDevice] = useState<Device>('desktop');
  const [version, setVersion] = useState(0);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [draftState, setDraftState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [publishing, setPublishing] = useState(false);
  const [restored, setRestored] = useState<string | null>(null);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [keys, setKeys] = useState(false);
  const [clip, setClip] = useState<{ type: string } | null>(null);
  const [armDiscard, setArmDiscard] = useState(false);
  const [drag, setDrag] = useState<{ id: string; over: number } | null>(null);
  const draftTimer = useRef<any>(null);
  const stateRef = useRef<Snap>({ sections: [], page: pickPage({}) });
  stateRef.current = { sections, page: page || pickPage({}) };
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // ---------- load ----------
  useEffect(() => {
    (async () => {
      const [{ data: p }, { data: s }, { data: d }] = await Promise.all([
        sb.from('pages').select('*').eq('id', params.id).single(),
        sb.from('sections').select('id,type,visible,data,position').eq('page_id', params.id).order('position'),
        sb.from('page_drafts').select('*').eq('page_id', params.id).maybeSingle(),
      ]);
      const live: S[] = (s || []).map((x: any) => ({ id: x.id, type: x.type, visible: x.visible, data: x.data || {} }));
      const lp = pickPage(p);
      setBaseline({ page: JSON.stringify(lp), secs: Object.fromEntries(live.map((x) => [x.id, secKey(x)])), order: live.map((x) => x.id).join(',') });
      let cur = live, cp = lp;
      if (d && Array.isArray(d.sections)) {
        const ds: S[] = d.sections.map((x: any) => ({ id: x.id, type: x.type, visible: x.visible !== false, data: x.data || {} }));
        const dp = { ...lp, ...pickPage({ ...lp, ...(d.page || {}) }) };
        if (JSON.stringify(ds) !== JSON.stringify(live) || JSON.stringify(dp) !== JSON.stringify(lp)) { cur = ds; cp = dp; setRestored(new Date(d.updated_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })); }
      }
      setSections(cur); setPage(cp); setLoaded(true);
      try { const c = JSON.parse(localStorage.getItem(CLIP) || 'null'); if (c?.type) setClip(c); } catch {}
    })();
  }, [params.id, sb]);

  // ---------- change tracking ----------
  const removedIds = useMemo(() => Object.keys(baseline.secs).filter((id) => !sections.some((s) => s.id === id)), [baseline, sections]);
  const isDirty = useCallback((s: S) => baseline.secs[s.id] !== secKey(s), [baseline]);
  const changeCount = useMemo(() => {
    if (!page) return 0;
    let n = sections.filter(isDirty).length + removedIds.length;
    if (JSON.stringify(page) !== baseline.page) n++;
    if (n === 0 && sections.map((s) => s.id).join(',') !== baseline.order) n = 1;
    return n;
  }, [sections, page, baseline, removedIds, isDirty]);

  // ---------- draft autosave → instant preview ----------
  const scheduleDraft = useCallback(() => {
    clearTimeout(draftTimer.current);
    setDraftState('saving');
    draftTimer.current = setTimeout(async () => {
      const { sections: secs, page: pg } = stateRef.current;
      const { error } = await sb.from('page_drafts').upsert({ page_id: params.id, page: pg, sections: secs.map((s, i) => ({ ...s, position: i })), updated_at: new Date().toISOString() });
      if (error) { setDraftState('error'); return; }
      setDraftState('saved'); setVersion((v) => v + 1);
    }, 280);
  }, [sb, params.id]);

  const commit = useCallback((next: Partial<Snap>, coalesce?: string) => {
    const now = Date.now();
    const same = coalesce && lastEdit.current.key === coalesce && now - lastEdit.current.t < 1200;
    lastEdit.current = { key: coalesce || '', t: now };
    if (!same) setHist((h) => ({ past: [...h.past.slice(-80), clone(stateRef.current)], future: [] }));
    if (next.sections) setSections(next.sections);
    if (next.page) setPage(next.page);
    scheduleDraft();
  }, [scheduleDraft]);

  const undo = useCallback(() => setHist((h) => {
    if (!h.past.length) return h;
    const prev = h.past[h.past.length - 1];
    const cur = clone(stateRef.current);
    setSections(prev.sections); setPage(prev.page); lastEdit.current = { key: '', t: 0 }; scheduleDraft();
    return { past: h.past.slice(0, -1), future: [cur, ...h.future] };
  }), [scheduleDraft]);
  const redo = useCallback(() => setHist((h) => {
    if (!h.future.length) return h;
    const nxt = h.future[0];
    const cur = clone(stateRef.current);
    setSections(nxt.sections); setPage(nxt.page); lastEdit.current = { key: '', t: 0 }; scheduleDraft();
    return { past: [...h.past, cur], future: h.future.slice(1) };
  }), [scheduleDraft]);

  // ---------- section ops (all instant, drafted) ----------
  const updateData = useCallback((id: string, data: Record<string, any>) => commit({ sections: stateRef.current.sections.map((s) => (s.id === id ? { ...s, data } : s)) }, 'edit:' + id), [commit]);
  const resetColours = (x: S): S => ({ ...x, data: { ...x.data, ...PALETTE_RESET, ...(x.data?.palette ? { background: SECTION_MAP[x.type]?.defaults?.background || 'white' } : {}) } });
  const patchSection = (id: string, patch: Record<string, any>) => commit({ sections: stateRef.current.sections.map((x) => (x.id === id ? { ...x, data: { ...x.data, ...patch } } : x)) });
  const resetSection = (id: string) => commit({ sections: stateRef.current.sections.map((x) => (x.id === id ? resetColours(x) : x)) });
  const paletteAll = (p: Parameters<typeof palettePatch>[0], mode: 'same' | 'alternate') => { commit({ sections: stateRef.current.sections.map((x, i) => ({ ...x, data: { ...x.data, ...palettePatch(p, mode === 'alternate' && i % 2 === 1) } })) }); toast(`${p.name} applied to the whole page`); };
  const resetAll = () => { commit({ sections: stateRef.current.sections.map(resetColours) }); toast('Page colours reset'); };
  const toggleVisible = (id: string) => commit({ sections: sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)) });
  const moveTo = (from: number, to: number) => { if (to < 0 || to >= sections.length || from === to) return; const n = [...sections]; const [x] = n.splice(from, 1); n.splice(to, 0, x); commit({ sections: n }); };
  const duplicate = (i: number) => { const s = sections[i]; const c = { ...clone(s), id: newId() }; const n = [...sections]; n.splice(i + 1, 0, c); commit({ sections: n }); setSelected(c.id); toast('Section duplicated'); };
  const remove = (id: string) => { const i = sections.findIndex((s) => s.id === id); commit({ sections: sections.filter((s) => s.id !== id) }); if (selected === id) setSelected(null); toast(<span className="flex items-center gap-3">Section deleted<button onClick={undo} className="font-semibold underline">Undo</button></span>); void i; };
  const insert = (type: string, at: number, data?: any) => {
    const def = SECTION_MAP[type]; if (!def) return;
    const s: S = { id: newId(), type, visible: true, data: data ? clone(data) : clone(def.defaults) };
    const n = [...sections]; n.splice(at, 0, s); commit({ sections: n });
    setAdding(null); setSelected(s.id); setTab('content');
    setTimeout(() => rowRefs.current[s.id]?.scrollIntoView({ block: 'nearest' }), 50);
  };
  const startDrag = (e: React.PointerEvent, id: string, from: number) => {
    e.preventDefault(); e.stopPropagation();
    let over = from; setDrag({ id, over });
    const ids = stateRef.current.sections.map((x) => x.id);
    const onMove = (ev: PointerEvent) => {
      let slot = ids.length;
      for (let k = 0; k < ids.length; k++) { const r = rowRefs.current[ids[k]]?.getBoundingClientRect(); if (r && ev.clientY < r.top + r.height / 2) { slot = k; break; } }
      if (slot !== over) { over = slot; setDrag({ id, over: slot }); }
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); setDrag(null); const to = over > from ? over - 1 : over; if (to !== from) moveTo(from, to); };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  };
  const copySection = (s: S) => { const c = { type: s.type, data: s.data }; localStorage.setItem(CLIP, JSON.stringify(c)); setClip(c); toast('Section copied. Paste it on any page.'); };
  const paste = () => { try { const c = JSON.parse(localStorage.getItem(CLIP) || 'null'); if (!c?.type) return; const at = selected ? sections.findIndex((s) => s.id === selected) + 1 : sections.length; insert(c.type, at, c.data); toast('Section pasted'); } catch {} };

  // ---------- publish / discard ----------
  async function publish() {
    if (!page || publishing) return;
    if (!changeCount) { toast('Everything is already live'); return; }
    setPublishing(true); clearTimeout(draftTimer.current);
    try {
      const secs = stateRef.current.sections;
      if (removedIds.length) { const { error } = await sb.from('sections').delete().in('id', removedIds); if (error) throw error; }
      const idMap: Record<string, string> = {};
      const fresh = secs.map((s, i) => ({ s, i })).filter(({ s }) => s.id.startsWith('new-'));
      if (fresh.length) {
        const { data, error } = await sb.from('sections').insert(fresh.map(({ s, i }) => ({ page_id: params.id, type: s.type, visible: s.visible, data: s.data, position: i }))).select('id');
        if (error) throw error; fresh.forEach(({ s }, k) => (idMap[s.id] = data![k].id));
      }
      const liveOrder = baseline.order.split(',');
      const jobs: PromiseLike<any>[] = [];
      secs.forEach((s, i) => {
        if (s.id.startsWith('new-')) return;
        const changed = isDirty(s); const moved = liveOrder.indexOf(s.id) !== i;
        if (changed) jobs.push(sb.from('sections').update({ data: s.data, visible: s.visible, position: i, updated_at: new Date().toISOString() }).eq('id', s.id));
        else if (moved) jobs.push(sb.from('sections').update({ position: i }).eq('id', s.id));
      });
      if (JSON.stringify(page) !== baseline.page) jobs.push(sb.from('pages').update({ ...page, slug: page.slug === '' ? '' : slugify(page.slug), updated_at: new Date().toISOString() }).eq('id', params.id));
      const res = await Promise.all(jobs);
      const err = res.find((r) => r?.error)?.error; if (err) throw err;
      await sb.from('page_drafts').delete().eq('page_id', params.id);
      const finalSecs = secs.map((s) => (idMap[s.id] ? { ...s, id: idMap[s.id] } : s));
      setSections(finalSecs);
      if (selected && idMap[selected]) setSelected(idMap[selected]);
      setBaseline({ page: JSON.stringify(page), secs: Object.fromEntries(finalSecs.map((x) => [x.id, secKey(x)])), order: finalSecs.map((x) => x.id).join(',') });
      setHist({ past: [], future: [] }); setRestored(null); setDraftState('idle');
      await revalidateSite(); setVersion((v) => v + 1);
      toast('Published, live now ✨');
    } catch (e: any) { toast(/duplicate/.test(e.message || '') ? 'Another page already uses this address' : e.message || 'Publish failed', 'err'); }
    setPublishing(false);
  }
  async function discard() {
    const [{ data: p }, { data: s }] = await Promise.all([sb.from('pages').select('*').eq('id', params.id).single(), sb.from('sections').select('id,type,visible,data').eq('page_id', params.id).order('position')]);
    await sb.from('page_drafts').delete().eq('page_id', params.id);
    setSections((s || []) as S[]); setPage(pickPage(p)); setHist({ past: [], future: [] }); setRestored(null); setSelected(null); setDraftState('idle'); setVersion((v) => v + 1);
    toast('Changes discarded');
  }

  // ---------- keyboard ----------
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey; const key = e.key.toLowerCase();
      if (mod && key === 's') { e.preventDefault(); publish(); return; }
      if (mod && key === 'z' && !(document.activeElement as HTMLElement)?.isContentEditable) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (mod && key === 'y') { e.preventDefault(); redo(); return; }
      if (isTyping() || adding !== null) return;
      const idx = selected ? sections.findIndex((s) => s.id === selected) : -1;
      if (key === 'escape' && selected) { setSelected(null); return; }
      if (key === 'arrowdown' && !e.altKey) { e.preventDefault(); const n = sections[Math.min(sections.length - 1, idx + 1)]; if (n) setSelected(n.id); return; }
      if (key === 'arrowup' && !e.altKey) { e.preventDefault(); const n = sections[Math.max(0, idx - 1)]; if (n) setSelected(n.id); return; }
      if (e.altKey && key === 'arrowdown' && idx >= 0) { e.preventDefault(); moveTo(idx, idx + 1); return; }
      if (e.altKey && key === 'arrowup' && idx >= 0) { e.preventDefault(); moveTo(idx, idx - 1); return; }
      if (mod && key === 'd' && idx >= 0) { e.preventDefault(); duplicate(idx); return; }
      if (mod && key === 'c' && idx >= 0 && !window.getSelection()?.toString()) { copySection(sections[idx]); return; }
      if (mod && key === 'v' && clip) { e.preventDefault(); paste(); return; }
      if ((key === 'delete' || key === 'backspace') && idx >= 0) { e.preventDefault(); remove(sections[idx].id); return; }
      if (key === 'a' && !mod) { e.preventDefault(); setAdding(idx >= 0 ? idx + 1 : sections.length); return; }
      if (key === 'h' && idx >= 0) { toggleVisible(sections[idx].id); return; }
      if (key === '?') setKeys(true);
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => { if (draftState === 'saving') { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f);
  }, [draftState]);
  useEffect(() => { if (selected) rowRefs.current[selected]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [selected]);

  if (!loaded || !page) return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;

  const url = '/' + page.slug;
  const selIdx = selected ? sections.findIndex((s) => s.id === selected) : -1;
  const sel = selIdx >= 0 ? sections[selIdx] : null;
  const def = sel ? SECTION_MAP[sel.type] : null;
  const shown = filter ? sections.filter((s) => (SECTION_MAP[s.type]?.label + ' ' + summaryOf(s)).toLowerCase().includes(filter.toLowerCase())) : sections;
  const setPageField = (k: keyof PageFields, v: any) => commit({ page: { ...page, [k]: v } }, 'page:' + k);

  return (
    <div className="fixed inset-x-0 bottom-0 top-[57px] z-20 flex flex-col bg-slate-50 lg:left-64 lg:top-0">
      {/* ===== Top bar ===== */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3">
        <Link href="/admin/pages" className="grid h-9 w-9 place-items-center rounded-xl hover:bg-slate-100" title="All pages"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><h1 className="truncate text-[15px] font-bold text-ink">{page.title || 'Untitled'}</h1>{!page.published ? <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">Hidden page</span> : null}</div>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-slate-500">
            {url}
            <span className="text-slate-300">·</span>
            {draftState === 'saving' ? <><Loader2 className="h-3 w-3 animate-spin" />Saving draft…</> : draftState === 'error' ? <span className="text-red-600">Draft not saved</span> : changeCount ? <><Cloud className="h-3 w-3" />{changeCount} unpublished change{changeCount > 1 ? 's' : ''}</> : <><Check className="h-3 w-3 text-emerald-600" />Live and up to date</>}
          </p>
        </div>
        <div className="hidden items-center gap-0.5 rounded-xl bg-slate-100 p-0.5 md:flex">
          <button onClick={undo} disabled={!hist.past.length} title="Undo (Ctrl+Z)" className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 hover:bg-white disabled:opacity-30"><Undo2 className="h-4 w-4" /></button>
          <button onClick={redo} disabled={!hist.future.length} title="Redo (Ctrl+Shift+Z)" className="grid h-8 w-8 place-items-center rounded-lg text-slate-600 hover:bg-white disabled:opacity-30"><Redo2 className="h-4 w-4" /></button>
        </div>
        <div className="hidden items-center gap-0.5 rounded-xl bg-slate-100 p-0.5 lg:flex">
          {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([d, I]) => <button key={d} onClick={() => setDevice(d)} title={d} className={`grid h-8 w-8 place-items-center rounded-lg ${device === d ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-ink'}`}><I className="h-4 w-4" /></button>)}
        </div>
        <button onClick={() => setKeys(true)} title="Keyboard shortcuts (?)" className="hidden h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 xl:grid"><Keyboard className="h-4 w-4" /></button>
        <button onClick={() => setMobilePreview(true)} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 lg:hidden" title="Preview"><Eye className="h-4 w-4" /></button>
        <a href={url} target="_blank" title="Open live page" className="hidden h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 sm:grid"><ExternalLink className="h-4 w-4" /></a>
        {changeCount ? <button onClick={() => { if (armDiscard) { setArmDiscard(false); discard(); } else { setArmDiscard(true); setTimeout(() => setArmDiscard(false), 6000); } }} title="Discard unpublished changes" className={`hidden h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold sm:flex ${armDiscard ? 'bg-red-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}><RotateCcw className="h-3.5 w-3.5" />{armDiscard ? 'Click to confirm' : 'Discard'}</button> : null}
        <button onClick={publish} disabled={publishing || !changeCount} className="btn-primary !rounded-xl !px-4 !py-2 text-sm" title="Publish (Ctrl+S)">{publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}{changeCount ? 'Publish' : 'Published'}</button>
      </header>

      {restored ? (
        <div className="flex shrink-0 items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          <Cloud className="h-3.5 w-3.5" /><span className="flex-1">Restored your unpublished changes from {restored}.</span>
          <button onClick={() => { if (armDiscard) { setArmDiscard(false); discard(); } else { setArmDiscard(true); setTimeout(() => setArmDiscard(false), 6000); } }} className="font-semibold underline">{armDiscard ? 'Click again to discard' : 'Discard them'}</button><button onClick={() => setRestored(null)}><X className="h-3.5 w-3.5" /></button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        {/* ===== Left panel ===== */}
        <aside className="flex w-full min-w-0 shrink-0 flex-col border-r border-slate-200 bg-white lg:w-[400px] 2xl:w-[440px]">
          {!sel ? (
            <>
              <div className="shrink-0 space-y-2 border-b border-slate-100 p-3">
                <div className="flex gap-2">
                  <label className="relative flex-1"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={`Search ${sections.length} sections`} className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2 text-sm text-ink outline-none focus:border-primary focus:bg-white" /></label>
                  <button onClick={() => setShowPage(!showPage)} className={`flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold ${showPage ? 'border-primary bg-primary/5 text-primary' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><Settings2 className="h-3.5 w-3.5" />Page</button>
                </div>
                {showPage ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    {([['title', 'Page title'], ['nav_label', 'Menu label'], ['seo_title', 'SEO title']] as const).map(([k, l]) => (
                      <label key={k} className="block"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{l}</span><input className="input !rounded-lg !py-1.5" value={(page as any)[k] || ''} onChange={(e) => setPageField(k, e.target.value)} /></label>
                    ))}
                    <label className="block"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Address</span><div className="flex items-center rounded-lg border border-slate-200 bg-white pl-2.5 text-sm text-slate-400">/<input className="w-full bg-transparent py-1.5 pr-2 text-ink outline-none disabled:text-slate-400" disabled={baseline.page.includes('"slug":""')} value={page.slug} onChange={(e) => setPageField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-/]/g, '-'))} /></div></label>
                    <label className="block"><span className="mb-1 flex justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500"><span>SEO description</span><span className="font-normal normal-case">{(page.seo_description || '').length}/160</span></span><textarea rows={2} className="input !rounded-lg !py-1.5" value={page.seo_description || ''} onChange={(e) => setPageField('seo_description', e.target.value)} /></label>
                    <div className="flex gap-4"><Toggle checked={page.published} onChange={(v) => setPageField('published', v)} label="Published" /><Toggle checked={page.show_in_nav} onChange={(v) => setPageField('show_in_nav', v)} label="In menu" /></div>
                  </div>
                ) : null}
              </div>

              <div className={`min-h-0 flex-1 overflow-y-auto p-2 ${drag ? 'cursor-grabbing select-none' : ''}`}>
                {shown.length === 0 ? <p className="p-6 text-center text-sm text-slate-400">{filter ? 'No sections match.' : 'This page is empty.'}</p> : null}
                {shown.map((s) => {
                  const i = sections.indexOf(s);
                  return (
                    <Row key={s.id} s={s} i={i} dirty={isDirty(s)} hovered={hovered === s.id} dragging={drag?.id === s.id} dragOver={!!drag && drag.over === i && drag.id !== s.id} dragEnd={!!drag && drag.over === sections.length && i === sections.length - 1} draggable={!filter}
                      refCb={(el) => { rowRefs.current[s.id] = el; }}
                      onOpen={() => { setSelected(s.id); setTab('content'); }}
                      onHover={(h) => setHovered(h ? s.id : null)}
                      onToggle={() => toggleVisible(s.id)} onDuplicate={() => duplicate(i)} onDelete={() => remove(s.id)} onAddAfter={() => setAdding(i + 1)}
                      onGrab={(e) => startDrag(e, s.id, i)} />
                  );
                })}
              </div>
              <div className="flex shrink-0 gap-2 border-t border-slate-100 p-3">
                <button onClick={() => setAdding(sections.length)} className="btn-primary flex-1 !rounded-xl !py-2 text-sm"><Plus className="h-4 w-4" />Add section</button>
                {clip ? <button onClick={paste} title={`Paste ${SECTION_MAP[clip.type]?.label || 'section'} (Ctrl+V)`} className="btn-ghost !rounded-xl !px-3 !py-2"><ClipboardPaste className="h-4 w-4" /></button> : null}
              </div>
            </>
          ) : (
            <>
              {/* Section editor */}
              <div className="flex shrink-0 items-center gap-1 border-b border-slate-100 px-2 py-2">
                <button onClick={() => setSelected(null)} className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-500 hover:bg-slate-100" title="Back to sections (Esc)"><PanelLeft className="h-4 w-4" />Sections</button>
                <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
                  {(() => { const I = ICONS[sel.type] || LayoutTemplate; return <I className="h-4 w-4 shrink-0 text-primary" />; })()}
                  <span className="truncate text-sm font-bold text-ink">{def?.label || sel.type}</span>
                  <span className="text-[11px] text-slate-400">{selIdx + 1}/{sections.length}</span>
                </div>
                <button onClick={() => selIdx > 0 && setSelected(sections[selIdx - 1].id)} disabled={selIdx <= 0} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-30" title="Previous section"><ChevronLeft className="h-4 w-4" /></button>
                <button onClick={() => selIdx < sections.length - 1 && setSelected(sections[selIdx + 1].id)} disabled={selIdx >= sections.length - 1} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-30" title="Next section"><ChevronRight className="h-4 w-4" /></button>
              </div>
              <div className="flex shrink-0 gap-1 border-b border-slate-100 px-3">
                {((dev ? ['content', 'style', 'json'] : ['content', 'style']) as ('content' | 'style' | 'json')[]).map((t) => <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-3 py-2.5 text-[13px] font-semibold ${tab === t ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-ink'}`}>{t === 'content' ? 'Content' : t === 'style' ? 'Appearance' : '{ } JSON'}</button>)}
                {isDirty(sel) ? <span className="ml-auto self-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Unpublished</span> : null}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {!def ? <p className="text-sm text-slate-500">Unknown section type.</p> : tab === 'json' ? <JsonEditor key={sel.id} value={sel.data} onChange={(v) => updateData(sel.id, v)} id={sel.id} type={sel.type} />
                  : <>{tab === 'style' ? <PalettePanel current={sel.data?.palette} onSection={(pt) => patchSection(sel.id, pt)} onPage={paletteAll} onReset={() => resetSection(sel.id)} onResetPage={resetAll} /> : null}<MemoFields key={sel.id + tab + (tab === 'style' ? (sel.data?.palette || '') : '')} fields={tab === 'content' ? def.fields : COMMON_FIELDS} value={sel.data || {}} id={sel.id} onChange={updateData} /></>}
              </div>
              <div className="flex shrink-0 items-center gap-1 border-t border-slate-100 p-2">
                <button onClick={() => toggleVisible(sel.id)} className="btn-ghost !rounded-lg !px-2.5 !py-1.5 text-xs" title="Hide/show (H)">{sel.visible ? <><EyeOff className="h-3.5 w-3.5" />Hide</> : <><Eye className="h-3.5 w-3.5" />Show</>}</button>
                <button onClick={() => duplicate(selIdx)} className="btn-ghost !rounded-lg !px-2.5 !py-1.5 text-xs" title="Duplicate (Ctrl+D)"><Copy className="h-3.5 w-3.5" />Duplicate</button>
                <button onClick={() => copySection(sel)} className="btn-ghost !rounded-lg !px-2.5 !py-1.5 text-xs" title="Copy to another page"><ClipboardCopy className="h-3.5 w-3.5" />Copy</button>
                <button onClick={() => remove(sel.id)} className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-red-600 hover:bg-red-50" title="Delete (Del)"><Trash2 className="h-4 w-4" /></button>
              </div>
            </>
          )}
        </aside>

        {/* ===== Preview ===== */}
        <section className={`${mobilePreview ? 'fixed inset-0 z-[70] flex flex-col bg-white' : 'hidden'} min-w-0 flex-1 lg:static lg:flex lg:flex-col`}>
          <div className="flex h-9 shrink-0 items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 text-[11px] text-slate-500">
            {mobilePreview ? <button onClick={() => setMobilePreview(false)} className="flex items-center gap-1 font-semibold text-ink"><X className="h-4 w-4" />Close</button> : null}
            <span className="flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${previewBusy || draftState === 'saving' ? 'animate-pulse bg-amber-500' : 'bg-emerald-500'}`} />{previewBusy || draftState === 'saving' ? 'Updating preview…' : 'Live preview, shows unpublished changes'}</span>
            <span className="ml-auto hidden xl:inline">Click any section to edit it</span>
          </div>
          <div className="min-h-0 flex-1">
            <LivePreview base={`/editor-preview/${params.id}`} version={version} device={mobilePreview ? 'mobile' : device} selected={selected} hovered={hovered}
              onSelect={(id) => { setSelected(id); setTab('content'); setMobilePreview(false); }} onHover={setHovered} onLoadingChange={setPreviewBusy} />
          </div>
        </section>
      </div>

      {/* ===== Add section ===== */}
      <AddSection open={adding !== null} onClose={() => setAdding(null)} onPick={(t) => insert(t, adding ?? sections.length)} />

      <Modal open={keys} onClose={() => setKeys(false)} title="Keyboard shortcuts">
        <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {[['Ctrl S', 'Publish'], ['Ctrl Z / Ctrl Shift Z', 'Undo / redo'], ['↑ ↓', 'Select previous / next section'], ['Alt ↑ ↓', 'Move section up / down'], ['Esc', 'Back to section list'], ['A', 'Add section'], ['Ctrl D', 'Duplicate section'], ['Ctrl C / Ctrl V', 'Copy / paste section (works across pages)'], ['H', 'Hide / show section'], ['Delete', 'Delete section (undo with Ctrl Z)'], ['?', 'This list']].map(([k, d]) => (
            <Fragment key={k}><kbd className="whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-ink">{k}</kbd><span className="text-slate-600">{d}</span></Fragment>
          ))}
        </div>
      </Modal>
    </div>
  );
}

// ---------- pieces ----------
const MemoFields = memo(function MF({ fields, value, id, onChange }: { fields: any; value: any; id: string; onChange: (id: string, v: any) => void }) {
  return <Fields fields={fields} value={value} onChange={(v) => onChange(id, v)} />;
});

const Row = memo(function Row({ s, i, dirty, hovered, dragging, dragOver, dragEnd, draggable, refCb, onOpen, onHover, onToggle, onDuplicate, onDelete, onAddAfter, onGrab }: {
  s: S; i: number; dirty: boolean; hovered: boolean; dragging: boolean; dragOver: boolean; dragEnd: boolean; draggable: boolean; refCb: (el: HTMLDivElement | null) => void;
  onOpen: () => void; onHover: (b: boolean) => void; onToggle: () => void; onDuplicate: () => void; onDelete: () => void; onAddAfter: () => void; onGrab: (e: React.PointerEvent) => void;
}) {
  const def = SECTION_MAP[s.type]; const I = ICONS[s.type] || LayoutTemplate;
  return (
    <div ref={refCb} className={`group/row relative ${dragging ? 'opacity-40' : ''}`}>
      {dragOver ? <div className="absolute inset-x-2 -top-0.5 z-10 h-0.5 rounded bg-primary" /> : null}
      {dragEnd ? <div className="absolute inset-x-2 -bottom-0.5 z-10 h-0.5 rounded bg-primary" /> : null}
      <div onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)} onClick={onOpen}
        className={`flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 transition ${hovered ? 'bg-primary/5 ring-1 ring-primary/20' : 'hover:bg-slate-50'} ${!s.visible ? 'opacity-50' : ''}`}>
        <span onPointerDown={draggable ? onGrab : undefined} onClick={(e) => e.stopPropagation()} title="Drag to reorder" className={`-my-2 grid touch-none place-items-center self-stretch px-0.5 ${draggable ? 'cursor-grab active:cursor-grabbing' : 'invisible'}`}><GripVertical className="h-4 w-4 text-slate-300 group-hover/row:text-slate-500" /></span>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><I className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5"><span className="truncate text-[13px] font-semibold text-ink">{def?.label || s.type}</span>{dirty ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" title="Unpublished changes" /> : null}{!s.visible ? <EyeOff className="h-3 w-3 shrink-0 text-slate-400" /> : null}</div>
          <div className="truncate text-xs text-slate-500">{summaryOf(s)}</div>
        </div>
        <div className="flex shrink-0 items-center opacity-0 transition group-hover/row:opacity-100" onClick={(e) => e.stopPropagation()}>
          <button onClick={onToggle} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-white hover:text-ink" title={s.visible ? 'Hide' : 'Show'}>{s.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}</button>
          <button onClick={onDuplicate} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-white hover:text-ink" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
          <button onClick={onDelete} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-white hover:text-red-600" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <button onClick={onAddAfter} className="absolute -bottom-2 left-1/2 z-10 hidden h-4 -translate-x-1/2 items-center gap-0.5 rounded-full border border-primary/30 bg-white px-2 text-[10px] font-semibold text-primary shadow-sm group-hover/row:flex" title={`Add after section ${i + 1}`}><Plus className="h-2.5 w-2.5" />Add</button>
    </div>
  );
});

function JsonEditor({ value, onChange, id, type }: { value: any; onChange: (v: any) => void; id: string; type: string }) {
  const [txt, setTxt] = useState(() => JSON.stringify(value || {}, null, 2));
  const [err, setErr] = useState('');
  return (
    <div>
      <p className="mb-2 font-mono text-[10px] text-slate-400">{type} · {id}</p>
      <textarea spellCheck={false} value={txt} onChange={(e) => { setTxt(e.target.value); try { const v = JSON.parse(e.target.value); setErr(''); onChange(v); } catch (x: any) { setErr(x.message); } }} className="block h-[60vh] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-5 text-ink outline-none focus:border-primary" />
      <p className={`mt-2 font-mono text-xs ${err ? 'text-red-500' : 'text-slate-400'}`}>{err || 'Valid JSON. The preview updates as you type.'}</p>
    </div>
  );
}

function AddSection({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (type: string) => void }) {
  const [q, setQ] = useState(''); const [i, setI] = useState(0);
  useEffect(() => { if (open) { setQ(''); setI(0); } }, [open]);
  const list = SECTION_DEFS.filter((d) => !q || (d.label + ' ' + d.description + ' ' + d.type).toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal open={open} onClose={onClose} title="Add a section" wide>
      <label className="relative mb-4 block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Search: hero, faq, form, pricing…" className="input !pl-9"
          onKeyDown={(e) => { if (e.key === 'Enter' && list[i]) { e.preventDefault(); onPick(list[i].type); } if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(list.length - 1, x + (window.innerWidth >= 1024 ? 3 : 1))); } if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - (window.innerWidth >= 1024 ? 3 : 1))); } if (e.key === 'ArrowRight') setI((x) => Math.min(list.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); }} />
      </label>
      <div className="grid max-h-[60vh] gap-2.5 overflow-y-auto p-0.5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((d, k) => { const I = ICONS[d.type] || LayoutTemplate; return (
          <button key={d.type} onClick={() => onPick(d.type)} onMouseEnter={() => setI(k)} className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${i === k ? 'border-primary bg-primary/5 shadow-md' : 'border-slate-200 hover:border-primary/40'}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><I className="h-4 w-4" /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{d.label}</span><span className="mt-0.5 block text-xs leading-snug text-slate-500">{d.description}</span></span>
          </button>); })}
        {!list.length ? <p className="col-span-full py-8 text-center text-sm text-slate-400">No section matches “{q}”.</p> : null}
      </div>
    </Modal>
  );
}
