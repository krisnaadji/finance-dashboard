import type { ReactNode } from 'react';

export function Chip({ tone, children }: { tone: 0 | 1 | 2 | 3 | 4 | 5; children: ReactNode }) {
  return (
    <span className="chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium">
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={{ background: `var(--cat-${tone + 1})` }}
      />
      {children}
    </span>
  );
}
