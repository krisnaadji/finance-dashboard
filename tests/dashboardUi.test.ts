import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { CyclePanel, cycleDay } from '../src/components/dashboard/CyclePanel';
import { salaryCycleProgress } from '../src/lib/cycle';
import { MonthlyChart } from '../src/components/dashboard/MonthlyChart';
import { CategoryBreakdown } from '../src/components/dashboard/CategoryBreakdown';
import { BudgetList } from '../src/components/dashboard/BudgetList';
import { TopTransactions } from '../src/components/dashboard/TopTransactions';
import type { Category } from '../src/lib/categories';
import type { Summary } from '../src/lib/reporting-contract';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);

const h = React.createElement;
function render(element: React.ReactElement, locale: 'en' | 'id' = 'en') {
  return renderToStaticMarkup(h(NextIntlClientProvider, { locale, messages: locale === 'id' ? id : en, timeZone: 'Asia/Jakarta', children: element }));
}

const food: Category = { id: '11111111-1111-4111-8111-111111111111', account_id: 'a', code: null, name_id: 'Makan', name_en: 'Food', parent_id: null, type: 'expense', is_active: true, is_custom: false, sort_order: 0 };
const fun: Category = { ...food, id: '22222222-2222-4222-8222-222222222222', name_id: 'Hiburan', name_en: 'Fun' };
const summary: Summary = {
  income: '5000000.00', expense: '1250000.50', net: '3749999.50',
  categories: [{ id: food.id, name_id: 'Makan', name_en: 'Food', amount: '1000000.50' }, { id: null, name_id: null, name_en: null, amount: '250000.00' }],
  spendingByCategoryId: { [food.id]: '500000.00', [fun.id]: '10.00' },
  categoryDetails: [{ parentId: food.id, categoryId: food.id, amount: '1000000.50' }],
  byMonth: { '2026-11': { income: '5000000.00', expense: '1250000.50' } },
  topExpenses: [{ id: 't1', date: '2026-11-03', description: 'Groceries', amount: '250000.00', category: food, parent: null }],
  topIncomes: [{ id: 't2', date: '2026-11-01', description: 'Salary', amount: '5000000.00', category: null, parent: null }],
};
const budgets = [{ id: 'b1', category_id: food.id, amount: '500000.00' }, { id: 'b2', category_id: fun.id, amount: '100.00' }];

const sections: Array<[string, string, (p: { loading?: boolean; error?: string }) => React.ReactElement]> = [
  ['cycle', 'dash-cycle', p => h(CyclePanel, { summary: p.loading || p.error ? null : summary, from: '2026-11-01', to: '2026-11-30', today: '2026-11-03', ...p })],
  ['monthly', 'dash-monthly', p => h(MonthlyChart, { id: 'dash-monthly', title: 'Monthly', byMonth: p.loading || p.error ? null : summary.byMonth, ...p })],
  ['categories', 'dash-categories', p => h(CategoryBreakdown, { categories: summary.categories, details: summary.categoryDetails, catalog: [food], ...p })],
  ['budgets', 'dash-budgets', p => h(BudgetList, { budgets, categories: [food, fun], monthly: summary, ...p })],
  ['top', 'dash-top', p => h(TopTransactions, { expenses: summary.topExpenses, incomes: summary.topIncomes, ...p })],
];

