import { Icon } from '@/lib/icons';
import ButtonCore from './ButtonCore';
import type { ButtonData } from '@/lib/button-style';
export type { ButtonData };
/** Renders a designed button. Legacy {label, href} values keep the classic look via `variant`. */
export default function SiteButton(props: { b?: ButtonData | null; variant?: 'primary' | 'secondary'; dark?: boolean; className?: string }) {
  return <ButtonCore {...props} Icon={Icon} />;
}
