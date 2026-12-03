import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN: Array<[string, RegExp]> = [
  ['hex colour', /#[0-9a-fA-F]{3,8}\b/],
  ['rgb(a)', /rgba?\(/],
  ['arbitrary shadow', /shadow-\[/],
  ['gradient', /linear-gradient/],
  ['backdrop-filter', /backdrop-filter/],
  ['tailwind palette class', /\b(bg|text|border|ring|outline|fill|stroke|divide|from|to|via|shadow|accent|caret|decoration|placeholder)-(white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(-\d{2,3})?(\/\d+)?\b/],
];

const STYLES = join('src', 'styles');
// Every ts/tsx under src/ except src/styles (tokens live there).
function files(p: string): string[] {
  if (statSync(p).isFile()) return /\.tsx?$/.test(p) ? [p] : [];
  if (p === STYLES) return [];
  return readdirSync(p).flatMap((n) => files(join(p, n)));
}

const SRC_FILES = files('src');

describe('design system raw-value guard', () => {
  for (const f of SRC_FILES) {
    it(`${f} has no raw design values`, () => {
      const src = readFileSync(f, 'utf8');
      for (const [name, re] of FORBIDDEN) expect(src, name).not.toMatch(re);
    });
  }
  it('scans the whole of src', () => {
    expect(SRC_FILES.length).toBeGreaterThan(50);
    expect(SRC_FILES).toContain(join('src', 'ui', 'Key.tsx'));
    expect(SRC_FILES.some((f) => f.startsWith(STYLES))).toBe(false);
  });
  it('detects a raw value (negative self-test)', () => {
    for (const bad of ['text-[#fff]', 'rgba(0,0,0,.5)', 'shadow-[0_0_4px_red]', 'linear-gradient(red,blue)', 'backdrop-filter: blur(4px)', 'text-red-400', 'bg-white/10', 'border-slate-200', 'hover:text-black'])
      expect(FORBIDDEN.some(([, re]) => re.test(bad)), bad).toBe(true);
  });
});

describe('no native date input', () => {
  // Every date field is src/ui/DatePicker.
  for (const f of SRC_FILES) {
    it(`${f} has no type=date input`, () => {
      expect(readFileSync(f, 'utf8')).not.toMatch(/type\s*[=:]\s*\{?\s*['"]date['"]/);
    });
  }
  it('detects a native date input (negative self-test)', () => {
    for (const bad of ['<input type="date" />', "<Input type='date'", "{ type: 'date' }"]) expect(/type\s*[=:]\s*\{?\s*['"]date['"]/.test(bad), bad).toBe(true);
  });
});

describe('css files use token variables only', () => {
  for (const f of ['src/app/globals.css', 'src/styles/components.css']) {
    it(`${f} has no raw colour literals`, () => {
      const css = readFileSync(f, 'utf8');
      expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(css).not.toMatch(/rgba?\(/);
    });
  }
});

describe('motion rules in components.css', () => {
  const css = readFileSync('src/styles/components.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  function reducedMotionBlocks(): string {
    return [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{/g)]
      .map((m) => {
        let depth = 1;
        let i = m.index! + m[0].length;
        while (depth && i < css.length) {
          depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
          i++;
        }
        return css.slice(m.index!, i);
      })
      .join('\n');
  }

  it('never transitions all', () => {
    expect(css).not.toMatch(/transition(-property)?\s*:\s*[^;]*\ball\b/);
  });

  it('has no will-change', () => {
    expect(css).not.toMatch(/will-change/);
  });

  it('every animated selector has a reduced-motion override', () => {
    const reduced = reducedMotionBlocks();
    let outside = css;
    for (const block of reduced.split('\n@media')) outside = outside.replace(block.startsWith('@media') ? block : `@media${block}`, '');
    const rules = [...outside.matchAll(/([^{}]+)\{([^{}]*\banimation\s*:[^{}]*)\}/g)];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, selector] of rules) {
      for (const sel of selector.trim().split(',').map((s) => s.trim())) {
        expect(reduced, `${sel} needs a reduced-motion override`).toContain(sel);
      }
    }
  });

  it('hover styling sits behind (hover: hover)', () => {
    const noHover = css.replace(/@media \(hover: hover\)\s*\{[\s\S]*?\n\}/g, '');
    expect(noHover).not.toMatch(/:hover/);
  });
});
