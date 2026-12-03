import type { ButtonHTMLAttributes, Ref } from 'react';
import { cn, setsPadding } from '@/lib/cn';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'ink' | 'plain' | 'danger' | 'ghost'; ref?: Ref<HTMLButtonElement> };

export function Key({ variant = 'plain', type = 'button', className, ...rest }: Props) {
  return (
    <button
      type={type}
      className={cn(
        'key inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm font-medium',
        !setsPadding(className) && 'px-4',
        variant === 'ink' && 'key-ink font-semibold',
        variant === 'danger' && 'key-danger',
        variant === 'ghost' && 'key-ghost',
        className,
      )}
      {...rest}
    />
  );
}
