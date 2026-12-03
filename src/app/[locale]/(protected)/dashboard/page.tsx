'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useAccountId } from '@/components/AccountSwitcher';
import { AddTransactionModal } from '@/components/AddTransactionModal';
import { PeriodControl, PeriodKey, createInitialPeriodValue, type PeriodValue } from '@/components/PeriodControl';
import { DateChip, RangeChip } from '@/components/DateChips';
import { CyclePanel } from '@/components/dashboard/CyclePanel';
import { MonthlyChart } from '@/components/dashboard/MonthlyChart';
import { CategoryBreakdown } from '@/components/dashboard/CategoryBreakdown';
import { BudgetList } from '@/components/dashboard/BudgetList';
import { TopTransactions } from '@/components/dashboard/TopTransactions';
import { today } from '@/lib/utils';
import { currentMonthRange } from '@/lib/reporting-period';
import { calendarMonth } from '@/lib/business-date';
import type { Summary } from '@/lib/reporting-contract';
import type { Category, CategoryLocale } from '@/lib/categories';
import { Key } from '@/ui/Key';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';

interface Budget { id: string; category_id: string; amount: string }
export default function DashboardPage() {
  const accountId = useAccountId(); const locale = useLocale() as CategoryLocale;
  const t = useTranslations('hierarchy'); const s = useTranslations('summary'); const d = useTranslations('dashboard'); const pr = useTranslations('period');
  const [period, setPeriod] = useState<PeriodValue>(() => createInitialPeriodValue(new Date(), true));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [monthlySummary, setMonthlySummary] = useState<Summary | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]); const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const [trend, setTrend] = useState<Summary['byMonth'] | null>(null); const [trendError, setTrendError] = useState('');
  const [loadingTrend, setLoadingTrend] = useState(false); const [showTrend, setShowTrend] = useState(false);
  const [addOpen, setAddOpen] = useState(false); const [tick, setTick] = useState(0);
  const [periodOpen, setPeriodOpen] = useState(false);
  useEffect(() => { setAddOpen(false); }, [accountId]);
  const periodReady = period.valid && (period.mode !== 'salary_cycle' || period.resolvedAccountId === accountId);
  const scope = `${accountId}|${period.from}|${period.to}|${periodReady}|${locale}|${tick}`;
  const currentScope = useRef(scope); currentScope.current = scope;
  const trendRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    setSummary(null); setMonthlySummary(null); setBudgets([]); setCategories([]); setTrend(null); setShowTrend(false); setTrendError(''); setLoadingTrend(false);
    trendRequest.current?.abort();
    if (!accountId || !periodReady) { setLoading(false); return; }
    const controller = new AbortController(); const requested = scope; setLoading(true); setError('');
    const monthly = currentMonthRange();
    const load = async (url: string) => { const r = await fetch(url, { signal: controller.signal }); if (!r.ok) throw new Error(); return r.json(); };
    Promise.all([
      load(`/api/summary?account_id=${accountId}&from=${period.from}&to=${period.to}`),
      load(`/api/summary?account_id=${accountId}&from=${monthly.from}&to=${monthly.to}`),
      load(`/api/budgets?account_id=${accountId}`),
      load(`/api/categories?account_id=${accountId}&include_inactive=true`),
    ]).then(([report, monthlyReport, limits, catalog]) => {
      if (!controller.signal.aborted && currentScope.current === requested) { setSummary(report); setMonthlySummary(monthlyReport); setBudgets(limits); setCategories(catalog); }
    }).catch(() => { if (!controller.signal.aborted && currentScope.current === requested) setError(t('loadFailed')); })
      .finally(() => { if (!controller.signal.aborted && currentScope.current === requested) setLoading(false); });
    return () => { controller.abort(); trendRequest.current?.abort(); };
  }, [accountId, period.from, period.to, periodReady, scope, t]);
  async function showHistory() {
    setShowTrend(true); if (trend || loadingTrend) return;
    const requested = scope; const controller = new AbortController(); trendRequest.current = controller;
    setLoadingTrend(true); setTrendError('');
    try {
      const r = await fetch(`/api/summary/trend?account_id=${accountId}`, { signal: controller.signal }); if (!r.ok) throw new Error(); const data = await r.json();
      if (!controller.signal.aborted && currentScope.current === requested) setTrend(data);
    } catch { if (!controller.signal.aborted && currentScope.current === requested) setTrendError(t('loadFailed')); }
    finally { if (!controller.signal.aborted && currentScope.current === requested) setLoadingTrend(false); }
  }
  const periodNames = { this_month: pr('thisMonth'), salary_cycle: pr('salaryCycle'), custom: pr('custom') };
  // Presentation only: a fetch is due or running whenever the period is ready and nothing has arrived yet.
  const pending = loading || (periodReady && !summary && !error);
  const state = { loading: pending, error, onRetry: () => setTick(n => n + 1) };
  // "This month" ends today in the API range; the timeline shows the whole calendar month.
  const cycleEnd = period.mode === 'this_month' ? calendarMonth(+period.from.slice(0, 4), +period.from.slice(5, 7)).to : period.to;

  if (!accountId)
    return <p role="status" className="py-20 text-center text-sm text-muted">{t('loading')}</p>;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={s('title')}
        subtitle={<>
          <DateChip date={today()} />
          {/* Phone: the header key is icon-only, so the range shows here instead (once per breakpoint). */}
          {periodReady && <RangeChip from={period.from} to={period.to} label={periodNames[period.mode]} className="md:hidden" />}
        </>}
        actions={<>
          <PeriodKey value={period} open={periodOpen} onToggle={() => setPeriodOpen(o => !o)} controls="dash-period" compact />
          <Key variant="ink" aria-label={t('addTransaction')} className="max-md:px-0 md:px-5" onClick={() => setAddOpen(true)}>
            <Icon name="plus" strokeWidth={2.2} />
            <span className="max-md:sr-only">{d('add')}</span>
          </Key>
        </>}
      />

      <AddTransactionModal
        accountId={accountId}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={() => setTick((n) => n + 1)}
      />

      <PeriodControl id="dash-period" collapsed={!periodOpen} accountId={accountId} value={period} onChange={setPeriod} className="panel mb-4 p-4 md:mb-5 md:p-5" />

      <p role="status" className="sr-only">{pending ? t('loading') : ''}</p>
      <p role="alert" className="sr-only">{error || trendError}</p>

      {(pending || summary || error) && (
        <div className="flex flex-col gap-4 md:gap-5">
          <CyclePanel summary={summary} from={period.from} to={period.to} end={cycleEnd} today={today()} {...state} />
          <div className="grid gap-4 md:gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <MonthlyChart id="dash-monthly" title={d('monthly')} byMonth={summary?.byMonth ?? null} {...state} />
            <CategoryBreakdown key={`${accountId}|${period.from}|${period.to}`} categories={summary?.categories ?? []} details={summary?.categoryDetails ?? []} catalog={categories} {...state} />
          </div>
          <div className="grid gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <BudgetList budgets={budgets} categories={categories} monthly={monthlySummary} {...state} />
            <TopTransactions expenses={summary?.topExpenses ?? []} incomes={summary?.topIncomes ?? []} {...state} />
          </div>
        </div>
      )}

      <div className="mt-4 md:mt-5">
        {!showTrend ? (
          <Key className="w-full" onClick={showHistory} disabled={loadingTrend}>{t('showHistory')}</Key>
        ) : (
          <MonthlyChart
            id="dash-trend" title={d('trendTitle')} byMonth={trend}
            loading={loadingTrend} error={trendError} onRetry={showHistory}
            action={<Key onClick={() => setShowTrend(false)}>{d('hide')}</Key>}
          />
        )}
      </div>
    </div>
  );
}
