'use client';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/ui/Skeleton';

export type InviteState = 'loading' | 'success' | 'error' | 'failed';

const icon = { viewBox: '0 0 20 20', width: 24, height: 24, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** detail: the account name on success, the server's message on error (optional). 'failed' is a network or unexpected error. */
export function InviteStatus({ status, detail }: { status: InviteState; detail?: string }) {
  const t = useTranslations('invite');
  if (status === 'loading')
    return (
      <div role="status" className="space-y-3 py-2 text-center">
        <p className="text-sm text-muted">{t('joining')}</p>
        <Skeleton className="mx-auto h-4 w-3/4" />
        <Skeleton className="mx-auto h-4 w-1/2" />
      </div>
    );
  if (status === 'success')
    return (
      <div role="status" className="py-2 text-center">
        <svg {...icon} className="mx-auto mb-2 text-income"><path d="M4 10.5l4 4 8-9" /></svg>
        <h2 className="mb-1 text-base font-semibold">{t('joined')}</h2>
        <p className="min-w-0 break-words text-sm">{t('joinedMessage', { name: detail ?? '' })}</p>
        <p className="mt-4 text-xs text-muted">{t('redirecting')}</p>
      </div>
    );
  return (
    <div role="alert" className="py-2 text-center">
      <svg {...icon} className="mx-auto mb-2 text-expense"><path d="M5 5l10 10M15 5L5 15" /></svg>
      <h2 className="mb-1 text-base font-semibold">{t('errorTitle')}</h2>
      <p className="min-w-0 break-words text-sm text-muted">{status === 'failed' ? t('failed') : (detail ?? t('invalidLink'))}</p>
      <a href="/dashboard" className="key mt-4 inline-flex min-h-11 w-full items-center justify-center px-4 text-sm font-medium">{t('goDashboard')}</a>
    </div>
  );
}
