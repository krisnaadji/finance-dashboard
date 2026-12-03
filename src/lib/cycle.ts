import { isBusinessDate } from './financial-validation';
import { calendarMonth, shiftCivilDay } from './business-date';

const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000;

/** Day position of `today` in from..to (inclusive, YYYY-MM-DD), or null when today is outside or a date is invalid. */
export function cycleDay(from: string, to: string, today: string): { day: number; total: number } | null {
  if (![from, to, today].every(isBusinessDate) || today < from || today > to) return null;
  return { day: dayNumber(today) - dayNumber(from) + 1, total: dayNumber(to) - dayNumber(from) + 1 };
}

/**
 * Progress through the salary cycle `from..to` as resolved by /api/period.
 * An open cycle (no next salary yet, so the API ends it today) gets an estimated end:
 * the day before the same date next month (clamped to month length). Null when today is outside.
 */
export function salaryCycleProgress(from: string, to: string, today: string): { day: number; total: number; nextSalary: string } | null {
  if (![from, to, today].every(isBusinessDate)) return null;
  let end = to;
  if (to === today) {
    const [y, m, d] = from.split('-').map(Number);
    const next = calendarMonth(y, m + 1);
    const sameDay = `${next.from.slice(0, 8)}${String(Math.min(d, +next.to.slice(8))).padStart(2, '0')}`;
    end = shiftCivilDay(sameDay, -1);
  }
  const pos = cycleDay(from, end, today);
  return pos && { ...pos, nextSalary: shiftCivilDay(end, 1) };
}
