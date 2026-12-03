'use client';
import { useLocale } from 'next-intl';
import { StatChip } from '@/ui/Chip';
import { Icon } from '@/ui/Icon';
import { formatLongDay, formatRange } from '@/lib/utils';

/** Page date: calendar icon + "Thu, Dec 3, 2026" (locale aware, never ISO). */
export function DateChip({ date, className }: { date: string; className?: string }) {
  const locale = useLocale();
  return <StatChip className={className} icon={<Icon name="calendar" size={14} />}>{formatLongDay(date, locale)}</StatChip>;
}

/** Selected reporting range, locale formatted, with the preset name when one is active. */
export function RangeChip({ from, to, label, className }: { from: string; to: string; label?: string; className?: string }) {
  const locale = useLocale();
  if (!from || !to) return null;
  return <StatChip className={className} icon={<Icon name="calendar" size={14} />} label={label}>{formatRange(from, to, locale)}</StatChip>;
}

/** Plain count pill ("7 transactions"). */
export function CountChip({ children, className }: { children: string; className?: string }) {
  return <StatChip className={className} icon={<Icon name="transactions" size={14} />}>{children}</StatChip>;
}
