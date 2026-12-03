'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Key } from '@/ui/Key';
import { Skeleton } from '@/ui/Skeleton';
import { formatIDR } from '@/lib/utils';
import { compareMoney } from '@/lib/money';
import { categoryLabel, type Category, type CategoryLocale } from '@/lib/categories';
import type { CategoryTotal, CategoryDetail } from '@/lib/reporting-contract';
import { Section, type SectionState } from './Section';

type Props = SectionState & { categories: CategoryTotal[]; details: CategoryDetail[]; catalog: Category[] };

// --cat-1..5 in fixed order by size; the 6th and smaller share --cat-6 (adjacent, so they read as one "rest" segment).
// The palette alone is not CVD-safe: identity is carried by the labelled list in the same order as the bar.
const fill = (i: number) => `var(--cat-${Math.min(i, 5) + 1})`;

export function CategoryBreakdown({ categories, details, catalog, loading, error, onRetry }: Props) {
  const t = useTranslations('hierarchy'); const d = useTranslations('dashboard');
  const locale = useLocale() as CategoryLocale;
  const [selected, setSelected] = useState<string | null>(null);
  const selectedRoot = categories.find(c => c.id === selected);
  const roots = categories.map(c => ({ ...c, name: c.id === null ? t('uncategorized') : categoryLabel(c, locale) }));
  const drilled = Boolean(selected && selectedRoot);
  const entries = drilled ? details.filter(x => x.parentId === selected).map(x => {
    const category = catalog.find(c => c.id === x.categoryId);
    return { id: x.categoryId, name: x.categoryId === selected || x.categoryId === null ? t('direct') : category ? categoryLabel(category, locale) : t('uncategorized'), amount: x.amount };
  }) : roots;
  const data = entries.filter(c => compareMoney(c.amount, '0.00') > 0).sort((a, b) => compareMoney(b.amount, a.amount)).map(c => ({ ...c, value: Number(c.amount) }));
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <Section
      id="dash-categories"
      title={drilled ? roots.find(c => c.id === selected)?.name : d('whereItWent')}
      action={drilled && <Key onClick={() => setSelected(null)}>{t('back')}</Key>}
      loading={loading} error={error} onRetry={onRetry} skeleton={<BreakdownSkeleton />}
    >
      {() => (
        <>
          <p className="sr-only">{t('chartScope')}</p>
          {!data.length ? <p className="py-8 text-sm text-muted">{t('emptyExpenses')}</p> : (
            <>
              <div aria-hidden className="track mb-3.5 p-0.5">
                <div className="grow-x flex h-3.5 gap-0.5 overflow-hidden rounded-full">
                  {data.map((c, i) => <span key={c.id ?? 'none'} className="min-w-1 rounded-full" style={{ flex: `${c.value} 1 0`, background: fill(i) }} />)}
                </div>
              </div>
              <ul className="divide-y divide-line-soft border-t border-line-soft">
                {data.map((c, i) => {
                  const row = (
                    <>
                      <span aria-hidden className="size-2.25 shrink-0 rounded-full" style={{ background: fill(i) }} />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <span className="text-xs text-muted tabular-nums">{total ? Math.round((c.value / total) * 100) : 0}%</span>
                      <span className="min-w-24 text-right font-medium whitespace-nowrap tabular-nums">{`−${formatIDR(c.amount)}`}</span>
                    </>
                  );
                  const cls = 'flex min-h-11 w-full md:min-h-9 items-center gap-2.5 rounded-control px-1 text-left text-sm';
                  return (
                    <li key={c.id ?? 'none'}>
                      {!drilled && c.id
                        ? <button type="button" className={`${cls} hover:bg-well focus-visible:outline-2 focus-visible:outline-accent`} onClick={() => setSelected(c.id)}>{row}</button>
                        : <div className={cls}>{row}</div>}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </Section>
  );
}

function BreakdownSkeleton() {
  return (
    <>
      <Skeleton className="mb-3 h-3 w-full rounded-full" />
      {[0, 1, 2, 3].map(i => <Skeleton key={i} className="mb-1 h-10 w-full" />)}
    </>
  );
}
