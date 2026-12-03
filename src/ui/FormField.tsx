import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Visible label above a control (12–13px, semibold, muted), as in the mock forms. */
export function FormField({ label, htmlFor, className, children }: { label: string; htmlFor?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-xs font-semibold text-muted">{label}</label>
      {children}
    </div>
  );
}

/** Money input in a well with a muted "Rp" prefix; the well carries the focus ring. */
export function AmountInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className={cn('well flex h-13 items-center gap-2 rounded-well px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent', className)}>
      <span aria-hidden className="text-[0.9375rem] text-muted">Rp</span>
      <input {...rest} className="h-full min-w-0 flex-1 bg-transparent text-xl font-medium tabular-nums outline-none [appearance:textfield]" />
    </span>
  );
}
