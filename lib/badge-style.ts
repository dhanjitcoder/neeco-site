// Badge styling (section labels "eyebrow" + hero badge). Pure functions, safe on server and client.
// Every option maps to its own CSS variable, so a section can override any single option.

export type BadgeCfg = {
  type?: string; shape?: string; size?: number | string; opacity?: number | string; border_width?: number | string;
  color?: string; bg?: string; text?: string; border?: string;
  dark_color?: string; dark_bg?: string; dark_text?: string; dark_opacity?: number | string;
  uppercase?: boolean | string; weight?: string; tracking?: number | string; shadow?: string; dot?: boolean | string;
};

export const BADGE_TYPES = [
  { value: 'soft', label: 'Soft tint' },
  { value: 'opaque', label: 'Solid (opaque)' },
  { value: 'transparent', label: 'Transparent (text only)' },
  { value: 'outline', label: 'Outline' },
  { value: 'soft-outline', label: 'Tint + outline' },
  { value: 'glass', label: 'Glass (frosted)' },
  { value: 'gradient', label: 'Gradient' },
];
export const BADGE_SHAPES = [
  { value: 'pill', label: 'Pill', r: '9999px' },
  { value: 'rounded', label: 'Rounded', r: '.6em' },
  { value: 'soft', label: 'Slightly rounded', r: '.3em' },
  { value: 'square', label: 'Square', r: '0px' },
  { value: 'leaf', label: 'Leaf', r: '1em .2em' },
  { value: 'tag', label: 'Tag', r: '.25em 1em 1em .25em' },
];
export const BADGE_SHADOWS = [
  { value: 'none', label: 'None', v: 'none' },
  { value: 'sm', label: 'Subtle', v: '0 1px 2px rgb(0 0 0 / .08)' },
  { value: 'md', label: 'Medium', v: '0 6px 18px -6px rgb(0 0 0 / .25)' },
  { value: 'glow', label: 'Glow', v: '0 0 0 4px color-mix(in srgb, currentColor 12%, transparent), 0 8px 24px -8px currentColor' },
];

const TYPE_VARS: Record<string, Record<string, string>> = {
  soft: { a: '12%', tw: '0%', bw: '0px', ba: '100%', blur: '0px', gr: '0%', px: '1em' },
  opaque: { a: '100%', tw: '100%', bw: '0px', ba: '100%', blur: '0px', gr: '0%', px: '1em' },
  transparent: { a: '0%', tw: '0%', bw: '0px', ba: '100%', blur: '0px', gr: '0%', px: '0em' },
  outline: { a: '0%', tw: '0%', bw: '1.5px', ba: '100%', blur: '0px', gr: '0%', px: '1em' },
  'soft-outline': { a: '8%', tw: '0%', bw: '1px', ba: '35%', blur: '0px', gr: '0%', px: '1em' },
  glass: { a: '14%', tw: '0%', bw: '1px', ba: '30%', blur: '10px', gr: '0%', px: '1em' },
  gradient: { a: '100%', tw: '100%', bw: '0px', ba: '100%', blur: '0px', gr: '100%', px: '1em' },
};

const has = (v: any) => v !== undefined && v !== null && v !== '';
const n = (v: any) => (has(v) && !Number.isNaN(Number(v)) ? Number(v) : null);
const bool = (v: any) => v === true || v === 'true' || v === 'yes';
const okColor = (c?: string) => !!c && /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|[a-z]+$)/i.test(c.trim()) && !/[;{}]/.test(c);

/** CSS variables for a badge config. `p` is the prefix: 'bdg' = section labels, 'bdh' = hero badge. */
export function badgeVars(cfg: BadgeCfg | undefined, p: 'bdg' | 'bdh' = 'bdg'): Record<string, string> {
  const c = cfg || {}; const o: Record<string, string> = {};
  const set = (k: string, v: string) => { o[`--${p}-${k}`] = v; };
  if (c.type && TYPE_VARS[c.type]) Object.entries(TYPE_VARS[c.type]).forEach(([k, v]) => set(k, v));
  const op = n(c.opacity); if (op !== null) set('a', Math.max(0, Math.min(100, op)) + '%');
  const dop = n(c.dark_opacity); if (dop !== null) set('da', Math.max(0, Math.min(100, dop)) + '%');
  const bw = n(c.border_width); if (bw !== null) set('bw', bw + 'px');
  const sh = BADGE_SHAPES.find((s) => s.value === c.shape); if (sh) set('r', sh.r);
  const sz = n(c.size); if (sz) set('s', String(sz / 100));
  if (okColor(c.color)) set('color', c.color!);
  if (okColor(c.bg)) set('bg', c.bg!);
  if (okColor(c.text)) set('text', c.text!);
  if (okColor(c.border)) set('border', c.border!);
  if (okColor(c.dark_color)) set('dcolor', c.dark_color!);
  if (okColor(c.dark_bg)) set('dbg', c.dark_bg!);
  if (okColor(c.dark_text)) set('dtext', c.dark_text!);
  if (has(c.uppercase)) set('tt', bool(c.uppercase) ? 'uppercase' : 'none');
  if (has(c.weight)) set('fw', String(c.weight));
  const tr = n(c.tracking); if (tr !== null) set('ls', tr / 100 + 'em');
  const shadow = BADGE_SHADOWS.find((s) => s.value === c.shadow); if (shadow) set('sh', shadow.v);
  if (has(c.dot)) set('dot', bool(c.dot) ? 'inline-block' : 'none');
  return o;
}

