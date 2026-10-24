'use client';
import { useEffect, useMemo, useState } from 'react';
import { Loader2, RotateCcw, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { revalidateSite } from '../../actions';
import { PageTitle, Toggle, toast } from '@/components/admin/ui';
import { BADGE_DEFAULTS, BADGE_PRESETS, BADGE_SHADOWS, BADGE_SHAPES, BADGE_TYPES, badgeVars, type BadgeCfg } from '@/lib/badge-style';

type Kind = 'label' | 'hero';
const KINDS: { id: Kind; name: string; help: string }[] = [
  { id: 'label', name: 'Section labels', help: 'The small badge above section headings (e.g. "OUR SERVICES").' },
  { id: 'hero', name: 'Hero badge', help: 'The badge at the top of the hero banner, with the pulsing dot.' },
];
const VAR_KEYS = ['a', 'tw', 'bw', 'ba', 'blur', 'gr', 'px', 'r', 's', 'color', 'bg', 'text', 'border', 'dcolor', 'dbg', 'dtext', 'da', 'tt', 'fw', 'ls', 'sh', 'dot'];
const WEIGHTS = [{ v: '500', l: 'Medium' }, { v: '600', l: 'Semibold' }, { v: '700', l: 'Bold' }, { v: '800', l: 'Extra bold' }];

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${on ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-primary/50'}`}>{children}</button>
);
function Row({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <div className="space-y-1.5"><div className="text-[13px] font-semibold text-ink">{label}{hint ? <span className="ml-1.5 text-[11px] font-normal text-slate-400">{hint}</span> : null}</div>{children}</div>;
}
function Slider({ value, min, max, step = 1, unit, onChange, auto }: { value: any; min: number; max: number; step?: number; unit: string; onChange: (v: any) => void; auto?: string }) {
  const has = value !== '' && value !== undefined && value !== null;
  return (
    <div className="flex items-center gap-3">
      <input type="range" min={min} max={max} step={step} value={has ? Number(value) : min} onChange={(e) => onChange(Number(e.target.value))} className={`h-2 flex-1 cursor-pointer accent-[rgb(var(--primary))] ${has ? '' : 'opacity-40'}`} />
      <span className="w-14 shrink-0 text-right text-xs tabular-nums text-slate-600">{has ? `${value}${unit}` : auto || 'Auto'}</span>
      {auto ? <button type="button" disabled={!has} onClick={() => onChange('')} className="text-[11px] font-semibold text-slate-400 hover:text-ink disabled:opacity-30">Auto</button> : null}
    </div>
  );
}
function Color({ label, value, onChange, placeholder }: { label: string; value?: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5">
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#0060f8'} onChange={(e) => onChange(e.target.value)} className={`h-8 w-9 cursor-pointer rounded-lg border-0 p-0 ${value ? '' : 'opacity-30'}`} />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium text-slate-500">{label}</div>
        <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full bg-transparent font-mono text-xs text-ink outline-none placeholder:font-sans placeholder:text-slate-400" />
      </div>
      {value ? <button type="button" onClick={() => onChange('')} className="px-1 text-[11px] font-semibold text-slate-400 hover:text-red-600">✕</button> : null}
    </div>
  );
}

function Sample({ kind, cfg, text, dark }: { kind: Kind; cfg: BadgeCfg; text: string; dark?: boolean }) {
  const p = kind === 'label' ? 'bdg' : 'bdh';
  const reset = Object.fromEntries(VAR_KEYS.map((k) => [`--${p}-${k}`, 'initial']));
  const style = { ...reset, ...badgeVars(cfg, p) } as React.CSSProperties;
  return (
    <span style={style} className="contents">
      {kind === 'label' ? <span className={`eyebrow ${dark ? 'is-dark' : ''}`}>{text}</span> : (
        <span className={`badge-hero ${dark ? 'is-dark' : ''}`}>
          <span className="hero-dot relative h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full" /></span>{text}
        </span>
      )}
    </span>
  );
}

export default function BadgesAdmin() {
  const sb = useMemo(() => createClient(), []);
  const [all, setAll] = useState<any>(null);
  const [cfg, setCfg] = useState<{ label: BadgeCfg; hero: BadgeCfg }>(BADGE_DEFAULTS);
  const [kind, setKind] = useState<Kind>('label');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sample, setSample] = useState({ label: 'Our services', hero: 'Now building for schools across Assam' });

  useEffect(() => {
    sb.from('site_settings').select('data').eq('id', 1).maybeSingle().then(({ data }) => {
      const d = data?.data || {}; setAll(d);
      setCfg({ label: d.badges?.label ?? BADGE_DEFAULTS.label, hero: d.badges?.hero ?? BADGE_DEFAULTS.hero });
    });
  }, [sb]);

  const c = cfg[kind];
  const set = (patch: Partial<BadgeCfg>) => { setCfg((x) => ({ ...x, [kind]: { ...x[kind], ...patch } })); setDirty(true); };
  async function save() {
    setSaving(true);
    const { data: cur } = await sb.from('site_settings').select('data').eq('id', 1).maybeSingle();
    const next = { ...(cur?.data || all || {}), badges: cfg };
    const { error } = await sb.from('site_settings').upsert({ id: 1, data: next, updated_at: new Date().toISOString() });
    if (error) toast(error.message, 'err'); else { await revalidateSite(); toast('Badges published to the website'); setDirty(false); setAll(next); }
    setSaving(false);
  }
  if (!all) return <p className="text-sm text-slate-500">Loading…</p>;
  const text = sample[kind];

  return (
    <div>
      <PageTitle title="Badges" subtitle="Design the small badges used across the website: shape, size, colours and background type.">
        <button onClick={save} disabled={!dirty || saving} className="btn-primary !py-2.5">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{dirty ? 'Publish changes' : 'All saved'}</button>
      </PageTitle>

      <div className="mb-5 flex flex-wrap gap-2">
        {KINDS.map((k) => <button key={k.id} onClick={() => setKind(k.id)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${kind === k.id ? 'bg-white text-primary shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white'}`}>{k.name}</button>)}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* preview */}
        <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <div className="card keep-light overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <span className="text-[13px] font-semibold text-ink">Live preview</span>
              <input value={text} onChange={(e) => setSample({ ...sample, [kind]: e.target.value })} className="w-56 rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-primary" />
            </div>
            <div className="grid sm:grid-cols-2">
              <div className="flex min-h-[150px] flex-col items-center justify-center gap-3 bg-white p-6 text-center">
                <Sample kind={kind} cfg={c} text={text} />
                <div className="text-lg font-extrabold text-ink">Section heading</div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Light section</span>
              </div>
              <div className="on-dark flex min-h-[150px] flex-col items-center justify-center gap-3 bg-night p-6 text-center">
                <Sample kind={kind} cfg={c} text={text} dark />
                <div className="text-lg font-extrabold text-white">Section heading</div>
                <span className="text-[10px] uppercase tracking-wider text-white/40">Dark section</span>
              </div>
              <div className="flex min-h-[110px] flex-col items-center justify-center gap-3 bg-primary-soft p-6">
                <Sample kind={kind} cfg={c} text={text} />
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Soft section</span>
              </div>
              <div className="on-dark flex min-h-[110px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary to-primary-dark p-6">
                <Sample kind={kind} cfg={c} text={text} dark />
                <span className="text-[10px] uppercase tracking-wider text-white/50">Brand section</span>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="mb-3 text-[13px] font-semibold text-ink">Presets <span className="font-normal text-slate-400">— click to apply, then fine-tune</span></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BADGE_PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => { setCfg((x) => ({ ...x, [kind]: { ...p[kind] } })); setDirty(true); }}
                  className="keep-light flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-3 hover:border-primary/50 hover:shadow-sm">
                  <Sample kind={kind} cfg={p[kind]} text={kind === 'label' ? 'Label' : 'New'} />
                  <span className="text-[11px] font-medium text-slate-600">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* controls */}
        <div className="card space-y-5 p-5">
          <p className="text-xs text-slate-500">{KINDS.find((k) => k.id === kind)!.help} Any section can override these under Pages → Appearance → Badge.</p>

          <Row label="Background type">
            <div className="flex flex-wrap gap-1.5">{BADGE_TYPES.map((t) => <Chip key={t.value} on={c.type === t.value} onClick={() => set({ type: t.value })}>{t.label}</Chip>)}</div>
          </Row>
          <Row label="Background opacity" hint="0% = fully transparent, 100% = fully opaque">
            <Slider value={c.opacity} min={0} max={100} step={1} unit="%" onChange={(v) => set({ opacity: v })} auto="By type" />
          </Row>
          <Row label="Shape">
            <div className="flex flex-wrap gap-1.5">{BADGE_SHAPES.map((s) => (
              <button key={s.value} type="button" onClick={() => set({ shape: s.value })} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${c.shape === s.value ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-primary/50'}`}>
                <span className={`inline-block h-3.5 w-6 border-2 ${c.shape === s.value ? 'border-white' : 'border-slate-400'}`} style={{ borderRadius: s.r.replace(/em/g, '0px').includes('9999') ? '9999px' : s.r.replace(/([\d.]+)em/g, (_, n) => `${Number(n) * 10}px`) }} />{s.label}
              </button>
            ))}</div>
          </Row>
          <Row label="Size"><Slider value={c.size} min={60} max={180} step={5} unit="%" onChange={(v) => set({ size: v })} auto="100%" /></Row>
          <Row label="Border width"><Slider value={c.border_width} min={0} max={4} step={0.5} unit="px" onChange={(v) => set({ border_width: v })} auto="By type" /></Row>

          <Row label="Colours on light sections">
            <div className="grid gap-2 sm:grid-cols-2">
              <Color label="Main colour" value={c.color} onChange={(v) => set({ color: v })} placeholder="Brand primary" />
              <Color label="Background colour" value={c.bg} onChange={(v) => set({ bg: v })} placeholder="Same as main" />
              <Color label="Text colour" value={c.text} onChange={(v) => set({ text: v })} placeholder="Automatic" />
              <Color label="Border colour" value={c.border} onChange={(v) => set({ border: v })} placeholder="Same as main" />
            </div>
          </Row>
          <Row label="Colours on dark sections">
            <div className="grid gap-2 sm:grid-cols-2">
              <Color label="Main colour" value={c.dark_color} onChange={(v) => set({ dark_color: v })} placeholder="White" />
              <Color label="Background colour" value={c.dark_bg} onChange={(v) => set({ dark_bg: v })} placeholder="Same as main" />
              <Color label="Text colour" value={c.dark_text} onChange={(v) => set({ dark_text: v })} placeholder="Automatic" />
            </div>
            <Slider value={c.dark_opacity} min={0} max={100} step={1} unit="%" onChange={(v) => set({ dark_opacity: v })} auto="Same" />
            <p className="text-[11px] text-slate-400">Slider: background opacity on dark sections.</p>
          </Row>

          <Row label="Text">
            <div className="flex flex-wrap items-center gap-3">
              <Toggle checked={c.uppercase === true || c.uppercase === 'true'} onChange={(v) => set({ uppercase: v })} label="UPPERCASE" />
              <div className="flex flex-wrap gap-1.5">{WEIGHTS.map((w) => <Chip key={w.v} on={String(c.weight) === w.v} onClick={() => set({ weight: w.v })}>{w.l}</Chip>)}</div>
            </div>
          </Row>
          <Row label="Letter spacing"><Slider value={c.tracking} min={-2} max={30} step={1} unit="" onChange={(v) => set({ tracking: v })} auto="Auto" /></Row>
          <Row label="Shadow">
            <div className="flex flex-wrap gap-1.5">{BADGE_SHADOWS.map((s) => <Chip key={s.value} on={c.shadow === s.value} onClick={() => set({ shadow: s.value })}>{s.label}</Chip>)}</div>
          </Row>
          <Row label="Dot"><Toggle checked={c.dot === true || c.dot === 'true'} onChange={(v) => set({ dot: v })} label={kind === 'hero' ? 'Show pulsing dot' : 'Show a dot before the text'} /></Row>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="button" onClick={() => { setCfg((x) => ({ ...x, [kind]: { ...BADGE_DEFAULTS[kind] } })); setDirty(true); }} className="btn-ghost !rounded-lg !px-3 !py-2 text-xs"><RotateCcw className="h-3.5 w-3.5" />Reset to Neeco default</button>
          </div>
        </div>
      </div>
    </div>
  );
}
