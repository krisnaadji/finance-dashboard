import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Same page container on every screen (dashboard, transactions, accounts, categories): centred, 72rem max. */
export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div data-page-shell className={cn('mx-auto w-full max-w-6xl min-w-0', className)}>{children}</div>;
}

/** The grid the pages use between sections: same gaps as the dashboard (16px phone, 20px desktop). */
export function PageGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div data-page-grid className={cn('grid gap-4 md:gap-5', className)}>{children}</div>;
}
