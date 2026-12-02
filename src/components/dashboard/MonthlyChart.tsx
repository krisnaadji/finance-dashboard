'use client';
import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/ui/Skeleton';
import { formatIDR } from '@/lib/utils';
import { compareMoney } from '@/lib/money';
import { cn } from '@/lib/cn';
import type { Summary } from '@/lib/reporting-contract';
import { Section, type SectionState } from './Section';

type Props = SectionState & { id: string; title: string; byMonth: Summary['byMonth'] | null; action?: ReactNode };

// Paired pill bars per month. Income: outlined, left. Expense: solid ink, right. Legend names both,
// so the pair never relies on color. Heights use Number() for geometry only; every shown amount is exact.
export function MonthlyChart({ id, title, byMonth, action, loading, error, onRetry }: Props) {
  const t = useTranslations('dashboard');
  const h = useTranslations('hierarchy');
  const locale = useLocale();
  return (
    <Section id={id} title={title} action={action} loading={loading || !byMonth} error={error} onRetry={onRetry} skeleton={<ChartSkeleton />}>
      {() => {
        const months = Object.entries(byMonth!).sort(([a], [b]) => a.localeCompare(b));
        const max = months.flatMap(([, v]) => [v.income, v.expense]).reduce((m, v) => (compareMoney(v, m) > 0 ? v : m), '0.00');
        if (max === '0.00') return <p className="py-8 text-sm text-muted">{t('noMonthly')}</p>;
        const multiYear = new Set(months.map(([k]) => k.slice(0, 4))).size > 1;
        const pct = (v: string) => `${(Number(v) / Number(max)) * 100}%`;
        return (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted">
              <ul className="flex gap-4">
                <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-2 rounded-full border-2 border-income" />{h('income')}</li>
                <li className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-2 rounded-full bg-key-ink" />{h('expense')}</li>
              </ul>
              <span className="tabular-nums">{t('scaleMax', { amount: formatIDR(max) })}</span>
            </div>
            <ul className="flex gap-1">
              {months.map(([key, v]) => {
                const date = new Date(key + '-01T12:00:00');
                const label = date.toLocaleDateString(locale, multiYear ? { month: 'short', year: '2-digit' } : { month: 'short' });
                const values = t('monthValues', {
                  month: date.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
                  income: formatIDR(v.income),
                  expense: formatIDR(v.expense),
                });
                return (
                  <li key={key} title={values} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span className="sr-only">{values}</span>
                    <div aria-hidden className="flex h-36 w-full items-end justify-center gap-0.5 border-b border-line-soft">
                      <span className={cn('grow-y w-1.5 rounded-t-full border-2 border-b-0 border-income sm:w-2.5', v.income === '0.00' && 'invisible')} style={{ height: pct(v.income) }} />
                      <span className={cn('grow-y w-1.5 rounded-t-full bg-key-ink sm:w-2.5', v.expense === '0.00' && 'invisible')} style={{ height: pct(v.expense) }} />
                    </div>
                    <span aria-hidden className="max-w-full truncate text-[11px] text-muted">{label}</span>
                  </li>
                );
              })}
            </ul>
          </>
        );
      }}
    </Section>
  );
}

function ChartSkeleton() {
  return (
    <>
      <Skeleton className="mb-3 h-4 w-48" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="mt-1 h-3 w-full" />
    </>
  );
}
