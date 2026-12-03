'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useAccountId } from '@/components/AccountSwitcher';
import { useSalaryCycle } from '@/lib/use-salary-cycle';
import { Skeleton } from '@/ui/Skeleton';

// Sidebar summary of the latest salary cycle. Hidden when folded (fold-hide) and when the cycle is unknown.
export function SalaryCycleCard() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const cycle = useSalaryCycle(useAccountId());
  if (cycle === undefined) return <Skeleton className="fold-hide h-21 w-full rounded-well" />;
  if (!cycle) return null;
  const next = new Date(`${cycle.nextSalary}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  return (
    <section aria-label={t('cycleTitle')} className="fold-hide inset flex flex-col gap-2 p-3">
      <div className="flex items-baseline justify-between gap-2 text-[0.8125rem]">
        <h2 className="font-semibold">{t('cycleTitle')}</h2>
        <span className="font-medium text-muted tabular-nums">{t('cycleDay', cycle)}</span>
      </div>
      <div aria-hidden className="track h-1.5">
        <div className="grow-x h-full rounded-full bg-key-ink" style={{ width: `${(cycle.day / cycle.total) * 100}%` }} />
      </div>
      <p className="text-xs text-muted">{t('cycleNext', { date: next })}</p>
    </section>
  );
}
