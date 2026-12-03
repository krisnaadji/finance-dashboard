import { cents, decimal } from './money';

/** Groups ADJACENT rows with equal dates, keeping input order. total = income minus expense, exact. */
export function groupByDate<T extends { date: string; amount: string; type: string }>(
  rows: T[],
): { date: string; total: string; rows: T[] }[] {
  const groups: { date: string; sum: bigint; rows: T[] }[] = [];
  for (const row of rows) {
    const value = cents(row.amount) * (row.type === 'income' ? 1n : -1n);
    const last = groups[groups.length - 1];
    if (last && last.date === row.date) { last.sum += value; last.rows.push(row); }
    else groups.push({ date: row.date, sum: value, rows: [row] });
  }
  return groups.map(({ date, sum, rows: r }) => ({ date, total: decimal(sum), rows: r }));
}
