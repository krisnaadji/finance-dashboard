import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { TransactionTable, TransactionSkeleton, DeleteConfirm } from '../src/components/TransactionTable';
import { TransactionEditor } from '../src/components/TransactionEditor';
import { TransactionSummary } from '../src/components/TransactionSummary';
import { friendlyDay, formatRange } from '../src/lib/utils';
import type { Category } from '../src/lib/categories';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);
// Sheet portals into document.body, which static rendering never reaches. Mark it so the test can see it was chosen.
const sheets: Array<{ title: string; onOpenChange: (o: boolean) => void }> = [];
vi.mock('../src/ui/Sheet', () => ({
  Sheet: (p: { open: boolean; title: string; onOpenChange: (o: boolean) => void; children: React.ReactNode }) => {
    if (p.open) sheets.push({ title: p.title, onOpenChange: p.onOpenChange });
    return p.open ? React.createElement('div', { 'data-sheet': p.title }, p.children) : null;
  },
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
  it('group header shows the date and a labelled, signed day total styled unlike a row amount', () => {
    const html = render(table());
    expect(html).toContain('Nov 3, 2026');
    expect(html.match(/data-day-total/g)).toHaveLength(1);
    const total = html.match(/<span data-day-total[^>]*>(?:(?!<\/span><\/span>).)*<\/span><\/span>/)?.[0] ?? '';
    expect(total).toContain(en.transactions.dayTotal);
    expect(total).toContain('−Rp63.000');
    expect(total).not.toContain('data-arrow');
    expect(total).not.toMatch(/text-(expense|income)/);
    expect(html).toContain('data-arrow="down"'); // the rows keep sign + arrow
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

  const day = (date: string, i: number) => ({ ...base, id: `d${i}`, date, description: `Item ${i}` });
  const three = [day('2026-11-05', 1), day('2026-11-04', 2), day('2026-11-03', 3)];

  it('with partial edges the first and last group have no total, the middle one keeps it', () => {
    const html = render(table({ transactions: three, partialEdges: true }));
    expect(html.match(/<section/g)).toHaveLength(3);
    expect(html.match(/data-day-total/g)).toHaveLength(1);
    const middle = html.split('<section')[2];
    expect(middle).toContain('data-day-total');
    expect(html.match(/Day total/g)).toHaveLength(1);
    expect(middle).toContain('Day total');
  });

  it('without partial edges every group shows its total', () => {
    expect(render(table({ transactions: three })).match(/data-day-total/g)).toHaveLength(3);
    expect(render(table({ transactions: three, partialEdges: false })).match(/data-day-total/g)).toHaveLength(3);
  });

  it('an empty description falls back to category, then date, in the aria-label', () => {
    expect(render(table({ transactions: [{ ...base, description: '' }] }))).toContain('aria-label="Edit Food"');
    expect(render(table({ transactions: [{ ...base, description: '', categories: null, category_id: null }] }))).toContain('aria-label="Edit Nov 3, 2026"');
    expect(render(table({ transactions: [{ ...base, description: null as unknown as string }] }))).toContain('aria-label="Edit Food"');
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
      const date = html.match(/<button[^>]*id="[^"]*-date"[^>]*>/)?.[0] ?? '';
      expect(date, layout).toMatch(/class="[^"]*\bmin-w-0\b/);
      expect(date, layout).toMatch(/class="[^"]*\bw-full\b/);
    }
  });

  it('narrow sheet dismissal (Escape/backdrop) is ignored while saving, honoured otherwise', () => {
    for (const [saving, expected] of [[true, 0], [false, 1]] as const) {
      sheets.length = 0;
      const onCancel = vi.fn();
      render(h(TransactionEditor, { layout: 'narrow', form, onChange: noop, categories: [food], locale: 'en', saving, selectorDisabled: false, original: base, error: '', onSave: noop, onCancel }));
      sheets[0].onOpenChange(false);
      expect(onCancel, `saving=${saving}`).toHaveBeenCalledTimes(expected);
    }
  });

  it('Cancel is disabled while saving in both layouts, enabled otherwise', () => {
    for (const layout of ['wide', 'narrow'] as const) {
      for (const saving of [true, false]) {
        const html = render(h(TransactionEditor, { layout, form, onChange: noop, categories: [food], locale: 'en', saving, selectorDisabled: false, original: base, error: '', onSave: noop, onCancel: noop }));
        const cancel = html.match(/<button[^>]*>(?:(?!<\/button>).)*Cancel<\/button>/)?.[0] ?? '';
        expect(cancel, `${layout} saving=${saving}`).toContain('Cancel');
        expect(/\sdisabled(=|\s|>)/.test(cancel), `${layout} saving=${saving}`).toBe(saving);
      }
    }
  });

  it('narrow shows the save error inside the sheet', () => {
    const html = render(h(TransactionEditor, {
      layout: 'narrow', form, onChange: noop, categories: [food], locale: 'en', saving: false, selectorDisabled: false, original: base, error: 'Save broke', onSave: noop, onCancel: noop,
    }));
    expect(html).toContain('Save broke');
  });
});

