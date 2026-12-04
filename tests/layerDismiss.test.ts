import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = (p: string) => readFileSync(`src/${p}`, 'utf8');

// Guard: outside press / Escape closes only the topmost layer (found with a real browser).
describe('nested layers dismiss one at a time', () => {
  it('Sheet paints its own scrim when opened over another Sheet', () => {
    const sheet = src('ui/Sheet.tsx');
    const css = src('styles/components.css');
    expect(sheet).toContain('<Dialog.Backdrop forceRender');
    expect(sheet).toContain('data-nested');
    expect(css).toMatch(/\.sheet-backdrop\[data-nested\]\s*\{\s*z-index:\s*53/);
    expect(css).toMatch(/\.sheet-popup\[data-nested\]\s*\{\s*z-index:\s*54/);
  });
  it('DatePicker popover is modal and its portal stacks above the Sheet scrim', () => {
    const dp = src('ui/DatePicker.tsx');
    expect(dp).toContain('<Popover.Root modal');
    expect(dp).toContain('<Popover.Portal className="relative z-60">');
  });
  it('Select popup portal stacks above the Sheet scrim', () => {
    expect(src('ui/Select.tsx')).toContain('<Base.Portal className="relative z-60">');
  });
});
