'use client';
import { useTranslations } from 'next-intl';
import { ErrorState } from '@/components/PageState';
import { categoryLabel, categoryPath, type Category, type CategoryLocale } from '@/lib/categories';
import { categoryTone } from '@/lib/category-tone';
import { budgetPercent, compareMoney } from '@/lib/money';
import type { Summary } from '@/lib/reporting-contract';
import { formatIDR } from '@/lib/utils';
import { Chip } from '@/ui/Chip';
import { Key } from '@/ui/Key';
import { Panel } from '@/ui/Panel';
import { Skeleton } from '@/ui/Skeleton';

export interface Budget { id: string; category_id: string; amount: string }

interface Props {
  cats: Category[];
  budgets: Budget[];
  summary: Summary | null;
  owner: boolean;
  locale: CategoryLocale;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onEdit: (c: Category) => void;
  onRemove: (c: Category) => void;
}

const NEAR = 80;

function RowsSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1, 2].map(i => (
        <div key={i} className="flex min-h-14 items-center gap-3 border-b border-line-soft py-2 last:border-b-0">
          <Skeleton className="h-6 w-2/5" />
        </div>
      ))}
    </div>
  );
}

function BudgetMeter({ category, budget, summary, cats, locale }: { category: Category; budget: Budget; summary: Summary | null; cats: Category[]; locale: CategoryLocale }) {
  const t = useTranslations('hierarchy');
  const spent = summary?.spendingByCategoryId[category.id] ?? '0.00';
  const pct = budgetPercent(spent, budget.amount);
  const over = compareMoney(spent, budget.amount) > 0;
  const near = !over && pct >= NEAR;
  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs tabular-nums">
        <span className="whitespace-nowrap">{formatIDR(spent)}<span className="text-muted"> / {formatIDR(budget.amount)}</span></span>
        <span className="flex items-center gap-2">
          {over && <span className="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent-text">{t('overBudget')}</span>}
          <span className="text-muted">{Math.round(pct)}%</span>
        </span>
      </div>
      <div role="progressbar" aria-label={categoryLabel(category, locale)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(pct, 100)} className="track mt-1.5 h-1.5">
        <div
          className="grow-x h-full rounded-full"
          style={{ width: `${Math.min(pct, 100)}%`, background: over ? 'var(--expense)' : near ? 'var(--accent)' : 'var(--key-ink)' }}
        />
      </div>
      <details className="mt-1 text-xs text-muted">
        <summary className="flex min-h-11 cursor-pointer items-center">{t('breakdown')}</summary>
        <ul className="space-y-1 pb-1">
          {summary?.categoryDetails.filter(d => d.parentId === category.id).map(d => (
            <li key={d.categoryId ?? 'direct'} className="flex justify-between gap-2">
              <span className="min-w-0 truncate">{d.categoryId === category.id || d.categoryId === null ? t('direct') : categoryLabel(cats.find(x => x.id === d.categoryId) ?? category, locale)}</span>
              <span className="whitespace-nowrap tabular-nums">{formatIDR(d.amount)}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function CategoryList({ cats, budgets, summary, owner, locale, loading, error, onRetry, onEdit, onRemove }: Props) {
  const t = useTranslations('hierarchy');
  return (
    <>
      {loading && <p role="status" className="sr-only">{t('loading')}</p>}
      {error && <Panel className="mb-4"><ErrorState message={error} onRetry={onRetry} /></Panel>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(['income', 'expense'] as const).map(type => (
          <Panel key={type} aria-labelledby={`cat-${type}-title`} aria-busy={loading || undefined} className="min-w-0">
            <h2 id={`cat-${type}-title`} className="mb-2 flex min-h-11 items-center text-sm font-medium text-muted">{t(type)}</h2>
            {loading ? <RowsSkeleton /> : (
              <>
                {!error && !cats.some(c => c.type === type) && <p className="py-4 text-sm text-muted">{t('emptyCategories')}</p>}
                <ul>
                  {cats.filter(c => c.type === type && !c.parent_id).flatMap(root => [root, ...cats.filter(c => c.parent_id === root.id)]).map(c => {
                    const budget = !c.parent_id && c.type === 'expense' ? budgets.find(b => b.category_id === c.id) : null;
                    const label = categoryLabel(c, locale);
                    const editable = owner && (c.is_custom || (!c.parent_id && c.type === 'expense'));
                    const removable = owner && c.is_custom && c.is_active;
                    return (
                      <li key={c.id} className={`border-b border-line-soft py-2 last:border-b-0 ${c.parent_id ? 'ml-4' : ''}`}>
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                          <div className="flex min-w-0 max-w-full items-center gap-2" title={categoryPath(c, cats, locale)}>
                            {c.parent_id && <span aria-hidden="true" className="shrink-0 text-muted">↳</span>}
                            <Chip tone={categoryTone(c.id)} className="min-w-0 max-w-full"><span className="truncate">{label}</span></Chip>
                            {!c.is_active && <span className="shrink-0 text-xs text-muted">({t('inactive')})</span>}
                            <span className="shrink-0 text-xs text-muted">{c.is_custom ? t('custom') : t('default')}</span>
                          </div>
                          {(editable || removable) && (
                            <div className="flex shrink-0 gap-2">
                              {editable && <Key aria-label={t('editCategory', { name: label })} onClick={() => onEdit(c)}>{t('edit')}</Key>}
                              {removable && <Key variant="danger" aria-label={t('deactivateCategory', { name: label })} onClick={() => onRemove(c)}>{t('delete')}</Key>}
                            </div>
                          )}
                        </div>
                        {budget && <BudgetMeter category={c} budget={budget} summary={summary} cats={cats} locale={locale} />}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </Panel>
        ))}
      </div>
    </>
  );
}
