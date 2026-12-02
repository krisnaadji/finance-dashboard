import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '../src/components/shell/AppShell';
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

describe('folded layout is md-scoped', () => {
  it('does not centre nav items below md', () => {
    const html = render(React.createElement(NavItems, { variant: 'sidebar', folded: true }));
    expect(html).toContain('md:justify-center');
    expect(html).not.toMatch(/(^|[\s"])justify-center/);
  });
});
