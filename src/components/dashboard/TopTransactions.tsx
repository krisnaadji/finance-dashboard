'use client';
import { useLocale, useTranslations } from 'next-intl';
import { Skeleton } from '@/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { categoryPath, type CategoryLocale } from '@/lib/categories';
import type { TopTransaction } from '@/lib/reporting-contract';
import { Amount, Section, type SectionState } from './Section';

type Props = SectionState & { expenses: TopTransaction[]; incomes: TopTransaction[] };

export function TopTransactions({ expenses, incomes, loading, error, onRetry }: Props) {
  const t = useTranslations('hierarchy'); const d = useTranslations('dashboard'); const s = useTranslations('summary');
  const locale = useLocale() as CategoryLocale;
  const list = (title: string, items: TopTransaction[], kind: 'income' | 'expense') => items.length > 0 && (
    <div className="min-w-0">
      <h3 className="pb-1.5 text-xs font-semibold text-muted">{title}</h3>
      <ol className="divide-y divide-line-soft border-t border-line-soft">
        {items.map((txn, i) => (
          <li key={txn.id} className="flex min-h-11 items-center gap-3 py-2.5">
            <span className="w-4 shrink-0 text-xs text-muted tabular-nums">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{txn.description}</p>
              <p className="truncate text-xs text-muted">
                {txn.category ? categoryPath(txn.category, txn.parent ? [txn.parent, txn.category] : [txn.category], locale) : t('uncategorized')} · {formatDate(txn.date, locale)}
              </p>
            </div>
            <Amount value={txn.amount} kind={kind} className="text-sm" />
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <Section id="dash-top" title={d('topTransactions')} loading={loading} error={error} onRetry={onRetry} skeleton={<TopSkeleton />}>
      {() => !expenses.length && !incomes.length
        ? <p className="py-8 text-sm text-muted">{s('noData')}</p>
        : (
          <div className="grid gap-5">
            {list(t('topExpenses'), expenses, 'expense')}
            {list(t('topIncomes'), incomes, 'income')}
          </div>
        )}
    </Section>
  );
}

function TopSkeleton() {
  return (
    <>
      <Skeleton className="mb-2 h-3 w-24" />
      {[0, 1, 2, 3].map(i => <Skeleton key={i} className="mb-1 h-11 w-full" />)}
    </>
  );
}
