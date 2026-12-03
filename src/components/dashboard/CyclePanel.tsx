'use client';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/ui/Skeleton';
import { formatDate, formatIDR } from '@/lib/utils';
import { isBusinessDate } from '@/lib/financial-validation';
import { cn } from '@/lib/cn';
import type { Summary } from '@/lib/reporting-contract';
import { Arrow, Section, type SectionState } from './Section';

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
    <Section id="dash-cycle" eyebrow title={t('left')} loading={loading || !summary} error={error} onRetry={onRetry} skeleton={<CycleSkeleton />} className="md:px-7.5 md:py-7">
      {() => {
        const { net, income, expense } = summary!;
        const money = formatIDR(net.startsWith('-') ? net.slice(1) : net);
        const digits = money.search(/\d/);
        return (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center lg:gap-8.5">
            <div className="min-w-0">
              <p className="-mt-2 mb-4 text-[2.625rem] leading-[1.05] font-light tracking-[-0.04em] tabular-nums [overflow-wrap:anywhere] md:mb-4.5 md:text-[3.625rem]">
                <span className="mr-1.5 text-xl font-normal tracking-normal text-muted md:text-[1.625rem]">{net.startsWith('-') ? '−' : ''}{money.slice(0, digits).trim()}</span>
                {money.slice(digits)}
              </p>
              {pos && knownEnd ? (
                <>
                  <div data-track aria-hidden className="relative">
                    <div className="track h-2.5">
                      <div className="grow-x h-full rounded-full bg-key-ink" style={{ width: `${(pos.day / pos.total) * 100}%` }} />
                    </div>
                    <span
                      className="absolute top-1/2 size-4.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-ground bg-accent"
                      style={{ left: `${(pos.day / pos.total) * 100}%` }}
                    />
                  </div>
                  <p className="mt-2.5 flex justify-between gap-3 text-xs text-muted tabular-nums">
                    <span>{formatDate(from, locale)}</span>
                    <span>{t('dayOf', pos)}</span>
                    <span>{formatDate(to, locale)}</span>
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">
                  {p('range', { from: formatDate(from, locale), to: formatDate(to, locale) })}
                  {pos && <span className="tabular-nums"> · {t('dayOnly', { day: pos.day })}</span>}
                </p>
              )}
            </div>
            <dl className="grid gap-3 sm:max-lg:grid-cols-2">
              <Tile label={t('earned')} kind="income" value={income} />
              <Tile label={t('spent')} kind="expense" value={expense} />
            </dl>
          </div>
        );
      }}
    </Section>
  );
}

// Pressed tile: arrow in a raised dot, label, signed amount. Direction never rests on color alone.
function Tile({ label, kind, value }: { label: string; kind: 'income' | 'expense'; value: string }) {
  const income = kind === 'income';
  return (
    <div className="inset flex items-center gap-3.5 px-4 py-3.5">
      <span className={cn('grid size-8.5 shrink-0 place-items-center rounded-full border border-line bg-panel', income ? 'text-income' : 'text-expense')}>
        <Arrow dir={income ? 'up' : 'down'} />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted">{label}</dt>
        <dd className="truncate text-lg font-semibold tracking-tight tabular-nums">{`${income ? '+' : '−'}${formatIDR(value)}`}</dd>
      </div>
    </div>
  );
}

function CycleSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
      <div>
        <Skeleton className="mb-4 h-11 w-64 max-w-full md:h-15" />
        <Skeleton className="h-2.5 w-full rounded-full" />
        <Skeleton className="mt-2.5 h-3 w-full" />
      </div>
      <div className="grid gap-3 sm:max-lg:grid-cols-2">
        <Skeleton className="h-17 w-full rounded-well" />
        <Skeleton className="h-17 w-full rounded-well" />
      </div>
    </div>
  );
}