export const cssVarsString = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');

/** Per-section overrides from section data (Appearance → Badge). */
export function sectionBadgeVars(d: any): Record<string, string> {
  if (!d) return {};
  const cfg: BadgeCfg = { type: d.badge_type, shape: d.badge_shape, size: d.badge_size, color: d.badge_color, dark_color: d.badge_color, bg: d.badge_bg, dark_bg: d.badge_bg, text: d.badge_text, dark_text: d.badge_text };
  return { ...badgeVars(cfg, 'bdg'), ...badgeVars(cfg, 'bdh') };
}

export type BadgePreset = { id: string; name: string; label: BadgeCfg; hero: BadgeCfg };
export const BADGE_DEFAULTS: { label: BadgeCfg; hero: BadgeCfg } = {
  label: { type: 'soft', shape: 'pill', size: 100, uppercase: true, weight: '600', tracking: 5, shadow: 'none', dot: false },
  hero: { type: 'soft-outline', shape: 'pill', size: 100, bg: '#ffffff', opacity: 100, border_width: 1, uppercase: false, weight: '600', tracking: 0, shadow: 'sm', dot: true, dark_opacity: 10 },
};
export const BADGE_PRESETS: BadgePreset[] = [
  { id: 'classic', name: 'Neeco classic', label: BADGE_DEFAULTS.label, hero: BADGE_DEFAULTS.hero },
  { id: 'solid', name: 'Solid pill', label: { type: 'opaque', shape: 'pill', uppercase: true, weight: '700', tracking: 6, shadow: 'md' }, hero: { type: 'opaque', shape: 'pill', uppercase: false, weight: '600', shadow: 'md', dot: true } },
  { id: 'outline', name: 'Clean outline', label: { type: 'outline', shape: 'pill', uppercase: true, weight: '600', tracking: 8, shadow: 'none' }, hero: { type: 'outline', shape: 'pill', uppercase: false, weight: '600', shadow: 'none', dot: true } },
  { id: 'glass', name: 'Frosted glass', label: { type: 'glass', shape: 'pill', uppercase: false, weight: '600', tracking: 1, shadow: 'sm' }, hero: { type: 'glass', shape: 'pill', uppercase: false, weight: '600', shadow: 'md', dot: true } },
  { id: 'gradient', name: 'Gradient pop', label: { type: 'gradient', shape: 'pill', uppercase: true, weight: '700', tracking: 6, shadow: 'glow' }, hero: { type: 'gradient', shape: 'pill', uppercase: false, weight: '700', shadow: 'glow', dot: true } },
  { id: 'minimal', name: 'Minimal text', label: { type: 'transparent', shape: 'square', uppercase: true, weight: '700', tracking: 14, shadow: 'none', dot: true }, hero: { type: 'transparent', shape: 'square', uppercase: true, weight: '700', tracking: 10, shadow: 'none', dot: true } },
  { id: 'tag', name: 'Tech tag', label: { type: 'soft-outline', shape: 'soft', uppercase: true, weight: '600', tracking: 10, shadow: 'none' }, hero: { type: 'soft-outline', shape: 'soft', uppercase: true, weight: '600', tracking: 8, shadow: 'none', dot: true } },
  { id: 'leaf', name: 'Leaf', label: { type: 'soft', shape: 'leaf', uppercase: false, weight: '700', tracking: 0, shadow: 'none' }, hero: { type: 'opaque', shape: 'leaf', uppercase: false, weight: '600', shadow: 'md', dot: false } },
];
