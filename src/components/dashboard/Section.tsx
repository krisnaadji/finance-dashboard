'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Panel } from '@/ui/Panel';
import { Key } from '@/ui/Key';
import { formatIDR } from '@/lib/utils';
import { cn } from '@/lib/cn';

/** Every dashboard section takes these; the page passes the same request state to all of them. */
export interface SectionState { loading?: boolean; error?: string; onRetry?: () => void }

type Props = SectionState & {
  id: string;
  title: ReactNode;
  action?: ReactNode;
  /** Shape-matched placeholder shown while loading. */
  skeleton: ReactNode;
  /** Called only when loaded, so it may assume data is present. */
  children: () => ReactNode;
};

// One frame for all states: the panel and heading stay put, only the body swaps (no layout shift).
export function Section({ id, title, action, loading, error, onRetry, skeleton, children }: Props) {
  const t = useTranslations('hierarchy');
  return (
    <Panel id={id} aria-labelledby={`${id}-title`} aria-busy={loading || undefined} className="min-w-0">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="min-w-0 truncate text-sm font-medium text-muted">{title}</h2>
        {action}
      </div>
      {error ? (
        <div className="flex flex-wrap items-center gap-3 py-2">
          <p className="text-sm text-accent-text">{error}</p>
          {onRetry && <Key onClick={onRetry}>{t('retry')}</Key>}
        </div>
      ) : loading ? skeleton : children()}
    </Panel>
  );
}

export function Arrow({ dir }: { dir: 'up' | 'down' }) {
  return (
    <svg data-arrow={dir} aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={dir === 'up' ? 'M8 13V3M4 7l4-4 4 4' : 'M8 3v10M4 9l4 4 4-4'} />
    </svg>
  );
}

/** Income/expense money: sign + arrow + color, never color alone. Use on --panel only (contrast). */
export function Amount({ value, kind, className }: { value: string; kind: 'income' | 'expense'; className?: string }) {
  const income = kind === 'income';
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap font-medium tabular-nums', income ? 'text-income' : 'text-expense', className)}>
      <Arrow dir={income ? 'up' : 'down'} />
      {`${income ? '+' : '−'}${formatIDR(value)}`}
    </span>
  );
}
