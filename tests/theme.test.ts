import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { nextTheme, parseTheme, resolveTheme, themeInitScript, THEMES } from '../src/lib/theme';
import { ThemeSwitcher } from '../src/components/shell/ThemeSwitcher';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);
const render = (locale: 'en' | 'id' = 'en') =>
  renderToStaticMarkup(React.createElement(NextIntlClientProvider, { locale, messages: locale === 'id' ? id : en, children: React.createElement(ThemeSwitcher) }));

describe('theme preference', () => {
  it('parses anything unknown as system', () => {
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('light')).toBe('light');
    for (const bad of [null, undefined, '', 'system', 'blue', 1]) expect(parseTheme(bad)).toBe('system');
  });
  it('resolves system from the OS, explicit choices win', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
  it('the rail button cycles light -> dark -> system -> light', () => {
    expect(THEMES.map(nextTheme)).toEqual(['dark', 'system', 'light']);
  });
});

describe('init script (runs before paint)', () => {
  const run = (stored: string | null | 'throws') => {
    const attrs: Record<string, string> = {};
    const storage = { getItem: () => { if (stored === 'throws') throw new Error('blocked'); return stored; } };
    const doc = { documentElement: { setAttribute: (k: string, v: string) => { attrs[k] = v; } } };
    new Function('localStorage', 'document', themeInitScript)(storage, doc);
    return attrs;
  };
  it('sets data-theme for a stored light/dark choice', () => {
    expect(run('dark')).toEqual({ 'data-theme': 'dark' });
    expect(run('light')).toEqual({ 'data-theme': 'light' });
  });
  it('leaves the attribute off for system, junk, nothing stored, or blocked storage (never throws)', () => {
    for (const v of ['system', 'junk', null, 'throws'] as const) expect(run(v)).toEqual({});
  });
  it('is wired into the root layout head with suppressHydrationWarning on <html> only', () => {
    const layout = readFileSync('src/app/layout.tsx', 'utf8');
    expect(layout).toContain('<html suppressHydrationWarning>');
    expect(layout).toContain('themeInitScript');
    expect(layout.match(/suppressHydrationWarning/g)).toHaveLength(2); // the comment and the attribute
    expect(layout).toContain("colorScheme: 'light dark'");
  });
});

describe('ThemeSwitcher', () => {
  it('renders a labelled Light / Dark / System group and a folded-rail cycle button', () => {
    const html = render();
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Theme"');
    for (const label of ['Light', 'Dark', 'System']) expect(html).toContain(label);
    expect(html.match(/aria-pressed/g)).toHaveLength(3);
    expect(html).toContain('aria-pressed="true"'); // system on the server
    expect(html).toContain('fold-hide'); // the row folds away
    expect(html).toContain('fold-only'); // the icon button replaces it on the folded rail
    expect(html).toContain('aria-label="Theme: System. Switch to Light"');
  });
  it('is translated', () => {
    const html = render('id');
    for (const label of ['Terang', 'Gelap', 'Sistem']) expect(html).toContain(label);
    expect(html).toContain('aria-label="Tema: Sistem. Ganti ke Terang"');
  });
  it('phone targets are 44px, desktop is compact', () => {
    expect(render()).toContain('min-h-11');
    expect(render()).toContain('md:min-h-6');
  });
});
