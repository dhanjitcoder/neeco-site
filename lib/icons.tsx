/* eslint-disable @next/next/no-img-element */
import * as Lucide from 'lucide-react';
import { icons, Sparkles, type LucideIcon } from 'lucide-react';

// Every Lucide icon (~1,900) is available by its PascalCase name, e.g. "GraduationCap".
// A value that looks like a URL or path (/media/x.svg, https://…) is rendered as a custom icon image.
export const ICONS: Record<string, LucideIcon> = icons as unknown as Record<string, LucideIcon>;
export const ICON_NAMES = Object.keys(ICONS);
import { isCustomIcon } from './icon-meta';
export { POPULAR_ICONS, isCustomIcon } from './icon-meta';

export function Icon({ name, className, style }: { name?: string; className?: string; style?: React.CSSProperties }) {
  if (isCustomIcon(name)) return <img src={name} alt="" className={`${className || ''} object-contain`} style={style} />;
  const C = (name && (ICONS[name] || ((Lucide as any)[name] as LucideIcon))) || Sparkles;
  return <C className={className} style={style} />;
}
