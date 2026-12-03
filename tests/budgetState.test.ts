import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { budgetState } from '../src/lib/budget-state';
import { BudgetList } from '../src/components/dashboard/BudgetList';
import { CategoryList } from '../src/components/categories/CategoryList';
import type { Category } from '../src/lib/categories';
import type { Summary } from '../src/lib/reporting-contract';
import en from '../messages/en.json';

vi.stubGlobal('React', React);
const h = React.createElement;
const render = (el: React.ReactElement) =>
  renderToStaticMarkup(h(NextIntlClientProvider, { locale: 'en', messages: en, timeZone: 'Asia/Jakarta', children: el }));

describe('budgetState', () => {
  it.each([
    ['1200.00', '1000.00', 'over'],
    ['1000.01', '1000.00', 'over'],
    ['1000.00', '1000.00', 'at'],
    ['999.99', '1000.00', 'near'],
    ['800.00', '1000.00', 'near'],
    ['799.90', '1000.00', 'ok'],
    ['7999.00', '10000.00', 'ok'],
    ['0.00', '1000.00', 'ok'],
  ])('spent %s of %s is %s', (spent, limit, expected) => {
    expect(budgetState(spent, limit)).toBe(expected);
  });

  it('a zero limit does not divide by zero', () => {
    expect(budgetState('0.00', '0.00')).toBe('at');
    expect(budgetState('5.00', '0.00')).toBe('over');
  });
});

const cat: Category = { id: 'c1', account_id: 'a', code: null, name_id: 'Makan', name_en: 'Food', parent_id: null, type: 'expense', is_active: true, is_custom: false, sort_order: 0 };
const budgets = [{ id: 'b1', category_id: 'c1', amount: '1000.00' }];
const summaryOf = (spent: string) => ({ spendingByCategoryId: { c1: spent }, categoryDetails: [] }) as unknown as Summary;
const dash = (spent: string) => render(h(BudgetList, { budgets, categories: [cat], monthly: summaryOf(spent) }));
const cats = (spent: string) => render(h(CategoryList, {
  cats: [cat], budgets, summary: summaryOf(spent), owner: false, locale: 'en', loading: false, error: '', onRetry: () => {}, onEdit: () => {}, onRemove: () => {},
}));

describe('dashboard and categories agree on budget wording', () => {
  const labels = [en.hierarchy.overBudget, en.dashboard.atLimit, en.dashboard.nearLimit];
  it.each([
    ['1200.00', en.hierarchy.overBudget],
    ['1000.00', en.dashboard.atLimit],
    ['900.00', en.dashboard.nearLimit],
    ['100.00', null],
  ])('spent %s shows %s on both pages', (spent, label) => {
    for (const html of [dash(spent), cats(spent)]) {
      for (const l of labels) expect(html.includes(l), `${spent} ${l}`).toBe(l === label);
    }
  });
});
