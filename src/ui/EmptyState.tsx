import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/ui/Icon';
import { cn } from '@/lib/cn';

/** Designed empty state: a pressed well with a raised icon dot, a headline, one muted line and one action. */
export function EmptyState({ icon, title, hint, action, className, variant = 'empty' }: {
  icon: IconName; title: string; hint?: string; action?: ReactNode; className?: string; variant?: 'empty' | 'filtered';
}) {
  return (
    <div data-empty={variant} className={cn('inset flex flex-col items-center gap-2 px-5 py-9 text-center md:py-10', className)}>
      <span aria-hidden className="mb-1 grid size-11 place-items-center rounded-full border border-line bg-panel text-key-ink">
        <Icon name={icon} size={20} />
      </span>
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-2.5">{action}</div>}
    </div>
  );
}
