'use client';

import { cn } from '@/lib/cn';

type Props<T extends string> = {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
};

export function Segmented<T extends string>({ value, onChange, options, ariaLabel }: Props<T>) {
  return (
    <div role="group" aria-label={ariaLabel} className="seg inline-flex gap-1 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn('seg-item min-h-9 px-3 text-sm font-medium')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
