import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { addMonths, clampDay, daysInMonth, isDisabledDay, monthGrid, navigate, weekday, weekdayNames } from '../src/lib/calendar';
import { CalendarPanel, DatePicker } from '../src/ui/DatePicker';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);
const h = React.createElement;
const render = (el: React.ReactElement, locale: 'en' | 'id' = 'en') =>
  renderToStaticMarkup(h(NextIntlClientProvider, { locale, messages: locale === 'id' ? id : en, children: el }));

describe('calendar math', () => {
  it('month lengths including leap years', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
  it('weekday', () => {
    expect(weekday('2026-12-03')).toBe(4); // Thursday
    expect(weekday('2023-01-01')).toBe(0);
  });
  it('week start: Monday grid begins on a Monday, Sunday grid on a Sunday', () => {
    const mon = monthGrid(2026, 12, 1);
    const sun = monthGrid(2026, 12, 0);
    expect(weekday(mon[0][0].date)).toBe(1);
    expect(weekday(sun[0][0].date)).toBe(0);
    expect(mon.every((r) => r.length === 7)).toBe(true);
  });
  it('grid covers the whole month and flags outside days', () => {
    const g = monthGrid(2026, 12, 1); // Dec 1 is a Tuesday
    expect(g[0][0]).toEqual({ date: '2026-11-30', inMonth: false });
    expect(g[0][1]).toEqual({ date: '2026-12-01', inMonth: true });
    expect(g.flat().filter((c) => c.inMonth)).toHaveLength(31);
    expect(g).toHaveLength(5);
    expect(monthGrid(2026, 8, 1)).toHaveLength(6); // Aug 1 2026 is a Saturday: 5 lead + 31 = 36 -> 6 rows
    expect(monthGrid(2027, 2, 1)).toHaveLength(4); // Feb 2027 starts Monday: exactly 4 weeks
  });
  it('February in a leap year has 29 in-month days', () => {
    expect(monthGrid(2028, 2, 1).flat().filter((c) => c.inMonth)).toHaveLength(29);
  });
  it('addMonths clamps the day and crosses years', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(addMonths('2026-03-31', -12)).toBe('2025-03-31');
  });
  it('weekday names follow the locale and the week start', () => {
    expect(weekdayNames('en', 1)[0]).toBe('Mon');
    expect(weekdayNames('en', 0)[0]).toBe('Sun');
    expect(weekdayNames('id', 1)[0]).toBe('Sen');
    expect(weekdayNames('id', 1)).toHaveLength(7);
  });
});

describe('keyboard navigation', () => {
  const d = '2026-12-03'; // Thursday
  it('arrows move a day / a week', () => {
    expect(navigate(d, 'ArrowLeft')).toBe('2026-12-02');
    expect(navigate(d, 'ArrowRight')).toBe('2026-12-04');
    expect(navigate(d, 'ArrowUp')).toBe('2026-11-26');
    expect(navigate(d, 'ArrowDown')).toBe('2026-12-10');
  });
  it('PageUp / PageDown move a month, clamped to the month length', () => {
    expect(navigate('2026-03-31', 'PageUp')).toBe('2026-02-28');
    expect(navigate(d, 'PageDown')).toBe('2027-01-03');
  });
  it('Home / End go to the week edges', () => {
    expect(navigate(d, 'Home', 1)).toBe('2026-11-30');
    expect(navigate(d, 'End', 1)).toBe('2026-12-06');
    expect(navigate(d, 'Home', 0)).toBe('2026-11-29');
  });
  it('other keys are ignored', () => {
    expect(navigate(d, 'Enter')).toBeNull();
    expect(navigate(d, 'a')).toBeNull();
  });
  it('never leaves min..max', () => {
    expect(navigate(d, 'ArrowLeft', 1, '2026-12-03')).toBe('2026-12-03');
    expect(navigate(d, 'ArrowDown', 1, undefined, '2026-12-05')).toBe('2026-12-05');
  });
});

describe('min / max disabling', () => {
  it('isDisabledDay and clampDay', () => {
    expect(isDisabledDay('2026-12-01', '2026-12-02')).toBe(true);
    expect(isDisabledDay('2026-12-02', '2026-12-02', '2026-12-04')).toBe(false);
    expect(isDisabledDay('2026-12-05', undefined, '2026-12-04')).toBe(true);
    expect(clampDay('2026-12-09', '2026-12-02', '2026-12-04')).toBe('2026-12-04');
  });
  it('the panel disables out-of-range days and the month keys when no other month is reachable', () => {
    const html = render(h(CalendarPanel, { value: '2026-12-10', min: '2026-12-05', max: '2026-12-20', onSelect: () => {}, cursorRef: { current: null } }));
    const cell = (date: string) => html.match(new RegExp(`<button[^>]*data-date="${date}"[^>]*>`))?.[0] ?? '';
    expect(cell('2026-12-04')).toMatch(/disabled/);
    expect(cell('2026-12-21')).toMatch(/disabled/);
    expect(cell('2026-12-10')).not.toMatch(/\sdisabled/);
    expect(html).toMatch(/<button[^>]*aria-label="Previous month"[^>]*disabled/);
    expect(html).toMatch(/<button[^>]*aria-label="Next month"[^>]*disabled/);
  });
});

describe('calendar semantics', () => {
  const html = render(h(CalendarPanel, { value: '2026-12-10', onSelect: () => {}, cursorRef: { current: null } }));
  it('grid, rows, gridcells with names, selection and a roving tab stop', () => {
    expect(html).toContain('role="grid"');
    expect(html).toContain('role="columnheader"');
    expect(html).toContain('role="gridcell"');
    expect(html).toContain('aria-label="Thursday, December 10, 2026"');
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('December 2026');
  });
  it('days outside the month are marked, 44px on phone and compact on desktop', () => {
    expect(html).toContain('data-outside');
    expect(html).toContain('size-11');
    expect(html).toContain('md:size-9');
  });
  it('is translated', () => {
    const idHtml = render(h(CalendarPanel, { value: '2026-12-10', onSelect: () => {}, cursorRef: { current: null } }), 'id');
    expect(idHtml).toContain('Desember 2026');
    expect(idHtml).toContain('Bulan sebelumnya');
  });
});

describe('DatePicker trigger', () => {
  it('is a raised key with the formatted date, named by its label', () => {
    const html = render(h(DatePicker, { value: '2026-12-10', onChange: () => {}, 'aria-label': 'From', id: 'f' }));
    expect(html).toContain('aria-label="From"');
    expect(html).toContain('Dec 10, 2026');
    expect(html).toMatch(/class="[^"]*\bkey\b[^"]*\bmin-h-11\b[^"]*\bw-full\b/);
    expect(html).not.toContain('type="date"');
  });
  it('an empty value shows the placeholder', () => {
    expect(render(h(DatePicker, { value: '', onChange: () => {} }))).toContain('Choose date');
  });
});
