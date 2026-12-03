import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from './helpers/contrast'

const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8')
const token = (name: string): string => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`))
  if (!m) throw new Error(`token --${name} missing`)
  return m[1]
}

describe('keycap tokens contrast', () => {
  it.each([
    ['text-muted', 'ground'],
    ['text-muted', 'panel'],
    ['text-muted', 'well'],
    ['accent-text', 'panel'],
    ['accent-text', 'accent-soft'],
    ['income', 'panel'],
    ['expense', 'panel'],
  ])('%s on %s >= 4.5', (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['text-muted', 'side'],
    ['text-muted', 'pressed'],
    ['expense', 'side'],
    ['accent-text', 'ground'],
    ['accent-text', 'well'],
    ['accent-text', 'side'],
  ])('%s on %s >= 4.5 (used pair)', (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['well', 'side', 'ground'])('accent focus ring on %s >= 3', (bg) => {
    expect(contrastRatio(token('accent'), token(bg))).toBeGreaterThanOrEqual(3)
  })

  it('field-border on side >= 3', () => {
    expect(contrastRatio(token('field-border'), token('side'))).toBeGreaterThanOrEqual(3)
  })

  it.each([1, 2, 3, 4, 5, 6])('cat-%i on well >= 3', (i) => {
    expect(contrastRatio(token(`cat-${i}`), token('well'))).toBeGreaterThanOrEqual(3)
  })

  it.each(['key-ink', 'expense'])('on-key on %s >= 4.5', (bg) => {
    expect(contrastRatio(token('on-key'), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['well', 'panel'])('field-border on %s >= 3', (bg) => {
    expect(contrastRatio(token('field-border'), token(bg))).toBeGreaterThanOrEqual(3)
  })

  it('has six category colors, each >= 3 on panel (non-text)', () => {
    for (let i = 1; i <= 6; i++) {
      expect(contrastRatio(token(`cat-${i}`), token('panel'))).toBeGreaterThanOrEqual(3)
    }
    expect(css).not.toMatch(/--cat-7:/)
  })

  it('defines edge tokens', () => {
    for (const t of ['edge-1', 'edge-2', 'key-edge-1', 'key-edge-2', 'btn-edge-1', 'btn-edge-2']) token(t)
  })

  it('on-key on accent-text >= 4.5 (selected day key)', () => {
    expect(contrastRatio(token('on-key'), token('accent-text'))).toBeGreaterThanOrEqual(4.5)
  })
})

// ---- Dark theme: every value measured, not guessed ----
const blockOf = (open: string): string => {
  const start = css.indexOf(open)
  if (start < 0) throw new Error(`block ${open} missing`)
  const from = css.indexOf('{', start) + 1
  let depth = 1
  let i = from
  while (depth && i < css.length) { depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0; i++ }
  return css.slice(from, i - 1)
}
const dark = blockOf(':root[data-theme="dark"]')
const darkMedia = blockOf(':root:not([data-theme="light"])')
const lightBlock = blockOf(':root {')
const names = (b: string) => [...b.matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1])
const d = (name: string): string => {
  const m = dark.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})\\s*;`))
  if (!m) throw new Error(`dark token --${name} missing`)
  return m[1]
}
const lum = (hex: string) => contrastRatio(hex, '#000000')

describe('dark tokens', () => {
  it('defines every light token (same names), so nothing falls back to a light value', () => {
    expect(names(dark).sort()).toEqual(names(lightBlock).sort())
  })
  it('the prefers-color-scheme block matches the data-theme="dark" block exactly', () => {
    const norm = (b: string) => b.split('\n').map((l) => l.trim()).filter(Boolean).join('\n')
    expect(norm(darkMedia)).toBe(norm(dark))
  })
  it('is hex only (plus the three alpha percentages)', () => {
    for (const m of dark.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
      if (['inset-a', 'inset-a-strong', 'scrim-a'].includes(m[1])) expect(m[2]).toMatch(/^\d+%$/)
      else expect(m[2], m[1]).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  const surfaces = ['ground', 'side', 'panel', 'well', 'pressed']
  it.each(surfaces)('text on %s >= 4.5', (bg) => expect(contrastRatio(d('text'), d(bg))).toBeGreaterThanOrEqual(4.5))
  it.each(surfaces)('text-muted on %s >= 4.5', (bg) => expect(contrastRatio(d('text-muted'), d(bg))).toBeGreaterThanOrEqual(4.5))
  it.each(surfaces)('accent-text on %s >= 4.5', (bg) => expect(contrastRatio(d('accent-text'), d(bg))).toBeGreaterThanOrEqual(4.5))
  it.each(surfaces)('income on %s >= 4.5', (bg) => expect(contrastRatio(d('income'), d(bg))).toBeGreaterThanOrEqual(4.5))
  it.each(surfaces)('expense on %s >= 4.5', (bg) => expect(contrastRatio(d('expense'), d(bg))).toBeGreaterThanOrEqual(4.5))
  it('accent-text and text on accent-soft >= 4.5', () => {
    expect(contrastRatio(d('accent-text'), d('accent-soft'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(d('text'), d('accent-soft'))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['key-ink', 'expense', 'accent-text'])('on-key on %s >= 4.5 (ink key, danger key, selected day)', (bg) => {
    expect(contrastRatio(d('on-key'), d(bg))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(surfaces)('field-border on %s >= 3', (bg) => expect(contrastRatio(d('field-border'), d(bg))).toBeGreaterThanOrEqual(3))
  it.each(surfaces)('accent focus ring on %s >= 3', (bg) => expect(contrastRatio(d('accent'), d(bg))).toBeGreaterThanOrEqual(3))
  it.each(surfaces)('key-ink (progress fill, icons) on %s >= 3', (bg) => expect(contrastRatio(d('key-ink'), d(bg))).toBeGreaterThanOrEqual(3))
  it.each([1, 2, 3, 4, 5, 6])('cat-%i on well, panel, side and ground >= 3', (i) => {
    for (const bg of ['well', 'panel', 'side', 'ground']) expect(contrastRatio(d(`cat-${i}`), d(bg)), bg).toBeGreaterThanOrEqual(3)
  })
  it('keeps the layering: panel and sidebar lighter than ground, well and pressed darker than the surface they sit on', () => {
    expect(lum(d('panel'))).toBeGreaterThan(lum(d('ground')))
    expect(lum(d('side'))).toBeGreaterThan(lum(d('ground')))
    expect(lum(d('well'))).toBeLessThan(lum(d('side')))
    expect(lum(d('pressed'))).toBeLessThan(lum(d('well')))
  })
  it('the ink key keeps a hard bottom edge darker than its face; panel and key edges stay below their faces', () => {
    expect(lum(d('key-edge-1'))).toBeLessThan(lum(d('key-ink')))
    expect(lum(d('key-edge-2'))).toBeLessThan(lum(d('key-edge-1')))
    expect(lum(d('edge-1'))).toBeLessThan(lum(d('panel')))
    expect(lum(d('btn-edge-1'))).toBeLessThan(lum(d('panel')))
  })
})
