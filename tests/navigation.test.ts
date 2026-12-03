import { describe, expect, it } from 'vitest';
import { NAV_ITEMS, isActivePath } from '../src/lib/navigation';
import { FOLDED_COOKIE, parseFolded } from '../src/lib/sidebar-state';

describe('isActivePath', () => {
  it('strips the locale prefix', () => {
    expect(isActivePath('/en/transactions', '/transactions')).toBe(true);
    expect(isActivePath('/id/dashboard', '/dashboard')).toBe(true);
    expect(isActivePath('/dashboard', '/dashboard')).toBe(true);
  });
  it('matches whole segments only', () => {
    expect(isActivePath('/dashboard-x', '/dashboard')).toBe(false);
    expect(isActivePath('/en/dashboard/sub', '/dashboard')).toBe(true);
  });
});

describe('sidebar state', () => {
  it('parses the folded cookie', () => {
    expect(FOLDED_COOKIE).toBe('sidebar_folded');
    expect(parseFolded('1')).toBe(true);
    expect(parseFolded('abc')).toBe(false);
    expect(parseFolded('0')).toBe(false);
    expect(parseFolded(undefined)).toBe(false);
  });
});

describe('NAV_ITEMS', () => {
  it('has four routes with icon paths', () => {
    expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/dashboard', '/transactions', '/accounts', '/categories']);
    for (const i of NAV_ITEMS) expect(i.icon.length).toBeGreaterThan(0);
  });
});
