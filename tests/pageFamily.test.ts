import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { CategoryList } from '../src/components/categories/CategoryList';
import { PageShell, PageGrid } from '../src/ui/PageShell';
import { Section } from '../src/components/dashboard/Section';
import en from '../messages/en.json';

vi.stubGlobal('React', React);
const PAGES = ['dashboard', 'transactions', 'accounts', 'categories'].map((n) => [n, readFileSync(`src/app/[locale]/(protected)/${n}/page.tsx`, 'utf8')] as const);
const h = React.createElement;
const render = (el: React.ReactElement) => renderToStaticMarkup(h(NextIntlClientProvider, { locale: 'en', messages: en, children: el }));

describe('the four pages are one family', () => {
  it.each(PAGES)('%s uses the shared PageShell container and PageHeader', (_name, src) => {
    expect(src).toContain('<PageShell');
    expect(src).toContain('<PageHeader');
    expect(src).not.toMatch(/max-w-(3xl|4xl|5xl|6xl)/); // the width lives in PageShell only
  });
  it('accounts and categories build their panels with the dashboard Section and PageGrid', () => {
    for (const name of ['accounts', 'categories']) {
      const src = PAGES.find(([n]) => n === name)![1] + readFileSync(name === 'accounts' ? 'src/components/accounts/AccountList.tsx' : 'src/components/categories/CategoryList.tsx', 'utf8');
      expect(src, name).toContain('<Section');
      expect(src, name).toContain('<PageGrid');
      expect(src, name).not.toContain('<Panel'); // no ad-hoc panels beside Section
    }
  });
  it('PageShell is centred at 72rem and PageGrid uses the dashboard gaps', () => {
    const shell = render(h(PageShell, null, 'x'));
    expect(shell).toContain('mx-auto');
    expect(shell).toContain('max-w-6xl');
    expect(render(h(PageGrid, null, 'x'))).toContain('gap-4 md:gap-5');
  });
  it('a categories section has the exact panel, heading and padding classes of a dashboard Section', () => {
    const dash = render(h(Section, { id: 'd', title: 'T', skeleton: null, children: () => 'x' }));
    const cats = render(h(CategoryList, { cats: [], budgets: [], summary: null, owner: false, locale: 'en', loading: false, error: '', onRetry: () => {}, onEdit: () => {}, onRemove: () => {} }));
    const panel = dash.match(/class="(panel [^"]*)"/)![1];
    expect(cats).toContain(panel);
    expect(cats).toContain('text-base font-semibold tracking-tight');
    expect(cats.match(/<section/g)).toHaveLength(2);
  });
  it('categories: income and expense columns are equal width and stretch to the same height', () => {
    const cats = render(h(CategoryList, { cats: [], budgets: [], summary: null, owner: false, locale: 'en', loading: false, error: '', onRetry: () => {}, onEdit: () => {}, onRemove: () => {} }));
    expect(cats).toContain('md:grid-cols-2');
    expect(cats).toContain('items-stretch');
  });
});
