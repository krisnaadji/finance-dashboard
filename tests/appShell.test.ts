import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AppShell, closesDrawer } from '../src/components/shell/AppShell';
import { NavItems } from '../src/components/shell/NavItems';
import { SalaryCycleView } from '../src/components/shell/SalaryCycleCard';
import { classifyPeriod, toCycleState, type CycleState } from '../src/lib/use-salary-cycle';
import en from '../messages/en.json';

vi.stubGlobal('React', React);
vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard', useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock('../src/lib/supabase-browser', () => ({ createClient: () => ({ auth: { signOut: async () => {} } }) }));

const render = (el: React.ReactElement) =>
  renderToStaticMarkup(React.createElement(NextIntlClientProvider, { locale: 'en', messages: en, children: el }));

describe('AppShell closed state', () => {
  it('is a plain sidebar: no dialog semantics, nothing inert, no backdrop', () => {
    const html = render(React.createElement(AppShell, { initialFolded: false, children: 'x' }));
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('aria-modal');
    expect(html).not.toContain('inert');
    expect(html).not.toContain('shell-backdrop');
  });
});

describe('sidebar footer is compact on desktop and keeps 44px targets on phone', () => {
  const html = render(React.createElement(AppShell, { initialFolded: false, children: 'x' }));
  const group = (label: string) => html.match(new RegExp(`<div role="group" aria-label="${label}"[^>]*>(?:(?!</div>).)*</div>`))?.[0] ?? '';
  it('language and theme segmented controls use the small desktop keys (20px items in a 24px control, 11px text)', () => {
    for (const label of ['Language', 'Theme']) {
      const g = group(label);
      expect(g, label).toContain('md:p-0.5');
      expect(g, label).toContain('md:min-h-5');
      expect(g, label).toContain('min-h-11'); // phone
    }
    expect(group('Language')).toContain('md:text-[0.6875rem]');
  });
  it('footer rows are 28px on desktop (fold, language, theme, sign out)', () => {
    expect(html.match(/md:min-h-7/g)!.length).toBeGreaterThanOrEqual(4);
  });
  it('the folded-rail theme button is only shown when folded (fold-only) and keeps its label', () => {
    expect(html).toContain('fold-only');
    expect(html).toContain('aria-label="Theme: System. Switch to Light"');
  });
});

describe('Escape in the drawer', () => {
  // closest() stand-in: is the event target inside an element with role="listbox"?
  const target = (inList: boolean) => ({ closest: (sel: string) => (inList && sel === '[role="listbox"]' ? {} : null) }) as unknown as EventTarget;
  it('closes the drawer, but only the list when focus is in an open list', () => {
    expect(closesDrawer({ key: 'Escape', target: target(false) })).toBe(true);
    expect(closesDrawer({ key: 'Escape', target: target(true) })).toBe(false);
    expect(closesDrawer({ key: 'Enter', target: target(false) })).toBe(false);
  });
});

describe('no native selects', () => {
  // Every dropdown is src/ui/Select (Base UI listbox), so Escape and styling behave the same everywhere.
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : /\.tsx$/.test(e.name) ? [join(d, e.name)] : []);
  it('src has no <select>, <option> or <optgroup> elements', () => {
    for (const f of walk('src')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/<(select|option|optgroup)\b/);
  });
});

describe('folded layout is md-scoped', () => {
  it('does not centre nav items below md', () => {
    const html = render(React.createElement(NavItems, { variant: 'sidebar', folded: true }));
    expect(html).toContain('md:justify-center');
    expect(html).not.toMatch(/(^|[\s"])justify-center/);
  });
});

describe('salary cycle card states', () => {
  const view = (cycle: CycleState | undefined) => render(React.createElement(SalaryCycleView, { cycle }));
  it('data: shows title, day, progress and next salary', () => {
    const html = view({ status: 'ready', day: 12, total: 30, nextSalary: '2026-12-25' });
    expect(html).toContain('Salary cycle');
    expect(html).toContain('Day 12 / 30');
    expect(html).toContain('Next salary around');
  });
  it('empty: same card, calm line, no progress', () => {
    const html = view({ status: 'empty' });
    expect(html).toContain('Salary cycle');
    expect(html).toContain('No cycle yet');
    expect(html).not.toContain('track');
  });
  it('failure: same card, not an error shout (no alert role)', () => {
    const html = view({ status: 'error' });
    expect(html).toContain('Salary cycle');
    expect(html).toContain('Can&#x27;t load right now');
    expect(html).not.toContain('role="alert"');
  });
  it('loading: a skeleton that folds away with the rail', () => {
    const html = view(undefined);
    expect(html).toContain('skeleton');
    expect(html).toContain('fold-hide');
  });
  it('empty and failure cards are hidden only by the fold', () => {
    for (const s of [{ status: 'empty' }, { status: 'error' }] as const) expect(view(s)).toContain('fold-hide');
  });
  it('classifies /api/period replies: ok, no salary, failures', () => {
    expect(classifyPeriod(true, { ok: true, from: '2026-11-25', to: '2026-12-03' })).toEqual({ from: '2026-11-25', to: '2026-12-03' });
    expect(classifyPeriod(false, { ok: false, reason: 'salary_not_found' })).toBe('empty');
    expect(classifyPeriod(false, { ok: false, reason: 'query_failed' })).toBe('error');
    expect(classifyPeriod(false, null)).toBe('error');
    expect(classifyPeriod(true, { ok: true })).toBe('error');
  });
  it('a cycle that does not contain today degrades to empty, never to nothing', () => {
    expect(toCycleState({ from: '2026-01-25', to: '2026-02-24' }, '2026-12-03')).toEqual({ status: 'empty' });
    expect(toCycleState('error', '2026-12-03')).toEqual({ status: 'error' });
    expect(toCycleState({ from: '2026-11-25', to: '2026-12-03' }, '2026-12-03')).toMatchObject({ status: 'ready', day: 9 });
  });
});
