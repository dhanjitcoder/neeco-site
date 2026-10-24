export function hexToRgb(hex: string, fallback = '0 64 255') {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return fallback;
  let h = m[1]; if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
export function mix(rgb: string, target: [number, number, number], amt: number) {
  const p = rgb.split(' ').map(Number);
  return p.map((v, i) => Math.round(v + (target[i] - v) * amt)).join(' ');
}
