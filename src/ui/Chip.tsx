import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Read-only stat pill: coloured icon + muted label + value. Only the icon carries the tone colour
 * (income/expense do not reach 4.5:1 on the chip face), text stays --text/--text-muted. The sign lives in `children`.
 */
export function StatChip({ tone = 'neutral', icon, label, children, className }: { tone?: 'income' | 'expense' | 'neutral'; icon: ReactNode; label?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span data-stat-tone={tone} className={cn('chip inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs whitespace-nowrap md:px-3 md:text-[0.8125rem]', className)}>
      <span className={cn('inline-flex shrink-0', tone === 'income' && 'text-income', tone === 'expense' && 'text-expense', tone === 'neutral' && 'text-key-ink')}>{icon}</span>
      {label && <span className="text-muted">{label}</span>}
      <span className="min-w-0 truncate font-semibold tabular-nums">{children}</span>
    </span>
  );
}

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
