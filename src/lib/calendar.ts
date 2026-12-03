import { calendarMonth, shiftCivilDay } from './business-date';

// Calendar math on YYYY-MM-DD strings (civil dates, no timezone), like cycle.ts.
const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (year: number, month: number, day: number) => `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
export const parts = (d: string) => ({ year: +d.slice(0, 4), month: +d.slice(5, 7), day: +d.slice(8, 10) });

export function daysInMonth(year: number, month: number): number {
  return parts(calendarMonth(year, month).to).day;
}

/** 0 = Sunday .. 6 = Saturday. */
export function weekday(d: string): number {
  const { year, month, day } = parts(d);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCDay();
}

/** Same day-of-month `n` months away, clamped to the target month's length (Jan 31 + 1 = Feb 28/29). */
export function addMonths(d: string, n: number): string {
  const { year, month, day } = parts(d);
  const index = year * 12 + (month - 1) + n;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return ymd(y, m, Math.min(day, daysInMonth(y, m)));
}

export type Cell = { date: string; inMonth: boolean };

/** Whole weeks covering the month, `weekStart` 0 = Sunday, 1 = Monday. 5 or 6 rows of 7. */
export function monthGrid(year: number, month: number, weekStart: 0 | 1 = 1): Cell[][] {
  const first = ymd(year, month, 1);
  const lead = (weekday(first) - weekStart + 7) % 7;
  const total = Math.ceil((lead + daysInMonth(year, month)) / 7) * 7;
  const rows: Cell[][] = [];
  for (let i = 0; i < total; i++) {
    const date = shiftCivilDay(first, i - lead);
    (rows[Math.floor(i / 7)] ??= []).push({ date, inMonth: date.slice(0, 7) === first.slice(0, 7) });
  }
  return rows;
}

/** Short weekday names starting at `weekStart`, from Intl (so they follow the locale). */
export function weekdayNames(locale: string, weekStart: 0 | 1 = 1, width: 'short' | 'narrow' = 'short'): string[] {
  const f = new Intl.DateTimeFormat(locale, { weekday: width, timeZone: 'UTC' });
  // 2023-01-01 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2023, 0, 1 + ((i + weekStart) % 7)))));
}

export const isDisabledDay = (d: string, min?: string, max?: string) => (!!min && d < min) || (!!max && d > max);

/** Pulls `d` into min..max. */
export const clampDay = (d: string, min?: string, max?: string) => (min && d < min ? min : max && d > max ? max : d);

/** Keyboard target for a grid key, or null when the key is not a navigation key. Result is clamped to min..max. */
export function navigate(d: string, key: string, weekStart: 0 | 1 = 1, min?: string, max?: string): string | null {
  const offset = (weekday(d) - weekStart + 7) % 7;
  const next =
    key === 'ArrowLeft' ? shiftCivilDay(d, -1)
    : key === 'ArrowRight' ? shiftCivilDay(d, 1)
    : key === 'ArrowUp' ? shiftCivilDay(d, -7)
    : key === 'ArrowDown' ? shiftCivilDay(d, 7)
    : key === 'Home' ? shiftCivilDay(d, -offset)
    : key === 'End' ? shiftCivilDay(d, 6 - offset)
    : key === 'PageUp' ? addMonths(d, -1)
    : key === 'PageDown' ? addMonths(d, 1)
    : null;
  return next && clampDay(next, min, max);
}
