import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { PeriodControl, PeriodKey, createInitialPeriodValue } from '../src/components/PeriodControl';
import { CyclePanel } from '../src/components/dashboard/CyclePanel';
import { TransactionSummary } from '../src/components/TransactionSummary';
import { DateChip, RangeChip, CountChip } from '../src/components/DateChips';
import { EmptyState } from '../src/ui/EmptyState';
import { TransactionTable } from '../src/components/TransactionTable';
import { formatLongDay, formatRange } from '../src/lib/utils';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);
vi.mock('../src/ui/Sheet', () => ({ Sheet: () => null }));
const h = React.createElement;
const render = (el: React.ReactElement, locale: 'en' | 'id' = 'en') =>
  renderToStaticMarkup(h(NextIntlClientProvider, { locale, messages: locale === 'id' ? id : en, timeZone: 'Asia/Jakarta', children: el }));
/** Visible text only: tags and attribute values (data-date, aria values) are not what a user reads. */
const text = (html: string) => html.replace(/<[^>]*>/g, ' ');
const ISO = /\b\d{4}-\d{2}-\d{2}\b/;

const summary = { income: '5000000.00', expense: '1250000.00', net: '3750000.00' };
const period = { ...createInitialPeriodValue(new Date('2026-11-10T05:00:00Z')), mode: 'custom' as const, from: '2026-08-01', to: '2026-12-03' };

describe('no raw ISO date is ever displayed', () => {
  it('formatters produce locale text', () => {
    for (const locale of ['en', 'id']) {
      expect(formatRange('2026-08-01', '2026-12-03', locale)).not.toMatch(ISO);
      expect(formatLongDay('2026-12-03', locale)).not.toMatch(ISO);
    }
    expect(formatLongDay('2026-12-03', 'en')).toBe('Thu, Dec 3, 2026');
    expect(formatLongDay('2026-12-03', 'id')).toContain('3 Des 2026');
  });
  it.each([
    ['period panel + key', () => h('div', null, h(PeriodKey, { value: period, open: false, onToggle: () => {}, controls: 'p' }), h(PeriodControl, { accountId: 'a', value: period, onChange: () => {} }))],
    ['cycle panel, open ended', () => h(CyclePanel, { summary: { ...summary }, from: '2026-08-01', to: '2026-12-03', today: '2026-12-03' })],
    ['cycle panel, with track', () => h(CyclePanel, { summary: { ...summary }, from: '2026-12-01', to: '2026-12-03', end: '2026-12-31', today: '2026-12-03' })],
    ['summary chips', () => h(TransactionSummary, { summary, from: '2026-08-01', to: '2026-12-03', presetLabel: 'Custom', filters: [] })],
    ['chips', () => h('div', null, h(DateChip, { date: '2026-12-03' }), h(RangeChip, { from: '2026-08-01', to: '2026-12-03' }), h(CountChip, null, '7'))],
  ])('%s', (_name, make) => {
    for (const locale of ['en', 'id'] as const) expect(text(render(make(), locale)), locale).not.toMatch(ISO);
  });
  it('the period panel no longer repeats the range as text; the key shows it once, formatted', () => {
    const html = render(h(PeriodKey, { value: period, open: false, onToggle: () => {}, controls: 'p' }));
    expect(html.replace(/[   ]/g, ' ')).toContain('Aug 1 – Dec 3, 2026');
    expect(text(render(h(PeriodControl, { accountId: 'a', value: period, onChange: () => {} })))).not.toMatch(/\bto\b|s\/d/); // no "{from} to {to}" line
  });
});

describe('empty states', () => {
  const table = (p: Partial<React.ComponentProps<typeof TransactionTable>>) => h(TransactionTable, { transactions: [], onDelete: () => {}, onUpdate: () => {}, ...p });
  it('unfiltered: icon, headline, hint and a primary Add key', () => {
    const html = render(table({ onAdd: () => {} }));
    expect(html).toContain('data-empty="empty"');
    expect(html).toContain('class="inset');
    expect(html).toContain(en.transactions.empty);
    expect(html).toContain(en.transactions.emptyHint);
    expect(html).toContain('key-ink font-semibold');
    expect(html).toContain(en.hierarchy.addTransaction);
  });
  it('filtered: no-matches headline and Clear filters, no Add', () => {
    const html = render(table({ filtered: true, onClearFilters: () => {}, onAdd: () => {} }));
    expect(html).toContain('data-empty="filtered"');
    expect(html).toContain('No matches for these filters');
    expect(html).toContain(en.transactions.clearFilters);
    expect(html).not.toContain('key-ink font-semibold'); // no primary action
    expect(render(table({ filtered: true, onClearFilters: () => {} }), 'id')).toContain(id.transactions.emptyFilteredHint);
  });
  it('EmptyState is a labelled well with a decorative icon', () => {
    const html = render(h(EmptyState, { icon: 'search', title: 'T', hint: 'H', action: h('button', null, 'A') }));
    expect(html).toContain('<h2');
    expect(html).toContain('aria-hidden');
  });
});
