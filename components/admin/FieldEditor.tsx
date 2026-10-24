'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import SiteButton from './AdminButton';
import { ChevronDown, ChevronUp, Copy, ImagePlus, Loader2, Plus, Trash2, Upload, X, ChevronRight, Eye, Pencil } from 'lucide-react';
import { marked } from 'marked';
import type { Field } from '@/lib/schema';
import { POPULAR_ICONS, LazyIcon as Icon, isCustomIcon, useIconNames } from '@/lib/icons-lazy';
import { MediaPickerModal, uploadMedia } from './MediaPicker';
import { Modal, Toggle, toast } from './ui';

const label = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15';

export function ImageField({ value, onChange, folder = '' }: { value: string; onChange: (v: string) => void; folder?: string }) {
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  async function up(f?: File) {
    if (!f) return; setBusy(true);
    try { onChange(await uploadMedia(f, folder)); toast('Image uploaded'); } catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  }
  return (
    <div className="flex items-start gap-3">
      <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:12px_12px]">
        {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <ImagePlus className="h-6 w-6 text-slate-300" />}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <input className={inputCls} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Paste image URL or upload" />
        <div className="flex flex-wrap gap-2">
          <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => up(e.target.files?.[0])} />
          <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}Upload</button>
          <button type="button" onClick={() => setPick(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Library</button>
          {value ? <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"><X className="h-3.5 w-3.5" />Remove</button> : null}
        </div>
      </div>
      <MediaPickerModal open={pick} folder={folder} onClose={() => setPick(false)} onPick={onChange} />
    </div>
  );
}

export function IconField({ value, onChange, allowNone = false }: { value: string; onChange: (v: string) => void; allowNone?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'library' | 'custom'>('library');
  const ql = q.toLowerCase().replace(/\s+/g, '');
  const ICON_NAMES = useIconNames();
  const names = ql ? ICON_NAMES.filter((n) => n.toLowerCase().includes(ql)).slice(0, 240) : POPULAR_ICONS.concat(ICON_NAMES.filter((n) => !POPULAR_ICONS.includes(n)).slice(0, 190));
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm hover:border-primary">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">{value ? <Icon name={value} className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</span>
          <span className="max-w-[12rem] truncate">{value ? (isCustomIcon(value) ? 'Custom icon' : value) : 'Choose icon'}</span>
        </button>
        {value && allowNone ? <button type="button" onClick={() => onChange('')} className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">No icon</button> : null}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Choose an icon" wide>
        <div className="mb-4 flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
          {(['library', 'custom'] as const).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={`flex-1 rounded-lg px-3 py-1.5 font-semibold ${tab === t ? 'bg-white text-primary shadow-sm' : 'text-slate-600'}`}>{t === 'library' ? `Icon library (${ICON_NAMES.length.toLocaleString('en-IN')})` : 'Upload your own'}</button>)}
        </div>
        {tab === 'library' ? (
          <>
            <input className={inputCls + ' mb-4'} placeholder="Search icons, e.g. phone, school, rocket, cart" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            <div className="grid max-h-[55vh] grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 md:grid-cols-8">
              {names.map((n) => (
                <button key={n} type="button" title={n} onClick={() => { onChange(n); setOpen(false); }} className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-[10px] hover:border-primary hover:bg-primary/5 ${value === n ? 'border-primary bg-primary/5' : 'border-slate-200'}`}>
                  <Icon name={n} className="h-5 w-5 text-ink" /><span className="w-full truncate text-slate-500">{n}</span>
                </button>
              ))}
            </div>
            {!names.length ? <p className="py-8 text-center text-sm text-slate-500">No icons match “{q}”.</p> : null}
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Upload an SVG or PNG (square, transparent background works best), or paste an image URL.</p>
            <ImageField folder="icons" value={isCustomIcon(value) ? value : ''} onChange={(v) => { onChange(v); if (v) setOpen(false); }} />
          </div>
        )}
      </Modal>
    </>
  );
}

function RangeField({ field, value, onChange }: { field: Extract<Field, { type: 'range' }>; value: any; onChange: (v: any) => void }) {
  const has = value !== '' && value !== undefined && value !== null;
  const def = field.unit === '%' ? 100 : Math.round((field.min + field.max) / 2);
  const v = has ? Number(value) : def;
  return (
    <div className="flex items-center gap-3">
      <input type="range" min={field.min} max={field.max} step={field.step || 1} value={v} onChange={(e) => onChange(Number(e.target.value))} className={`h-2 flex-1 cursor-pointer accent-[rgb(var(--primary))] ${has ? '' : 'opacity-40'}`} />
      <div className="flex w-28 shrink-0 items-center rounded-lg border border-slate-200 bg-white pr-2">
        <input type="number" value={has ? v : ''} placeholder="Auto" min={field.min} max={field.max} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} className="w-full rounded-lg bg-transparent px-2 py-1.5 text-sm outline-none" />
        <span className="text-xs text-slate-400">{field.unit}</span>
      </div>
      <button type="button" disabled={!has} onClick={() => onChange('')} className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 disabled:opacity-30">Reset</button>
    </div>
  );
}

const Chip = ({ on, onClick, children, title }: { on: boolean; onClick: () => void; children: React.ReactNode; title?: string }) => (
  <button type="button" title={title} onClick={onClick} className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${on ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-primary/50'}`}>{children}</button>
);

function MiniColor({ label, value, onChange }: { label: string; value?: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600">
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#ffffff'} onChange={(e) => onChange(e.target.value)} className="h-6 w-7 cursor-pointer rounded border-0 p-0" />
      {label}{value ? <button type="button" onClick={(e) => { e.preventDefault(); onChange(''); }} className="ml-auto text-slate-400 hover:text-red-600"><X className="h-3.5 w-3.5" /></button> : <span className="ml-auto text-slate-300">auto</span>}
    </label>
  );
}

export function ButtonField({ value, onChange, noLink = false }: { value: any; onChange: (v: any) => void; noLink?: boolean }) {
  const b = value || {};
  const [adv, setAdv] = useState(!!(b.style || b.shape || b.size || b.icon || b.bg));
  const set = (k: string, v: any) => onChange({ ...b, [k]: v });
  const STYLES = [['solid', 'Solid'], ['outline', 'Outline'], ['soft', 'Soft'], ['gradient', 'Gradient'], ['ghost', 'Ghost'], ['white', 'White'], ['glass', 'Glass'], ['link', 'Text link']];
  const SHAPES = [['pill', 'Pill'], ['rounded', 'Rounded'], ['soft', 'Slight'], ['square', 'Square'], ['theme', 'Theme']];
  const SIZES = [['sm', 'S'], ['md', 'M'], ['lg', 'L'], ['xl', 'XL']];
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={inputCls} placeholder="Button text" value={b.label ?? ''} onChange={(e) => set('label', e.target.value)} />
        {!noLink ? <input className={inputCls} placeholder="Link, e.g. /contact, tel:+91…, https://…" value={b.href ?? ''} onChange={(e) => set('href', e.target.value)} /> : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="keep-light flex min-h-[3rem] flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white px-3 py-2 [&_a]:pointer-events-none">
          {b.label || b.icon ? <SiteButton b={b} /> : <span className="text-xs text-slate-400">Preview</span>}
        </div>
        <button type="button" onClick={() => setAdv(!adv)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"><Pencil className="h-3.5 w-3.5" />{adv ? 'Hide design' : 'Design button'}</button>
      </div>
      {adv && (
        <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
          <div><span className={label}>Style</span><div className="flex flex-wrap gap-1.5">{STYLES.map(([v, l]) => <Chip key={v} on={(b.style || 'solid') === v} onClick={() => set('style', v)}>{l}</Chip>)}</div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><span className={label}>Shape</span><div className="flex flex-wrap gap-1.5">{SHAPES.map(([v, l]) => <Chip key={v} on={b.shape === v} onClick={() => set('shape', b.shape === v ? '' : v)}>{l}</Chip>)}</div></div>
            <div><span className={label}>Size</span><div className="flex flex-wrap gap-1.5">{SIZES.map(([v, l]) => <Chip key={v} on={(b.size || 'md') === v} onClick={() => set('size', v)}>{l}</Chip>)}</div></div>
          </div>
          <div><span className={label}>Colours</span><div className="grid gap-2 sm:grid-cols-3"><MiniColor label="Background" value={b.bg} onChange={(v) => set('bg', v)} /><MiniColor label="Text & icon" value={b.color} onChange={(v) => set('color', v)} /><MiniColor label="Border" value={b.border} onChange={(v) => set('border', v)} /></div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><span className={label}>Icon</span><IconField value={b.icon || ''} onChange={(v) => set('icon', v)} allowNone /></div>
            <div><span className={label}>Icon position</span><div className="flex flex-wrap gap-1.5">{[['left', 'Left'], ['right', 'Right'], ['only', 'Icon only']].map(([v, l]) => <Chip key={v} on={(b.icon_pos || 'right') === v} onClick={() => set('icon_pos', v)}>{l}</Chip>)}</div></div>
          </div>
          <div className="flex flex-wrap gap-4 pt-1">
            <Toggle checked={!!b.shadow} onChange={(v) => set('shadow', v)} label="Shadow" />
            <Toggle checked={!!b.full} onChange={(v) => set('full', v)} label="Full width" />
            {!noLink ? <Toggle checked={!!b.new_tab} onChange={(v) => set('new_tab', v)} label="Open in new tab" /> : null}
          </div>
          <button type="button" onClick={() => onChange({ label: b.label, href: b.href })} className="text-xs font-semibold text-slate-500 hover:text-red-600">Reset design to theme default</button>
        </div>
      )}
    </div>
  );
}

export function FormPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [forms, setForms] = useState<{ id: string; name: string }[] | null>(null);
  useEffect(() => { createClient().from('forms').select('id,name').order('created_at').then(({ data }) => setForms(data || [])); }, []);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className={inputCls + ' max-w-sm'} value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{forms === null ? 'Loading…' : '— Choose a form —'}</option>
        {(forms || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
      {value ? <Link href={`/admin/forms/${value}`} target="_blank" className="text-xs font-semibold text-primary hover:underline">Edit this form ↗</Link> : null}
      <Link href="/admin/forms" target="_blank" className="text-xs font-semibold text-slate-500 hover:text-primary">Manage forms ↗</Link>
    </div>
  );
}

function MarkdownField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-xs">
        <span className="text-slate-500">Markdown: **bold**, ## heading, - list, [link](url)</span>
        <button type="button" onClick={() => setPreview(!preview)} className="inline-flex items-center gap-1 font-semibold text-primary">{preview ? <><Pencil className="h-3.5 w-3.5" />Edit</> : <><Eye className="h-3.5 w-3.5" />Preview</>}</button>
      </div>
      {preview ? <div className="prose-site max-h-96 overflow-auto p-4 !text-sm" dangerouslySetInnerHTML={{ __html: marked.parse(value || '', { async: false }) as string }} />
        : <textarea className="block min-h-[160px] w-full resize-y p-3.5 text-sm outline-none" value={value || ''} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}

function ListField({ field, value, onChange }: { field: Extract<Field, { type: 'list' }>; value: any[]; onChange: (v: any[]) => void }) {
  const items = Array.isArray(value) ? value : [];
  const [open, setOpen] = useState<number | null>(null);
  const simple = field.fields.length === 1 && field.fields[0].type === 'text';
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const n = [...items]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); setOpen(open === i ? j : open); };
  const blank = () => Object.fromEntries(field.fields.map((f) => [f.key, f.type === 'list' ? [] : f.type === 'boolean' ? false : (f.type === 'link' || f.type === 'button') ? { label: '', href: '' } : '']));
  if (simple) {
    const k = field.fields[0].key;
    return (
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-2">
            <input className={inputCls} value={it?.[k] || ''} onChange={(e) => { const n = [...items]; n[i] = { ...it, [k]: e.target.value }; onChange(n); }} />
            <button type="button" onClick={() => move(i, -1)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-slate-100"><ChevronUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => move(i, 1)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-slate-100"><ChevronDown className="h-4 w-4" /></button>
            <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => onChange([...items, blank()])} className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-primary hover:text-primary"><Plus className="h-3.5 w-3.5" />Add {field.itemLabel?.toLowerCase() || 'item'}</button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {items.map((it, i) => {
        const title = (field.titleKey && it?.[field.titleKey]) || it?.button?.label || `${field.itemLabel || 'Item'} ${i + 1}`;
        const isOpen = open === i;
        return (
          <div key={i} className={`rounded-xl border bg-white ${isOpen ? 'border-primary/40 shadow-sm' : 'border-slate-200'}`}>
            <div className="flex items-center gap-1 px-2 py-1.5">
              <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-ink hover:bg-slate-50">
                <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition ${isOpen ? 'rotate-90' : ''}`} />
                {it?.icon ? <Icon name={it.icon} className="h-4 w-4 shrink-0 text-primary" /> : null}
                <span className="truncate">{title}</span>
              </button>
              <button type="button" title="Move up" onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100"><ChevronUp className="h-4 w-4" /></button>
              <button type="button" title="Move down" onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100"><ChevronDown className="h-4 w-4" /></button>
              <button type="button" title="Duplicate" onClick={() => { const n = [...items]; n.splice(i + 1, 0, JSON.parse(JSON.stringify(it))); onChange(n); }} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-100"><Copy className="h-4 w-4" /></button>
              <button type="button" title="Delete" onClick={() => { if (confirm('Remove this item?')) { onChange(items.filter((_, j) => j !== i)); setOpen(null); } }} className="grid h-8 w-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </div>
            {isOpen && <div className="border-t border-slate-100 p-4"><Fields fields={field.fields} value={it || {}} onChange={(v) => { const n = [...items]; n[i] = v; onChange(n); }} /></div>}
          </div>
        );
      })}
      <button type="button" onClick={() => { onChange([...items, blank()]); setOpen(items.length); }} className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-primary hover:text-primary"><Plus className="h-3.5 w-3.5" />Add {field.itemLabel?.toLowerCase() || 'item'}</button>
    </div>
  );
}

export function FieldInput({ field, value, onChange }: { field: Field; value: any; onChange: (v: any) => void }) {
  switch (field.type) {
    case 'text': case 'url': return <input className={inputCls} value={value ?? ''} placeholder={(field as any).placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'number': return <input type="number" className={inputCls + ' max-w-[10rem]'} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />;
    case 'textarea': return <textarea rows={3} className={inputCls + ' resize-y'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'html': return <textarea rows={6} spellCheck={false} className={inputCls + ' resize-y font-mono text-xs'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'markdown': return <MarkdownField value={value ?? ''} onChange={onChange} />;
    case 'image': return <ImageField value={value ?? ''} onChange={onChange} folder={(field as any).folder} />;
    case 'icon': return <IconField value={value ?? ''} onChange={onChange} />;
    case 'boolean': return <Toggle checked={!!value} onChange={onChange} />;
    case 'color': return (
      <div className="flex items-center gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000'} onChange={(e) => onChange(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 p-1" />
        <input className={inputCls + ' max-w-[9rem] font-mono'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
    case 'select': return (
      <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Default —</option>
        {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
    case 'link': return (
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={inputCls} placeholder="Button text" value={value?.label ?? ''} onChange={(e) => onChange({ ...(value || {}), label: e.target.value })} />
        <input className={inputCls} placeholder="Link, e.g. /contact or https://…" value={value?.href ?? ''} onChange={(e) => onChange({ ...(value || {}), href: e.target.value })} />
      </div>
    );
    case 'button': return <ButtonField value={value} onChange={onChange} />;
    case 'form': return <FormPicker value={value ?? ''} onChange={onChange} />;
    case 'range': return <RangeField field={field} value={value} onChange={onChange} />;
    case 'divider': return null;
    case 'list': return <ListField field={field} value={value} onChange={onChange} />;
    case 'group': return <div className="rounded-xl border border-slate-200 p-4"><Fields fields={field.fields} value={value || {}} onChange={onChange} /></div>;
  }
}

export function Fields({ fields, value, onChange }: { fields: Field[]; value: Record<string, any>; onChange: (v: Record<string, any>) => void }) {
  return (
    <div className="space-y-5">
      {fields.map((f) => (
        <div key={f.key}>
          {f.type === 'divider' ? (
            <div className="flex items-center gap-3 pt-3"><span className="text-xs font-bold uppercase tracking-wider text-primary">{f.label}</span><span className="h-px flex-1 bg-slate-200" /></div>
          ) : f.type === 'boolean' ? (
            <Toggle checked={!!value[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} label={f.label} />
          ) : (
            <>
              <span className={label}>{f.label}</span>
              <FieldInput field={f} value={value[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
            </>
          )}
          {f.help ? <p className="mt-1 text-xs text-slate-400">{f.help}</p> : null}
        </div>
      ))}
    </div>
  );
}
