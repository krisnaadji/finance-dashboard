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
})
