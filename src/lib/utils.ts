import { businessDate, currentMonthRange, shiftCivilDay } from './business-date';
import { formatMoney } from './money';

export function formatIDR(amount: string | number): string {
  return 'Rp' + (typeof amount === 'string' ? formatMoney(amount) : amount.toLocaleString('id-ID'));
}

/**
 * Node (the server render) and the browser ship different ICU versions: Node puts thin spaces (U+2009) around the
 * range dash where Chrome uses plain spaces. Any such difference makes React throw away the server HTML on hydration
 * (and clear <html> attributes such as data-theme), so every locale-formatted date goes through this.
 */
export const plainSpaces = (s: string) => s.replace(/[   ]/g, ' ');

export function formatDate(dateStr: string, locale = 'id-ID'): string {
  return plainSpaces(new Date(dateStr + 'T00:00:00Z').toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }));
}

/** "Nov 1 – 30, 2026" / "1–30 Nov 2026": one locale-aware range, a single date when from === to. */
export function formatRange(from: string, to: string, locale = 'id-ID'): string {
  const f = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return plainSpaces(f.formatRange(new Date(from + 'T00:00:00Z'), new Date(to + 'T00:00:00Z')));
}

/** "Thu, Dec 3, 2026": weekday, day, month and year in the locale's own order. */
export function formatLongDay(dateStr: string, locale = 'id-ID'): string {
  return plainSpaces(new Date(dateStr + 'T00:00:00Z').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }));
}

/** Day heading: weekday + day + month ("Tue, Nov 3"), the year only when it is not the current one; `relative` marks today/yesterday. */
export function friendlyDay(dateStr: string, locale: string, todayStr = today()): { text: string; relative?: 'today' | 'yesterday' } {
  const sameYear = dateStr.slice(0, 4) === todayStr.slice(0, 4);
  const text = plainSpaces(new Date(dateStr + 'T00:00:00Z').toLocaleDateString(locale, {
    weekday: 'short', day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }), timeZone: 'UTC',
  }));
  const relative = dateStr === todayStr ? 'today' : dateStr === shiftCivilDay(todayStr, -1) ? 'yesterday' : undefined;
  return { text, relative };
}

export function startOfMonth(): string {
  return currentMonthRange().from;
}

export function today(): string {
  return businessDate(new Date());
}
