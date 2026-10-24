'use client';
import { LazyIcon } from '@/lib/icons-lazy';
import ButtonCore from '@/components/site/ButtonCore';
import type { ButtonData } from '@/lib/button-style';
export default function AdminButton(props: { b?: ButtonData | null; variant?: 'primary' | 'secondary'; dark?: boolean; className?: string }) {
  return <ButtonCore {...props} Icon={LazyIcon} />;
}
