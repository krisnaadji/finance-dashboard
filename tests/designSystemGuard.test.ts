import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Paths migrated to the Keycap design system. Later tasks append here.
export const MIGRATED = [
  'src/ui',
  'src/components/shell',
  'src/components/AccountSwitcher.tsx',
  'src/components/LanguageSwitcher.tsx',
  'src/components/SignOutButton.tsx',
  'src/components/dashboard',
  'src/app/[locale]/(protected)/dashboard',
  'src/components/AddTransactionModal.tsx',
  'src/components/PeriodControl.tsx',
  'src/components/CategorySelector.tsx',
  'src/components/TransactionTable.tsx',
  'src/components/TransactionEditor.tsx',
  'src/app/[locale]/(protected)/transactions',
  'src/lib/use-is-narrow.ts',
  'src/lib/category-tone.ts',
  'src/components/PageState.tsx',
  'src/components/LinkCodeModal.tsx',
  'src/components/accounts',
  'src/components/categories',
  'src/components/auth',
  'src/app/[locale]/(protected)/accounts',
  'src/app/[locale]/(protected)/categories',
  'src/app/[locale]/login',
  'src/app/[locale]/invite',
];

const FORBIDDEN: Array<[string, RegExp]> = [
  ['hex colour', /#[0-9a-fA-F]{3,8}\b/],
  ['rgb(a)', /rgba?\(/],
  ['arbitrary shadow', /shadow-\[/],
  ['gradient', /linear-gradient/],
  ['backdrop-filter', /backdrop-filter/],
];

function files(p: string): string[] {
  if (statSync(p).isFile()) return /\.tsx?$/.test(p) ? [p] : [];
  return readdirSync(p).flatMap((n) => files(join(p, n)));
}

describe('design system raw-value guard', () => {
  for (const dir of MIGRATED) {
    for (const f of files(dir)) {
      it(`${f} has no raw design values`, () => {
        const src = readFileSync(f, 'utf8');
        for (const [name, re] of FORBIDDEN) expect(src, name).not.toMatch(re);
      });
    }
  }
  it('scans at least one file', () => {
    expect(MIGRATED.flatMap(files).length).toBeGreaterThan(0);
  });
});
