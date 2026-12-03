'use client';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/ui/Skeleton';
import { formatIDR } from '@/lib/utils';
import { budgetPercent, compareMoney, subtractMoney } from '@/lib/money';
import { budgetState, type Budget } from '@/lib/budget-state';
import { BudgetBadge, budgetBarColor } from '@/components/BudgetBadge';
import { categoryTone as tone } from '@/lib/category-tone';
import { categoryLabel, type Category, type CategoryLocale } from '@/lib/categories';
import type { Summary } from '@/lib/reporting-contract';
import { Section, type SectionState } from './Section';

type Props = SectionState & { budgets: Budget[]; categories: Category[]; monthly: Summary | null };

export function BudgetList({ budgets, categories, monthly, loading, error, onRetry }: Props) {
  const t = useTranslations('hierarchy'); const d = useTranslations('dashboard');
  const locale = useLocale() as CategoryLocale;
  return (
    <Section id="dash-budgets" title={t('monthlyBudgets')} loading={loading || !monthly} error={error} onRetry={onRetry} skeleton={<BudgetSkeleton />}>
      {() => {
        const rows = budgets.flatMap(b => {
          const cat = categories.find(c => c.id === b.category_id);
          if (!cat || cat.parent_id || cat.type !== 'expense') return [];
          const spent = monthly!.spendingByCategoryId[cat.id] ?? '0.00';
          return [{ id: b.id, categoryId: cat.id, name: categoryLabel(cat, locale), spent, limit: b.amount, pct: budgetPercent(spent, b.amount), state: budgetState(spent, b.amount) }];
        }).sort((a, b) => b.pct - a.pct);
        if (!rows.length) return <p className="py-8 text-sm text-muted">{d('noBudgets')}</p>;
        return (
          <ul className="space-y-4">
            {rows.map(b => {
              return (
                <li key={b.id}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: `var(--cat-${tone(b.categoryId) + 1})` }} />
                      <span className="truncate text-sm font-semibold">{b.name}</span>
                      <BudgetBadge state={b.state} />
                    </div>
                    <p className="text-xs whitespace-nowrap text-muted tabular-nums">
                      {formatIDR(b.spent)} / {formatIDR(b.limit)}
                    </p>
                  </div>
                  <div role="progressbar" aria-label={b.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(b.pct, 100)} className="track mt-2 h-2">
                    <div
                      className="grow-x h-full rounded-full"
                      style={{ width: `${Math.min(b.pct, 100)}%`, background: budgetBarColor(b.state) }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between gap-2 text-xs text-muted tabular-nums">
                    <span>{d('amountLeft', { amount: formatIDR(compareMoney(b.limit, b.spent) > 0 ? subtractMoney(b.limit, b.spent) : '0.00') })}</span>
                    <span>{Math.round(b.pct)}%</span>
                  </div>
                  <details className="mt-1 text-xs text-muted">
                    <summary className="flex min-h-11 cursor-pointer items-center">{t('breakdown')}</summary>
                    <ul className="space-y-1 pb-1">
                      {monthly!.categoryDetails.filter(x => x.parentId === b.categoryId).map(x => (
                        <li key={x.categoryId ?? 'direct'} className="flex justify-between gap-2">
                          <span className="min-w-0 truncate">{x.categoryId === b.categoryId || x.categoryId === null ? t('direct') : categoryLabel(categories.find(c => c.id === x.categoryId) ?? { name_id: null, name_en: null }, locale)}</span>
                          <span className="whitespace-nowrap tabular-nums">{formatIDR(x.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        );
      }}
    </Section>
  );
}

function BudgetSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1, 2].map(i => (
        <div key={i}>
          <Skeleton className="h-5 w-full" />
          <Skeleton className="mt-2 h-1.5 w-full rounded-full" />
          <Skeleton className="mt-1 h-3 w-24" />
        </div>
      ))}
    </div>
  );
}
