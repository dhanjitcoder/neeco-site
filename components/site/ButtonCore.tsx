import Link from 'next/link';
import { buttonLook, ICON_SIZE } from '@/lib/button-style';

import type { ButtonData } from '@/lib/button-style';
/** Renders a designed button. Legacy {label, href} values keep the classic look via `variant`. */
export default function ButtonCore({ b, variant = 'primary', dark = false, className = '', Icon }: { b?: ButtonData | null; variant?: 'primary' | 'secondary'; dark?: boolean; className?: string; Icon: (p: { name?: string; className?: string }) => any }) {
  if (!b || (!b.label && !(b.icon && b.icon_pos === 'only'))) return null;
  const href = b.href || '#';
  const ext = /^https?:/.test(href) || b.new_tab;
  const linkProps = ext ? { target: '_blank', rel: 'noopener' } : {};
  const designed = !!(b.style || b.shape || b.size || b.icon || b.bg || b.color || b.border);

  if (!designed) {
    const cls = variant === 'primary' ? (dark ? 'btn-light' : 'btn-primary') : dark ? 'btn-outline-light' : 'btn-ghost';
    return (
      <Link href={href} className={`${cls} ${className}`} {...linkProps}>
        {b.label}{variant === 'primary' ? <Icon name="ArrowRight" className="h-4 w-4" /> : null}
      </Link>
    );
  }

  const { cls, inline, only, size } = buttonLook(b, variant, dark, className);
  const ic = b.icon ? <Icon name={b.icon} className={`${ICON_SIZE[size]} shrink-0`} /> : null;
  return (
    <Link href={href} className={cls} style={inline} aria-label={only ? b.label || 'Button' : undefined} {...linkProps}>
      {only ? ic : (
        <>
          {b.icon_pos !== 'right' && ic && b.icon_pos === 'left' ? ic : null}
          <span>{b.label}</span>
          {ic && (b.icon_pos === 'right' || !b.icon_pos) ? ic : null}
        </>
      )}
    </Link>
  );
}
