'use client';
import { useState } from 'react';
import { Check, ChevronDown, Palette as PaletteIcon, RotateCcw } from 'lucide-react';
import { PALETTES, PALETTE_GROUPS, palettePatch, PALETTE_RESET, type Palette } from '@/lib/palettes';

function Swatch({ p, active, onClick }: { p: Palette; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title={p.name}
      className={`group relative overflow-hidden rounded-xl border text-left transition hover:-translate-y-0.5 hover:shadow-md ${active ? 'border-primary ring-2 ring-primary/30' : 'border-slate-200'}`}>
      <div className="relative h-12 px-2 pt-1.5" style={{ background: p.bg }}>
        <div className="h-1.5 w-8 rounded-full" style={{ background: p.heading }} />
        <div className="mt-1 h-1 w-12 rounded-full opacity-40" style={{ background: p.heading }} />
        <div className="absolute bottom-1.5 left-2 h-2.5 w-7 rounded-full" style={{ background: p.accent }} />
        <div className="absolute bottom-1.5 right-1.5 h-4 w-4 rounded-full border border-white/40" style={{ background: p.alt }} />
        {active ? <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-primary text-white"><Check className="h-2.5 w-2.5" /></span> : null}
      </div>
      <div className="truncate bg-white px-2 py-1 text-[11px] font-medium text-slate-600">{p.name}</div>
    </button>
  );
}

export default function PalettePanel({ current, onSection, onPage, onReset, onResetPage }: {
  current?: string;
  onSection: (patch: Record<string, any>) => void;
  onPage: (p: Palette, mode: 'same' | 'alternate') => void;
  onReset: (patch: Record<string, any>) => void;
  onResetPage: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [scope, setScope] = useState<'section' | 'page'>('section');
  const [mode, setMode] = useState<'same' | 'alternate'>('alternate');
  const [arm, setArm] = useState(false);
  const pick = (p: Palette) => (scope === 'section' ? onSection(palettePatch(p)) : onPage(p, mode));
  return (
    <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50/60">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
        <PaletteIcon className="h-4 w-4 text-primary" />
        <span className="text-[13px] font-semibold text-ink">Colour palette</span>
        <span className="text-[11px] text-slate-400">{PALETTES.length} themes</span>
        <ChevronDown className={`ml-auto h-4 w-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="space-y-3 px-3 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-slate-200">
              {(['section', 'page'] as const).map((s) => <button key={s} type="button" onClick={() => setScope(s)} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${scope === s ? 'bg-primary text-white' : 'text-slate-500 hover:text-ink'}`}>{s === 'section' ? 'This section' : 'Whole page'}</button>)}
            </div>
            {scope === 'page' ? (
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={mode === 'alternate'} onChange={(e) => setMode(e.target.checked ? 'alternate' : 'same')} className="h-3.5 w-3.5 accent-[rgb(var(--primary))]" />Alternate shades
              </label>
            ) : null}
          </div>
          {PALETTE_GROUPS.map((gname) => (
            <div key={gname}>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{gname}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {PALETTES.filter((p) => p.group === gname).map((p) => <Swatch key={p.id} p={p} active={scope === 'section' && current === p.id} onClick={() => pick(p)} />)}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={() => onReset(PALETTE_RESET)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"><RotateCcw className="h-3.5 w-3.5" />Reset this section</button>
            <button type="button" onClick={() => { if (!arm) { setArm(true); setTimeout(() => setArm(false), 6000); return; } setArm(false); onResetPage(); }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${arm ? 'border-red-300 bg-red-50 text-red-600' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}><RotateCcw className="h-3.5 w-3.5" />{arm ? 'Click again to reset all' : 'Reset whole page'}</button>
          </div>
          <p className="text-[11px] leading-4 text-slate-400">Sets the background, heading colour and accent (buttons, icons). Fine-tune any of them below. Changes stay in your draft until you publish.</p>
        </div>
      ) : null}
    </div>
  );
}
