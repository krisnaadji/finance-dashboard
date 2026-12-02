import type { ButtonHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/cn';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'ink' | 'plain' | 'danger'; ref?: Ref<HTMLButtonElement> };

export function Key({ variant = 'plain', type = 'button', className, ...rest }: Props) {
  return (
    <button
      type={type}
      className={cn(
        'key inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-4 text-sm font-medium',
        variant === 'ink' && 'key-ink',
        variant === 'danger' && 'key-danger',
        className,
      )}
      {...rest}
    />
  );
}
