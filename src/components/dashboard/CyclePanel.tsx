'use client';
import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/ui/Skeleton';
import { formatDate, formatIDR } from '@/lib/utils';
import { isBusinessDate } from '@/lib/financial-validation';
import type { Summary } from '@/lib/reporting-contract';
import { Amount, Section, type SectionState } from './Section';

const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000;

/** Day position of `today` in from..to (inclusive, YYYY-MM-DD), or null when today is outside or a date is invalid. */
export function cycleDay(from: string, to: string, today: string): { day: number; total: number } | null {
  if (![from, to, today].every(isBusinessDate) || today < from || today > to) return null;
  return { day: dayNumber(today) - dayNumber(from) + 1, total: dayNumber(to) - dayNumber(from) + 1 };
}

type Props = SectionState & {
  summary: Pick<Summary, 'income' | 'expense' | 'net'> | null;
  /** Reporting range shown as text. */
  from: string;
  to: string;
  /** Timeline end; defaults to `to` (the page passes the calendar month end for "this month"). */
  end?: string;
  today: string;
};

export function CyclePanel({ summary, from, to, end = to, today, loading, error, onRetry }: Props) {
  const t = useTranslations('dashboard');
  const p = useTranslations('period');
  const locale = useLocale();
  const pos = cycleDay(from, end, today);
  // An end of today means the period is open-ended (ongoing salary cycle, range ending today):
  // its length is unknown, so no track; a full bar would claim the period is complete.
  const knownEnd = pos !== null && pos.day < pos.total;
  return (
    <Section id="dash-cycle" title={t('left')} loading={loading || !summary} error={error} onRetry={onRetry} skeleton={<CycleSkeleton />}>
      {() => {
        const { net, income, expense } = summary!;
        return (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-end">
            <div className="min-w-0">
              <p className="text-4xl leading-tight font-light tracking-tight tabular-nums [overflow-wrap:anywhere] md:text-5xl">
                {net.startsWith('-') ? `−${formatIDR(net.slice(1))}` : formatIDR(net)}
              </p>
              <p className="mt-1 text-sm text-muted">{p('range', { from: formatDate(from, locale), to: formatDate(to, locale) })}</p>
              {pos && (
                <div className="mt-4 min-h-8">
                  {knownEnd && (
                    <div data-track aria-hidden className="relative mb-2">
                      <div className="track h-2">
                        <div className="grow-x h-full rounded-full bg-key-ink" style={{ width: `${(pos.day / pos.total) * 100}%` }} />
                      </div>
                      <span
                        className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-panel"
                        style={{ left: `${(pos.day / pos.total) * 100}%` }}
                      />
                    </div>
                  )}
                  <p className="text-xs text-muted tabular-nums">
                    {knownEnd ? t('dayOf', pos) : t('dayOnly', { day: pos.day })}
                  </p>
                </div>
              )}
            </div>
            <dl className="divide-y divide-line-soft">
              <Row label={t('earned')}><Amount value={income} kind="income" /></Row>
              <Row label={t('spent')}><Amount value={expense} kind="expense" /></Row>
            </dl>
          </div>
        );
      }}
    </Section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function CycleSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-end">
      <div>
        <Skeleton className="h-12 w-56 max-w-full md:h-14" />
        <Skeleton className="mt-2 h-4 w-44" />
        <div className="mt-4 min-h-8">
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="mt-2 h-3 w-24" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}
