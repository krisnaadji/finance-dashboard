import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (p: string) => readFileSync(`src/${p}`, 'utf8');

// Guard: the phone drawer's Theme control must shrink to the 224px drawer content width (found at 320-390px).
describe('drawer theme segmented control fits 320px', () => {
  const theme = src('components/shell/ThemeSwitcher.tsx');
  it('lets each key shrink below its content and stacks icon over label on phone', () => {
    expect(theme).toMatch(/itemClassName="[^"]*max-md:min-w-0[^"]*max-md:flex-1/);
    expect(theme).toContain('max-md:flex-col');
  });
  it('keeps 44px phone targets', () => {
    expect(theme).toMatch(/itemClassName="min-h-11 /);
  });
});
