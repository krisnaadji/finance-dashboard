import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

// Long labels truncate inside their column instead of pushing the row wider.
export function Chip({ tone, children, className }: { tone: 0 | 1 | 2 | 3 | 4 | 5; children: ReactNode; className?: string }) {
  return (
    <span className={cn('chip inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', className)}>
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full"
        style={{ background: `var(--cat-${tone + 1})` }}
      />
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}
