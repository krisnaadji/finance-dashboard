'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Key } from '@/ui/Key';

/** Load failure: the message and a way out. Same look as the dashboard sections' error state. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTranslations('hierarchy');
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 py-2">
      <p className="min-w-0 text-sm text-accent-text">{message}</p>
      {onRetry && <Key onClick={onRetry}>{t('retry')}</Key>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-6 text-sm text-muted">{children}</p>;
}
