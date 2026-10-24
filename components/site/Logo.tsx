/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
export function Mark({ className = 'h-9 w-9' }: { className?: string }) {
  return <img src="/neeco-mark.png" alt="" className={`${className} object-contain`} />;
}
export function Wordmark({ light = false, className = 'h-8' }: { name?: string; light?: boolean; className?: string }) {
  return <img src={light ? '/neeco-logo-light.png' : '/neeco-logo.png'} alt="Neeco" className={`${className} w-auto`} />;
}
export default function Logo({ settings, light = false, href = '/' }: { settings: any; light?: boolean; href?: string }) {
  const b = settings.brand || {};
  const src = (light ? b.logo_light || b.logo : b.logo) || (light ? '/neeco-logo-light.png' : '/neeco-logo.png');
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label={b.name}>
      <img src={src} alt={b.name || 'Neeco'} className="h-8 w-auto max-w-[200px] object-contain sm:h-9" />
      {b.show_name && b.logo ? <span className={`font-display text-xl font-extrabold ${light ? 'text-white' : 'text-ink'}`}>{b.name}</span> : null}
    </Link>
  );
}
