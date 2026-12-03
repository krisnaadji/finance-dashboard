import type { InputHTMLAttributes } from 'react';
import { cn, setsUtility } from '@/lib/cn';

// Dropdowns live in src/ui/Select (Base UI); the app has no native select element.
export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn('well block w-full min-w-0 box-border text-sm', !setsUtility(className, 'h') && 'h-11', !setsUtility(className, 'p[xytblrse]?') && 'px-3', className)}
      {...rest}
    />
  );
}