describe('dashboard sections', () => {
  for (const [name, containerId, make] of sections) {
    it(`${name}: skeleton while loading, same container when loaded`, () => {
      const loading = render(make({ loading: true }));
      const loaded = render(make({}));
      expect(loading).toContain('data-skeleton');
      expect(loading).toContain(`id="${containerId}"`);
      expect(loaded).not.toContain('data-skeleton');
      expect(loaded).toContain(`id="${containerId}"`);
    });

    it(`${name}: failure shows the error text, not a skeleton`, () => {
      const html = render(make({ error: 'Boom failed' }));
      expect(html).toContain('Boom failed');
      expect(html).not.toContain('data-skeleton');
      expect(html).toContain(`id="${containerId}"`);
    });
  }

  it('budget at its limit shows a text badge in both locales', () => {
    const el = h(BudgetList, { budgets, categories: [food, fun], monthly: summary });
    const enHtml = render(el);
    expect(enHtml.match(/At limit/g)).toHaveLength(1); // food is exactly at limit, fun is far under
    expect(render(el, 'id')).toContain('Batas tercapai');
  });

  it('earned and spent carry sign and arrow, not color alone', () => {
    const html = render(h(CyclePanel, { summary, from: '2026-11-01', to: '2026-11-30', today: '2026-11-03', loading: false, error: '' }));
    expect(html).toContain('+Rp5.000.000');
    expect(html).toContain('−Rp1.250.000,50');
    expect(html).toContain('data-arrow="up"');
    expect(html).toContain('data-arrow="down"');
    expect(html).toContain('Day 3 of 30');
  });

  it('cycle timeline only when today lies inside the period', () => {
    expect(cycleDay('2026-11-01', '2026-11-30', '2026-11-03')).toEqual({ day: 3, total: 30 });
    expect(cycleDay('2026-11-01', '2026-11-30', '2026-11-30')).toEqual({ day: 30, total: 30 });
    expect(cycleDay('2026-11-01', '2026-11-30', '2026-12-01')).toBeNull();
    expect(cycleDay('2026-11-01', '2026-11-30', '2026-10-31')).toBeNull();
    const html = render(h(CyclePanel, { summary, from: '2026-10-01', to: '2026-10-31', today: '2026-11-03' }));
    expect(html).not.toContain('Day ');
    expect(html).not.toContain('data-track');
  });

  it('open-ended period (ends today) shows day text but never a filled track', () => {
    const html = render(h(CyclePanel, { summary, from: '2026-11-01', to: '2026-11-03', today: '2026-11-03' }));
    expect(html).toContain('Day 3');
    expect(html).toContain('through today');
    expect(html).not.toContain('Nov 1, 2026 to'); // the range is the header key's job, shown once
    expect(html).not.toContain('data-track');
  });

  it('known future end renders the track', () => {
    const html = render(h(CyclePanel, { summary, from: '2026-11-01', to: '2026-11-03', end: '2026-11-30', today: '2026-11-03' }));
    expect(html).toContain('Day 3 of 30');
    expect(html).toContain('data-track');
  });

  it('salary cycle progress estimates an open end as the day before the same date next month', () => {
    // Open cycle: the API ends it today.
    expect(salaryCycleProgress('2026-11-25', '2026-12-03', '2026-12-03')).toEqual({ day: 9, total: 30, nextSalary: '2026-12-25' });
    // Clamped to month length, across a year end.
    expect(salaryCycleProgress('2026-12-31', '2027-01-05', '2027-01-05')).toEqual({ day: 6, total: 31, nextSalary: '2027-01-31' });
    expect(salaryCycleProgress('2027-01-31', '2027-02-10', '2027-02-10')?.nextSalary).toBe('2027-02-28');
    // Known end (next salary recorded) is used as is; today past the estimate gives nothing.
    expect(salaryCycleProgress('2026-11-25', '2026-12-20', '2026-12-03')).toEqual({ day: 9, total: 26, nextSalary: '2026-12-21' });
    expect(salaryCycleProgress('2026-10-25', '2026-12-03', '2026-12-03')).toBeNull();
  });

  it('cycleDay rejects empty or invalid dates', () => {
    expect(cycleDay('', '2026-11-30', '2026-11-03')).toBeNull();
    expect(cycleDay('2026-11-01', '', '2026-11-03')).toBeNull();
    expect(cycleDay('2026-11-01', '2026-02-30', '2026-11-03')).toBeNull();
    expect(cycleDay('2026-11-01', '2026-11-30', 'x')).toBeNull();
  });

  it('top transactions show sign and arrow on amounts', () => {
    const html = render(h(TopTransactions, { expenses: summary.topExpenses, incomes: summary.topIncomes }));
    expect(html).toContain('−Rp250.000');
    expect(html).toContain('+Rp5.000.000');
    expect(html).toContain('data-arrow="down"');
    expect(html).toContain('data-arrow="up"');
  });

  it('renders designed empty states', () => {
    expect(render(h(TopTransactions, { expenses: [], incomes: [] }))).toContain(en.summary.noData);
    expect(render(h(BudgetList, { budgets: [], categories: [], monthly: summary }))).toContain(en.dashboard.noBudgets);
    expect(render(h(CategoryBreakdown, { categories: [], details: [], catalog: [] }))).toContain(en.hierarchy.emptyExpenses);
    expect(render(h(MonthlyChart, { id: 'm', title: 'M', byMonth: {} }))).toContain(en.dashboard.noMonthly);
    expect(render(h(TopTransactions, { expenses: [], incomes: [] }), 'id')).toContain(id.summary.noData);
  });
});
