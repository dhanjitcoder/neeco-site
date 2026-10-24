// Colour palettes for page sections. Applying one sets background, heading colour and accent (buttons, icons, links).
export type Palette = { id: string; name: string; group: 'Light' | 'Soft gradients' | 'Dark' | 'Bold gradients'; dark: boolean; bg: string; alt: string; heading: string; accent: string };

const g = (a: string, b: string, c?: string, deg = 135) => `linear-gradient(${deg}deg, ${a} 0%, ${c ? `${b} 55%, ${c} 100%` : `${b} 100%`})`;

export const PALETTES: Palette[] = [
  // Light
  { id: 'neeco', name: 'Neeco classic', group: 'Light', dark: false, bg: '#ffffff', alt: '#f5f8ff', heading: '#0b1220', accent: '#0060f8' },
  { id: 'ice', name: 'Ice blue', group: 'Light', dark: false, bg: '#f4f8ff', alt: '#e8f0ff', heading: '#0b1f4d', accent: '#2563eb' },
  { id: 'sky', name: 'Sky', group: 'Light', dark: false, bg: '#f0f9ff', alt: '#e0f2fe', heading: '#0c4a6e', accent: '#0284c7' },
  { id: 'mint', name: 'Mint', group: 'Light', dark: false, bg: '#f2fbf7', alt: '#e3f6ec', heading: '#064e3b', accent: '#059669' },
  { id: 'teal', name: 'Teal', group: 'Light', dark: false, bg: '#f0fdfa', alt: '#d9f7f0', heading: '#134e4a', accent: '#0d9488' },
  { id: 'lavender', name: 'Lavender', group: 'Light', dark: false, bg: '#f8f5ff', alt: '#efe8ff', heading: '#2e1065', accent: '#7c3aed' },
  { id: 'rose', name: 'Rose', group: 'Light', dark: false, bg: '#fff5f7', alt: '#ffe8ee', heading: '#881337', accent: '#e11d48' },
  { id: 'peach', name: 'Peach', group: 'Light', dark: false, bg: '#fff7f2', alt: '#ffede2', heading: '#7c2d12', accent: '#ea580c' },
  { id: 'sunshine', name: 'Sunshine', group: 'Light', dark: false, bg: '#fffbeb', alt: '#fef3c7', heading: '#713f12', accent: '#d97706' },
  { id: 'sand', name: 'Sand', group: 'Light', dark: false, bg: '#faf8f3', alt: '#f2ede2', heading: '#3f3a2e', accent: '#b45309' },
  { id: 'slate', name: 'Slate', group: 'Light', dark: false, bg: '#f8fafc', alt: '#eef2f7', heading: '#0f172a', accent: '#475569' },
  { id: 'paper', name: 'Paper mono', group: 'Light', dark: false, bg: '#ffffff', alt: '#f6f6f6', heading: '#111111', accent: '#111111' },
  // Soft gradients
  { id: 'aurora-light', name: 'Aurora', group: 'Soft gradients', dark: false, bg: g('#eef4ff', '#f5edff', '#e9fbff'), alt: g('#e9fbff', '#f5edff', '#eef4ff'), heading: '#1e1b4b', accent: '#4f46e5' },
  { id: 'sunrise', name: 'Sunrise', group: 'Soft gradients', dark: false, bg: g('#fff7ed', '#fdf2f8'), alt: g('#fdf2f8', '#fff7ed'), heading: '#7c2d12', accent: '#f97316' },
  { id: 'spring', name: 'Spring', group: 'Soft gradients', dark: false, bg: g('#ecfdf5', '#eff6ff'), alt: g('#eff6ff', '#ecfdf5'), heading: '#064e3b', accent: '#10b981' },
  { id: 'cotton', name: 'Cotton candy', group: 'Soft gradients', dark: false, bg: g('#fdf2f8', '#eef2ff'), alt: g('#eef2ff', '#fdf2f8'), heading: '#581c87', accent: '#db2777' },
  { id: 'brand-soft', name: 'Neeco soft', group: 'Soft gradients', dark: false, bg: g('#f5f9ff', '#e6efff'), alt: g('#e6efff', '#f5f9ff'), heading: '#0b1220', accent: '#0060f8' },
  // Dark
  { id: 'midnight', name: 'Midnight', group: 'Dark', dark: true, bg: '#060b1f', alt: '#0b1430', heading: '#ffffff', accent: '#00c2ff' },
  { id: 'navy', name: 'Navy', group: 'Dark', dark: true, bg: '#0b1a3d', alt: '#10234f', heading: '#ffffff', accent: '#60a5fa' },
  { id: 'charcoal', name: 'Charcoal', group: 'Dark', dark: true, bg: '#111827', alt: '#1a2332', heading: '#f9fafb', accent: '#38bdf8' },
  { id: 'black', name: 'Pure black', group: 'Dark', dark: true, bg: '#000000', alt: '#0b0b0b', heading: '#ffffff', accent: '#a3e635' },
  { id: 'forest', name: 'Forest night', group: 'Dark', dark: true, bg: '#052e2b', alt: '#073b36', heading: '#ecfdf5', accent: '#34d399' },
  { id: 'plum', name: 'Plum', group: 'Dark', dark: true, bg: '#1e0b33', alt: '#28103f', heading: '#faf5ff', accent: '#c084fc' },
  { id: 'wine', name: 'Wine', group: 'Dark', dark: true, bg: '#2a0a14', alt: '#370e1b', heading: '#fff1f2', accent: '#fb7185' },
  { id: 'espresso', name: 'Espresso', group: 'Dark', dark: true, bg: '#1c1410', alt: '#261c16', heading: '#fdf6ee', accent: '#f59e0b' },
  // Bold gradients
  { id: 'brand', name: 'Neeco blue', group: 'Bold gradients', dark: true, bg: g('#0060f8', '#003fae'), alt: g('#003fae', '#0060f8'), heading: '#ffffff', accent: '#00c2ff' },
  { id: 'ocean', name: 'Ocean', group: 'Bold gradients', dark: true, bg: g('#0f172a', '#1e3a8a', '#0ea5e9'), alt: g('#0ea5e9', '#1e3a8a', '#0f172a'), heading: '#ffffff', accent: '#38bdf8' },
  { id: 'cosmic', name: 'Cosmic', group: 'Bold gradients', dark: true, bg: g('#0d0221', '#3b0764', '#7c3aed'), alt: g('#7c3aed', '#3b0764', '#0d0221'), heading: '#ffffff', accent: '#e879f9' },
  { id: 'electric', name: 'Electric', group: 'Bold gradients', dark: true, bg: g('#1e1b4b', '#4338ca', '#06b6d4'), alt: g('#06b6d4', '#4338ca', '#1e1b4b'), heading: '#ffffff', accent: '#22d3ee' },
  { id: 'sunset', name: 'Sunset', group: 'Bold gradients', dark: true, bg: g('#7c2d12', '#be123c', '#7e22ce'), alt: g('#7e22ce', '#be123c', '#7c2d12'), heading: '#ffffff', accent: '#fbbf24' },
  { id: 'emerald', name: 'Emerald', group: 'Bold gradients', dark: true, bg: g('#022c22', '#065f46', '#0d9488'), alt: g('#0d9488', '#065f46', '#022c22'), heading: '#ffffff', accent: '#6ee7b7' },
  { id: 'graphite', name: 'Graphite', group: 'Bold gradients', dark: true, bg: g('#18181b', '#27272a', undefined, 160), alt: g('#27272a', '#18181b', undefined, 160), heading: '#fafafa', accent: '#f97316' },
];

export const PALETTE_GROUPS = ['Light', 'Soft gradients', 'Dark', 'Bold gradients'] as const;
export const PALETTE_MAP: Record<string, Palette> = Object.fromEntries(PALETTES.map((p) => [p.id, p]));

/** Data patch for a section. `alt` uses the palette's second shade (for alternating sections). */
export function palettePatch(p: Palette, alt = false) {
  return { palette: p.id, background: p.dark ? 'dark' : 'white', bg_color: alt ? p.alt : p.bg, text_color: p.heading, accent_color: p.accent };
}
export const PALETTE_RESET = { palette: '', bg_color: '', text_color: '', accent_color: '' };
