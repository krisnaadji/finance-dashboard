import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Chip({ tone, children, className }: { tone: 0 | 1 | 2 | 3 | 4 | 5; children: ReactNode; className?: string }) {
  return (
    <span className={cn('chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', className)}>
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full"
        style={{ background: `var(--cat-${tone + 1})` }}
      />
      {children}
    </span>
  );
}