describe('delete confirm', () => {
  type Node = React.ReactElement<{ children?: React.ReactNode; onClick?: () => void; variant?: string; onOpenChange?: (o: boolean) => void; initialFocus?: unknown; ref?: unknown }>;
  const walk = (n: React.ReactNode, out: Node[] = []): Node[] => {
    React.Children.forEach(n, c => { if (React.isValidElement(c)) { out.push(c as Node); walk((c as Node).props.children, out); } });
    return out;
  };
  function setup() {
    const onConfirm = vi.fn(), onCancel = vi.fn();
    const cancelRef = React.createRef<HTMLButtonElement>();
    const root = DeleteConfirm({ open: true, description: 'Lunch', amount: '1.00', kind: 'expense', title: 'T', message: 'M', deleteLabel: 'Delete', cancelLabel: 'Cancel', cancelRef, onConfirm, onCancel }) as Node;
    const keys = walk(root.props.children).filter(e => e.props.onClick);
    return { onConfirm, onCancel, cancelRef, root, danger: keys.find(k => k.props.variant === 'danger')!, cancel: keys.find(k => k.props.variant !== 'danger')! };
  }

  it('only the danger Key confirms; Cancel, Escape and backdrop never do', () => {
    const s = setup();
    s.cancel.props.onClick!();
    s.root.props.onOpenChange!(false);
    expect(s.onConfirm).not.toHaveBeenCalled();
    expect(s.onCancel).toHaveBeenCalledTimes(2);
    s.danger.props.onClick!();
    expect(s.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('initial focus goes to Cancel, not the danger key', () => {
    const s = setup();
    expect(s.root.props.initialFocus).toBe(s.cancelRef);
    expect(s.cancel.props.ref).toBe(s.cancelRef);
    expect(s.danger.props.ref).toBeUndefined();
  });
});

describe('summary chips, range chip and day headings', () => {
  const flat = (x: string) => x.replace(/[   ]/g, ' ');
  const totals = { income: '5000000.00', expense: '1250000.00', net: '3750000.00' };
  const summary = (props: Partial<React.ComponentProps<typeof TransactionSummary>> = {}, locale: 'en' | 'id' = 'en') =>
    render(h(TransactionSummary, { summary: totals, from: '2026-11-01', to: '2026-11-30', presetLabel: 'This Month', filters: [], ...props }), locale);

  it('income, expense and net are chips with arrow + sign + label, never colour alone', () => {
    const html = summary();
    expect(html.match(/class="chip /g)).toHaveLength(4);
    expect(html).toContain('data-arrow="up"');
    expect(html).toContain('data-arrow="down"');
    expect(html).toContain('+Rp5.000.000');
    expect(html).toContain('−Rp1.250.000');
    expect(html).toContain('+Rp3.750.000');
    for (const label of ['Income', 'Expense', 'Net result']) expect(html).toContain(label);
  });
  it('a negative net shows a minus and a down arrow', () => {
    const html = summary({ summary: { income: '0.00', expense: '90000.00', net: '-90000.00' } });
    expect(html).toContain('−Rp90.000');
    expect(html.match(/data-arrow="down"/g)?.length).toBe(2);
  });
  it('the selected range is a chip with the preset name, locale formatted', () => {
    expect(summary()).toContain('This Month');
    expect(flat(summary())).toContain('Nov 1 – 30, 2026');
    const idHtml = summary({ presetLabel: 'Bulan Ini' }, 'id');
    expect(idHtml).toContain('Bulan Ini');
    expect(flat(idHtml)).toContain('1–30 Nov 2026');
    expect(idHtml).toContain('Pemasukan');
    expect(idHtml).toContain('Selisih bersih');
  });
  it('removable filters are labelled 44px keys in the same group', () => {
    const html = summary({ filters: [{ key: 'type', label: 'Expense', onRemove: noop }] });
    expect(html).toContain('aria-label="Remove filter: Expense"');
    expect(html).toContain('min-h-11');
  });
  it('without totals only the range chip shows', () => {
    const html = summary({ summary: null });
    expect(html.match(/class="chip /g)).toHaveLength(1);
  });
  it('formatRange and friendlyDay', () => {
    expect(formatRange('2026-11-05', '2026-11-05', 'en')).toBe('Nov 5, 2026');
    expect(flat(formatRange('2026-11-05', '2026-12-02', 'en'))).toBe('Nov 5 – Dec 2, 2026');
    expect(friendlyDay('2026-12-03', 'en', '2026-12-03')).toEqual({ text: 'Thu, Dec 3', relative: 'today' });
    expect(friendlyDay('2026-12-02', 'en', '2026-12-03').relative).toBe('yesterday');
    expect(friendlyDay('2026-11-03', 'id', '2026-12-03')).toEqual({ text: 'Sel, 3 Nov', relative: undefined });
    expect(friendlyDay('2025-12-31', 'en', '2026-01-01')).toEqual({ text: 'Wed, Dec 31, 2025', relative: 'yesterday' });
  });
  it('day headings say Today / Yesterday (translated) and a friendly weekday date otherwise', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T05:00:00Z'));
    try {
      const rows = [{ ...base, id: 'a', date: '2026-12-03' }, { ...base, id: 'b', date: '2026-12-02' }, { ...base, id: 'c', date: '2026-11-03' }];
      const en_ = render(table({ transactions: rows }));
      expect(en_).toContain('Today');
      expect(en_).toContain('Thu, Dec 3');
      expect(en_).toContain('Yesterday');
      expect(en_).toContain('Tue, Nov 3');
      const id_ = render(table({ transactions: rows }), 'id');
      expect(id_).toContain('Hari ini');
      expect(id_).toContain('Kemarin');
    } finally { vi.useRealTimers(); }
  });
});
