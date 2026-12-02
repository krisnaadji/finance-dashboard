import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { TransactionTable, TransactionSkeleton } from '../src/components/TransactionTable';
import { TransactionEditor } from '../src/components/TransactionEditor';
import type { Category } from '../src/lib/categories';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);
// Sheet portals into document.body, which static rendering never reaches. Mark it so the test can see it was chosen.
vi.mock('../src/ui/Sheet', () => ({
  Sheet: (p: { open: boolean; title: string; children: React.ReactNode }) =>
    p.open ? React.createElement('div', { 'data-sheet': p.title }, p.children) : null,
}));

const h = React.createElement;
function render(element: React.ReactElement, locale: 'en' | 'id' = 'en') {
  return renderToStaticMarkup(h(NextIntlClientProvider, { locale, messages: locale === 'id' ? id : en, timeZone: 'Asia/Jakarta', children: element }));
}

const food: Category = { id: '11111111-1111-4111-8111-111111111111', account_id: 'a', code: null, name_id: 'Makan', name_en: 'Food', parent_id: null, type: 'expense', is_active: true, is_custom: false, sort_order: 0 };
const base = { id: 't1', date: '2026-11-03', description: 'Groceries', amount: '35000.00', category_id: food.id, type: 'expense', categories: food, parent: null };
const second = { ...base, id: 't2', description: 'Lunch', amount: '28000.00' };
const noop = () => {};
const table = (props: Partial<React.ComponentProps<typeof TransactionTable>> = {}) =>
  h(TransactionTable, { transactions: [base, second], onDelete: noop, onUpdate: noop, ...props });

describe('transactions list', () => {
  it('group header shows the date and the exact signed day total with sign and arrow', () => {
    const html = render(table());
    expect(html).toContain('Nov 3, 2026');
    expect(html).toContain('−Rp63.000');
    expect(html).toContain('data-arrow="down"');
    expect(html.match(/data-day-total/g)).toHaveLength(1);
  });

  it('a row without recorded_by_name never prints undefined', () => {
    const html = render(table({ isGroup: true }));
    expect(html).not.toContain('undefined');
    expect(html).not.toContain('data-avatar');
  });

  it('a group row with recorded_by_name shows avatar initial and the name', () => {
    const html = render(table({ isGroup: true, transactions: [{ ...base, recorded_by_name: 'Rani', edited_by_name: 'Budi' }] }));
    expect(html).toContain('data-avatar');
    expect(html).toContain('by Rani');
    expect(html).toContain('edited by Budi');
  });

  it('long descriptions truncate inside a min-w-0 parent; amounts never wrap; category chip is shown', () => {
    const html = render(table({ transactions: [{ ...base, description: 'x'.repeat(200) }] }));
    expect(html).toMatch(/<div class="[^"]*\bmin-w-0\b[^"]*"><p class="[^"]*\btruncate\b/);
    expect(html).toContain('whitespace-nowrap');
    expect(html).toContain('tabular-nums');
    expect(html).toContain('Food');
    expect(html).toContain('−Rp35.000');
  });

  it('edit and delete are labelled icon buttons; delete stays owner only', () => {
    const owner = render(table({ transactions: [base], isOwner: true }));
    expect(owner).toContain('aria-label="Edit Groceries"');
    expect(owner).toContain('aria-label="Delete Groceries"');
    const member = render(table({ transactions: [base], isOwner: false }));
    expect(member).toContain('aria-label="Edit Groceries"');
    expect(member).not.toContain('aria-label="Delete');
    expect(render(table({ transactions: [base] }), 'id')).toContain('aria-label="Hapus Groceries"');
  });

  it('empty state: plain, or with a clear-filters action when filters are active', () => {
    const plain = render(table({ transactions: [] }));
    expect(plain).toContain(en.transactions.empty);
    expect(plain).not.toContain(en.transactions.clearFilters);
    const filtered = render(table({ transactions: [], filtered: true, onClearFilters: noop }));
    expect(filtered).toContain(en.transactions.emptyFiltered);
    expect(filtered).toContain(en.transactions.clearFilters);
    expect(render(table({ transactions: [], filtered: true, onClearFilters: noop }), 'id')).toContain(id.transactions.clearFilters);
  });

  it('skeleton rows are decorative placeholders', () => {
    const html = render(h(TransactionSkeleton));
    expect(html).toContain('data-skeleton');
    expect(html).not.toContain('<button');
  });
});

describe('transaction editor', () => {
  const form = { description: 'Groceries', amount: '35000.00', type: 'expense', date: '2026-11-03', category_id: '' };
  const editor = (layout: 'wide' | 'narrow') => render(h(TransactionEditor, {
    layout, form, onChange: noop, categories: [food], locale: 'en', saving: false, selectorDisabled: false, original: base, error: '', onSave: noop, onCancel: noop,
  }));

  it('wide renders the inline editor, not a sheet', () => {
    const html = editor('wide');
    expect(html).toContain('<fieldset');
    expect(html).toContain('data-layout="wide"');
    expect(html).not.toContain('data-sheet');
  });

  it('narrow renders the form inside the Sheet', () => {
    const html = editor('narrow');
    expect(html).toContain(`data-sheet="${en.transactions.editTitle}"`);
    expect(html).toContain('data-layout="narrow"');
  });

  it('date field is full width and may shrink (min-w-0) in both layouts', () => {
    for (const layout of ['wide', 'narrow'] as const) {
      const html = editor(layout);
      const date = html.match(/<input[^>]*type="date"[^>]*>/)?.[0] ?? '';
      expect(date, layout).toMatch(/class="[^"]*\bmin-w-0\b/);
      expect(date, layout).toMatch(/class="[^"]*\bw-full\b/);
    }
  });

  it('narrow shows the save error inside the sheet', () => {
    const html = render(h(TransactionEditor, {
      layout: 'narrow', form, onChange: noop, categories: [food], locale: 'en', saving: false, selectorDisabled: false, original: base, error: 'Save broke', onSave: noop, onCancel: noop,
    }));
    expect(html).toContain('Save broke');
  });
});
