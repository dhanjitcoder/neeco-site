'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Loader2, Check, Trash2, Copy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Modal, toast } from './ui';

export type MediaItem = { name: string; url: string; size: number; created_at: string };

export const MEDIA_FOLDERS = [
  { id: '', label: 'Uploads' },
  { id: 'backgrounds', label: 'Backgrounds' },
  { id: 'icons', label: 'Icons' },
] as const;

export async function listMedia(folder = ''): Promise<MediaItem[]> {
  const sb = createClient();
  const sortBy = folder ? { column: 'name', order: 'asc' } : { column: 'created_at', order: 'desc' };
  const { data } = await sb.storage.from('media').list(folder, { limit: 1000, sortBy });
  return (data || []).filter((f) => f.id).map((f) => {
    const path = folder ? `${folder}/${f.name}` : f.name;
    return { name: path, url: sb.storage.from('media').getPublicUrl(path).data.publicUrl, size: (f.metadata as any)?.size || 0, created_at: f.created_at || '' };
  });
}

const prettyName = (n: string) => n.replace(/^.*\//, '').replace(/^[a-z0-9]{6,9}-(?=.)/, (m) => (/\d/.test(m) ? '' : m)).replace(/\.[^.]+$/, '').replace(/-/g, ' ');

export async function uploadMedia(file: File, folder = ''): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Max 10 MB per file');
  const sb = createClient();
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  const base = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'file';
  const name = `${folder ? folder + '/' : ''}${Date.now().toString(36)}-${base}.${ext}`;
  const { error } = await sb.storage.from('media').upload(name, file, { cacheControl: '31536000', contentType: file.type || undefined });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(name).data.publicUrl;
}

export function MediaGrid({ onPick, selectable = false, initialFolder = '' }: { onPick?: (url: string) => void; selectable?: boolean; initialFolder?: string }) {
  const [folder, setFolder] = useState<string>(initialFolder);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [arm, setArm] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(() => { setItems(null); return listMedia(folder).then((r) => { setItems(r); setCounts((c) => ({ ...c, [folder]: r.length })); }); }, [folder]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { MEDIA_FOLDERS.forEach((f) => { if (f.id !== folder) listMedia(f.id).then((r) => setCounts((c) => ({ ...c, [f.id]: r.length }))); }); }, []); // eslint-disable-line
  const shown = (items || []).filter((m) => !q || prettyName(m.name).includes(q.toLowerCase().trim()));
  const isBg = folder === 'backgrounds';
  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try { for (const f of Array.from(files)) await uploadMedia(f, folder); toast(`${files.length} file(s) uploaded`); await load(); }
    catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  }
  async function del(name: string) {
    if (arm !== name) { setArm(name); toast('Click delete again to confirm'); setTimeout(() => setArm((a) => (a === name ? null : a)), 6000); return; }
    setArm(null);
    const { error } = await createClient().storage.from('media').remove([name]);
    if (error) toast(error.message, 'err'); else { toast('Deleted'); load(); }
  }
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl bg-slate-100 p-1">
          {MEDIA_FOLDERS.map((f) => (
            <button key={f.id || 'root'} type="button" onClick={() => { setFolder(f.id); setQ(''); }}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold ${folder === f.id ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink'}`}>
              {f.label}{counts[f.id] !== undefined ? <span className="ml-1.5 text-[11px] font-medium text-slate-400">{counts[f.id]}</span> : null}
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={folder === 'icons' ? 'Search icons… (rocket, school, chart)' : 'Search…'} className="input !h-9 min-w-0 flex-1 !py-1.5 text-sm sm:max-w-xs" />
      </div>
      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFiles(e.dataTransfer.files); }}
        className="mb-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
        <input ref={input} type="file" multiple accept="image/*,video/mp4,application/pdf" hidden onChange={(e) => onFiles(e.target.files)} />
        <button type="button" onClick={() => input.current?.click()} className="btn-primary !py-2.5" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Upload files</button>
        <p className="mt-2 text-xs text-slate-500">or drag & drop · images, PDF, MP4 · max 10 MB{folder ? ` · saves to ${MEDIA_FOLDERS.find((f) => f.id === folder)?.label}` : ''}</p>
      </div>
      {items === null ? <p className="text-sm text-slate-500">Loading…</p> : shown.length === 0 ? <p className="text-center text-sm text-slate-500">{q ? 'Nothing matches.' : 'No files yet.'}</p> : (
        <div className={`grid gap-3 ${folder === 'icons' ? 'grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8' : isBg ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'}`}>
          {shown.map((m) => (
            <div key={m.name} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white">
              <button type="button" onClick={() => onPick?.(m.url)} className={`block w-full ${isBg ? 'aspect-video' : 'aspect-square'} ${folder === 'icons' ? 'bg-white p-[22%]' : 'bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]'}`}>
                {/\.(png|jpe?g|gif|webp|svg|avif)$/i.test(m.name) ? <img src={m.url} alt="" loading="lazy" className={`h-full w-full ${isBg ? 'object-cover' : 'object-contain'}`} /> : <span className="grid h-full place-items-center text-xs font-semibold uppercase text-slate-500">{m.name.split('.').pop()}</span>}
              </button>
              <div className="flex items-center justify-between gap-1 border-t border-slate-100 px-2 py-1.5">
                <span className="truncate text-[11px] capitalize text-slate-500" title={m.name}>{folder ? prettyName(m.name) : m.name.replace(/^[a-z0-9]+-/, '')}</span>
                <div className="flex shrink-0 gap-1">
                  {selectable ? <button type="button" onClick={() => onPick?.(m.url)} className="grid h-6 w-6 place-items-center rounded-md bg-primary text-white"><Check className="h-3.5 w-3.5" /></button> : (
                    <>
                      <button type="button" title="Copy link" onClick={() => { navigator.clipboard.writeText(m.url); toast('Link copied'); }} className="grid h-6 w-6 place-items-center rounded-md hover:bg-slate-100"><Copy className="h-3.5 w-3.5" /></button>
                      <button type="button" title="Delete" onClick={() => del(m.name)} className={`grid h-6 w-6 place-items-center rounded-md text-red-600 hover:bg-red-50 ${arm === m.name ? 'bg-red-100' : ''}`}><Trash2 className="h-3.5 w-3.5" /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MediaPickerModal({ open, onClose, onPick, folder = '' }: { open: boolean; onClose: () => void; onPick: (url: string) => void; folder?: string }) {
  return <Modal open={open} onClose={onClose} title="Choose an image" wide><MediaGrid selectable initialFolder={folder} onPick={(u) => { onPick(u); onClose(); }} /></Modal>;
}
