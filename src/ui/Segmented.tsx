'use client';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Props<T extends string> = {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  ariaLabel: string;
  fill?: boolean;
  /** ink: the chosen option is a dark key (sheet type switch). */
  tone?: 'plain' | 'ink';
  /** Item height classes; default 44px (36px in desktop filter rows). */
  itemClassName?: string;
  className?: string;
};

export function Segmented<T extends string>({ value, onChange, options, ariaLabel, fill, tone = 'plain', itemClassName = 'min-h-11 md:min-h-9', className }: Props<T>) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn('seg gap-1 p-1', fill ? 'seg-fill' : 'inline-flex', tone === 'ink' && 'seg-ink', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn('seg-item text-sm font-medium', fill ? 'px-2 md:px-4 md:whitespace-nowrap' : 'px-3.5', itemClassName)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
