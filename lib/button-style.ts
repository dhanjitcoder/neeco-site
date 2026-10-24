export type ButtonData = {
  label?: string; href?: string; new_tab?: boolean;
  style?: '' | 'solid' | 'outline' | 'soft' | 'gradient' | 'ghost' | 'white' | 'link' | 'glass';
  shape?: '' | 'pill' | 'rounded' | 'soft' | 'square' | 'theme';
  size?: '' | 'sm' | 'md' | 'lg' | 'xl';
  icon?: string; icon_pos?: '' | 'left' | 'right' | 'only';
  bg?: string; color?: string; border?: string; shadow?: boolean; full?: boolean;
};

const SIZE: Record<string, string> = {
  sm: 'px-4 py-2 text-xs gap-1.5', md: 'px-6 py-3 text-sm gap-2', lg: 'px-7 py-3.5 text-base gap-2.5', xl: 'px-9 py-4 text-lg gap-3',
};
const ONLY: Record<string, string> = { sm: 'h-9 w-9', md: 'h-11 w-11', lg: 'h-13 w-13 h-[3.25rem] w-[3.25rem]', xl: 'h-16 w-16' };
export const ICON_SIZE: Record<string, string> = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-5 w-5', xl: 'h-6 w-6' };
const SHAPE: Record<string, string> = { pill: 'rounded-full', rounded: 'rounded-xl', soft: 'rounded-md', square: 'rounded-none', theme: 'rounded-theme' };

function styleCls(style: string, dark: boolean) {
  switch (style) {
    case 'outline': return dark ? 'border-2 border-white/40 text-white hover:bg-white/10' : 'border-2 border-primary text-primary hover:bg-primary hover:text-white';
    case 'soft': return dark ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-primary/10 text-primary hover:bg-primary/15';
    case 'gradient': return 'bg-gradient-to-r from-primary to-accent text-white hover:brightness-110';
    case 'ghost': return dark ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-slate-100';
    case 'white': return 'bg-white text-primary hover:shadow-xl';
    case 'glass': return 'border border-white/30 bg-white/15 text-white backdrop-blur hover:bg-white/25';
    case 'link': return `!px-0 !py-0 underline-offset-4 hover:underline ${dark ? 'text-white' : 'text-primary'}`;
    default: return dark ? 'bg-white text-primary hover:brightness-95' : 'bg-primary text-white hover:bg-primary-dark';
  }
}


export function buttonLook(b: ButtonData, variant: 'primary' | 'secondary' = 'primary', dark = false, className = '') {
  const size = b.size || 'md';
  const style = b.style || (variant === 'primary' ? 'solid' : 'outline');
  const only = !!(b.icon_pos === 'only' && b.icon);
  const inline: Record<string, any> = {};
  if (b.bg) inline.background = b.bg;
  if (b.color) inline.color = b.color;
  if (b.border) { inline.borderColor = b.border; if (!['outline', 'glass'].includes(style)) { inline.borderWidth = 2; inline.borderStyle = 'solid'; } }
  const cls = [
    'sbtn inline-flex items-center justify-center font-semibold transition duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-60',
    only ? `${ONLY[size]} p-0` : SIZE[size],
    b.shape ? SHAPE[b.shape] : 'rounded-[var(--btn-radius,9999px)]',
    styleCls(style, dark),
    b.shadow ? 'shadow-lg shadow-primary/25 hover:shadow-xl' : '',
    b.full ? 'w-full' : '',
    className,
  ].join(' ');
  return { cls, inline, only, size };
}
