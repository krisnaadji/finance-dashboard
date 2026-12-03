import { budgetPercent, cents, compareMoney } from '@/lib/money';

export interface Budget { id: string; category_id: string; amount: string }

export type BudgetState = 'over' | 'at' | 'near' | 'ok';

const NEAR_PERCENT = 80;

/** Same rule as the server (`compareMoney(spent, limit) > 0` is over). Exact money, no floats. */
export function budgetState(spent: string, limit: string): BudgetState {
  const order = compareMoney(spent, limit);
  if (order > 0) return 'over';
  if (order === 0) return 'at';
  return cents(limit) > 0n && budgetPercent(spent, limit) >= NEAR_PERCENT ? 'near' : 'ok';
}
