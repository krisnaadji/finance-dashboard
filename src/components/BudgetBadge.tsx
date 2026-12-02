'use client';
import { useTranslations } from 'next-intl';
import type { BudgetState } from '@/lib/budget-state';

/** Progress bar fill per state. Words in BudgetBadge carry the meaning; colour is secondary. */
export const budgetBarColor = (s: BudgetState) => (s === 'over' ? 'var(--expense)' : s === 'at' || s === 'near' ? 'var(--accent)' : 'var(--key-ink)');

export function BudgetBadge({ state }: { state: BudgetState }) {
  const t = useTranslations('hierarchy'); const d = useTranslations('dashboard');
  if (state === 'ok') return null;
  const strong = state !== 'near';
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${strong ? 'bg-accent-soft text-accent-text' : 'bg-well'}`}>
      {state === 'over' ? t('overBudget') : state === 'at' ? d('atLimit') : d('nearLimit')}
    </span>
  );
}
