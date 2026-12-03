'use client';
import { useTranslations } from 'next-intl';
import { ErrorState } from '@/components/PageState';
import { categoryLabel, categoryPath, type Category, type CategoryLocale } from '@/lib/categories';
import { categoryTone } from '@/lib/category-tone';
import { budgetPercent } from '@/lib/money';
import { budgetState, type Budget } from '@/lib/budget-state';
import { BudgetBadge, budgetBarColor } from '@/components/BudgetBadge';
import type { Summary } from '@/lib/reporting-contract';
import { formatIDR } from '@/lib/utils';
import { Chip } from '@/ui/Chip';
import { EmptyState } from '@/ui/EmptyState';
import { Icon } from '@/ui/Icon';
import { Arrow } from '@/components/dashboard/Section';
import { cn } from '@/lib/cn';
import { Key } from '@/ui/Key';
import { Panel } from '@/ui/Panel';
import { Skeleton } from '@/ui/Skeleton';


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
  /** Empty-state action: add a category of this type. */
  onAdd?: (type: 'income' | 'expense') => void;
}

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
  const state = budgetState(spent, budget.amount);
  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs tabular-nums">
        <span className="whitespace-nowrap">{formatIDR(spent)}<span className="text-muted"> / {formatIDR(budget.amount)}</span></span>
        <span className="flex items-center gap-2">
          <BudgetBadge state={state} />
          <span className="text-muted">{Math.round(pct)}%</span>
        </span>
      </div>
      <div role="progressbar" aria-label={categoryLabel(category, locale)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(pct, 100)} className="track mt-1.5 h-1.5">
        <div
          className="grow-x h-full rounded-full"
          style={{ width: `${Math.min(pct, 100)}%`, background: budgetBarColor(state) }}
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

function Tag({ children }: { children: string }) {
  return <span className="shrink-0 rounded-full bg-well px-2 py-0.5 text-[0.6875rem] font-medium text-muted">{children}</span>;
}

export function CategoryList({ cats, budgets, summary, owner, locale, loading, error, onRetry, onEdit, onRemove, onAdd }: Props) {
  const t = useTranslations('hierarchy');

  /** One row: chip (+ tags) on the left, actions on the right; the budget meter spans the row underneath. */
  const row = (c: Category) => {
    const budget = !c.parent_id && c.type === 'expense' ? budgets.find(b => b.category_id === c.id) : null;
    const label = categoryLabel(c, locale);
    const editable = owner && (c.is_custom || (!c.parent_id && c.type === 'expense'));
    const removable = owner && c.is_custom && c.is_active;
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 max-w-full flex-1 basis-40 items-center gap-2" title={categoryPath(c, cats, locale)}>
            <Chip tone={categoryTone(c.id)} className="min-w-0 max-w-full"><span className="truncate">{label}</span></Chip>
            {!c.is_active && <Tag>{t('inactive')}</Tag>}
            <Tag>{c.is_custom ? t('custom') : t('default')}</Tag>
          </div>
          {(editable || removable) && (
            <div className="flex shrink-0 gap-2">
              {editable && <Key className="md:min-h-9" aria-label={t('editCategory', { name: label })} onClick={() => onEdit(c)}>{t('edit')}</Key>}
              {removable && <Key variant="danger" className="md:min-h-9" aria-label={t('deactivateCategory', { name: label })} onClick={() => onRemove(c)}>{t('delete')}</Key>}
            </div>
          )}
        </div>
        {budget && <BudgetMeter category={c} budget={budget} summary={summary} cats={cats} locale={locale} />}
      </>
    );
  };

  return (
    <>
      {loading && <p role="status" className="sr-only">{t('loading')}</p>}
      {error && <Panel className="mb-4"><ErrorState message={error} onRetry={onRetry} /></Panel>}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {(['income', 'expense'] as const).map(type => {
          const ofType = cats.filter(c => c.type === type);
          const roots = ofType.filter(c => !c.parent_id);
          return (
            <Panel key={type} aria-labelledby={`cat-${type}-title`} aria-busy={loading || undefined} className="min-w-0">
              <div className="mb-1 flex min-h-11 items-center gap-2 md:min-h-9">
                <span aria-hidden className={cn('grid size-6 place-items-center rounded-full border border-line', type === 'income' ? 'text-income' : 'text-expense')}><Arrow dir={type === 'income' ? 'up' : 'down'} /></span>
                <h2 id={`cat-${type}-title`} className="min-w-0 flex-1 truncate text-sm font-semibold">{t(type)}</h2>
                {!loading && !error && <span data-count className="chip rounded-full px-2 py-0.5 text-xs font-medium tabular-nums">{ofType.length}</span>}
              </div>
              {loading ? <RowsSkeleton /> : (
                <>
                  {!error && !ofType.length && (
                    <EmptyState
                      icon="categories" title={t('nothingYet')} hint={t('emptyCategories')} className="my-2"
                      action={owner && onAdd ? <Key onClick={() => onAdd(type)}><Icon name="plus" strokeWidth={2.2} />{t('addCategory')}</Key> : undefined}
                    />
                  )}
                  <ul>
                    {roots.map(root => {
                      const children = cats.filter(c => c.parent_id === root.id);
                      return (
                        <li key={root.id} className="border-b border-line-soft py-2.5 last:border-b-0">
                          {row(root)}
                          {children.length > 0 && (
                            <ul data-children className="mt-2 ml-2.5 space-y-2 border-s-2 border-line-soft ps-3">
                              {children.map(child => <li key={child.id}>{row(child)}</li>)}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </Panel>
          );
        })}
      </div>
    </>
  );
}
