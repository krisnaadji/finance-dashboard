import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { nextTheme, parseTheme, resolveTheme, restoreTheme, themeInitScript, THEMES } from '../src/lib/theme';
import { ThemeGuard } from '../src/components/ThemeGuard';
import { usePeriodValue } from '../src/components/PeriodControl';
import { formatDate, formatLongDay, formatRange, friendlyDay, plainSpaces } from '../src/lib/utils';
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

// Regression: "changing the language switches the theme". The language switch is a full page load; the page's
// server HTML differed from the client render (Node vs browser ICU spaces in a date range, and the URL-restored
// period read during the first render), React discarded the document on hydration and cleared <html data-theme>.
describe('theme survives a full reload (language switch)', () => {
  const root = (attr: string | null) => { const a: Record<string, string> = attr ? { 'data-theme': attr } : {}; return { getAttribute: (k: string) => a[k] ?? null, setAttribute: (k: string, v: string) => { a[k] = v; }, a }; };
  it('restoreTheme puts a saved light/dark choice back when <html> lost it', () => {
    for (const saved of ['dark', 'light']) {
      const r = root(null);
      expect(restoreTheme(() => saved, r)).toBe(true);
      expect(r.a['data-theme']).toBe(saved);
    }
  });
  it('restoreTheme leaves system, junk, a correct attribute and blocked storage alone', () => {
    expect(restoreTheme(() => 'system', root(null))).toBe(false);
    expect(restoreTheme(() => 'junk', root(null))).toBe(false);
    expect(restoreTheme(() => null, root(null))).toBe(false);
    expect(restoreTheme(() => 'dark', root('dark'))).toBe(false);
    expect(restoreTheme(() => { throw new Error('blocked'); }, root(null))).toBe(false);
  });
  it('the guard is mounted in the root layout and renders nothing', () => {
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toContain('<ThemeGuard />');
    expect(renderToStaticMarkup(React.createElement(ThemeGuard))).toBe('');
  });
  it('every locale-formatted date uses plain spaces (Node ICU puts thin spaces around the range dash, Chrome does not)', () => {
    const odd = /[   ]/;
    expect(plainSpaces('Dec 1 – 3, 2026')).toBe('Dec 1 – 3, 2026');
    for (const locale of ['en', 'id', 'en-GB']) {
      for (const out of [formatRange('2026-08-01', '2026-12-03', locale), formatRange('2026-12-01', '2026-12-03', locale), formatLongDay('2026-12-03', locale), formatDate('2026-12-03', locale), friendlyDay('2026-12-03', locale, '2027-01-01').text]) {
        expect(out, `${locale}: ${out}`).not.toMatch(odd);
      }
    }
  });
  it('the first render never reads the URL: a restored ?period=custom applies only after mount', () => {
    vi.stubGlobal('window', { location: { search: '?period=custom&from=2026-08-01&to=2026-12-03' } });
    try {
      function Probe() { const [p] = usePeriodValue(); return React.createElement('i', { 'data-mode': p.mode, 'data-from': p.from }); }
      const html = renderToStaticMarkup(React.createElement(Probe));
      expect(html).toContain('data-mode="this_month"');
      expect(html).not.toContain('2026-08-01');
    } finally { vi.unstubAllGlobals(); vi.stubGlobal('React', React); }
  });
  it('no page seeds render state from window.location (that is what broke hydration)', () => {
    for (const f of ['src/app/[locale]/(protected)/dashboard/page.tsx', 'src/app/[locale]/(protected)/transactions/page.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/createInitialPeriodValue\(new Date\(\), true\)/);
      expect(src, f).not.toMatch(/useState\([^)]*(initialQuery|window\.location)/);
    }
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
    expect(render()).toContain('md:min-h-5');
  });
});
