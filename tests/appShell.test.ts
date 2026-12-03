import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AppShell, closesDrawer } from '../src/components/shell/AppShell';
import { NavItems } from '../src/components/shell/NavItems';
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
