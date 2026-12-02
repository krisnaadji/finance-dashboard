import { describe, expect, it } from 'vitest';
import { groupByDate } from '../src/lib/group-by-date';

const r = (date: string, amount: string, type: string) => ({ date, amount, type });

describe('groupByDate', () => {
  it('sums two expenses on one date as a negative total', () => {
    const g = groupByDate([r('2026-11-03', '35000.00', 'expense'), r('2026-11-03', '28000.00', 'expense')]);
    expect(g).toHaveLength(1);
    expect(g[0].total).toBe('-63000.00');
    expect(g[0].rows).toHaveLength(2);
  });
  it('nets income against expense', () => {
    expect(groupByDate([r('d', '550000.00', 'income'), r('d', '200000.00', 'expense')])[0].total).toBe('350000.00');
  });
  it('returns [] for empty input', () => {
    expect(groupByDate([])).toEqual([]);
  });
  it('keeps decimals exact (0.10 + 0.20)', () => {
    expect(groupByDate([r('d', '0.10', 'income'), r('d', '0.20', 'income')])[0].total).toBe('0.30');
  });
  it('keeps input order and groups only adjacent equal dates', () => {
    const g = groupByDate([r('a', '1.00', 'income'), r('b', '2.00', 'expense'), r('a', '3.00', 'income')]);
    expect(g.map(x => x.date)).toEqual(['a', 'b', 'a']);
    expect(g.map(x => x.total)).toEqual(['1.00', '-2.00', '3.00']);
  });
});
