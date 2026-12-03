'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useAccountId } from '@/components/AccountSwitcher';
import { useSalaryCycle, type CycleState } from '@/lib/use-salary-cycle';
import { Skeleton } from '@/ui/Skeleton';

/** Presentational card. Loading is `undefined`; empty and error keep the card so the sidebar never goes blank. */
export function SalaryCycleView({ cycle }: { cycle: CycleState | undefined }) {
  const t = useTranslations('nav');
  const locale = useLocale();
  if (cycle === undefined) return <Skeleton className="fold-hide h-21 w-full rounded-well md:h-19" />;
  if (cycle.status !== 'ready') {
    return (
      <section aria-label={t('cycleTitle')} className="fold-hide inset flex flex-col gap-1 p-3">
        <h2 className="text-[0.8125rem] font-semibold">{t('cycleTitle')}</h2>
        <p className="text-xs text-muted">{cycle.status === 'error' ? t('cycleError') : t('cycleEmpty')}</p>
      </section>
    );
  }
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

// Sidebar summary of the latest salary cycle. Hidden only when the rail is folded (fold-hide).
export function SalaryCycleCard() {
  return <SalaryCycleView cycle={useSalaryCycle(useAccountId())} />;
}
