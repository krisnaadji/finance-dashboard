'use client';
import { useLocale, useTranslations } from 'next-intl';
import { Arrow } from '@/components/dashboard/Section';
import { StatChip } from '@/ui/Chip';
import { Key } from '@/ui/Key';
import { Icon } from '@/ui/Icon';
import { cents } from '@/lib/money';
import { formatIDR, formatRange } from '@/lib/utils';

export interface FilterChip { key: string; label: string; onRemove: () => void }
export interface SummaryTotals { income: string; expense: string; net: string }

/** One chip group: selected range (+ preset name), the three totals, then the removable filters. */
export function TransactionSummary({ summary, from, to, presetLabel, filters }: {
  summary: SummaryTotals | null; from: string; to: string; presetLabel?: string; filters: FilterChip[];
}) {
  const t = useTranslations('transactions');
  const locale = useLocale();
  const net = summary ? cents(summary.net) : 0n;
  const netSign = net < 0n ? '−' : net > 0n ? '+' : '';
  const range = from && to ? formatRange(from, to, locale) : '';
  return (
    <div role="group" aria-label={t('summaryLabel')} className="mb-3 flex min-w-0 flex-wrap items-center gap-2">
      {range && (
        <StatChip icon={<Icon name="calendar" size={14} />} label={presetLabel}>{range}</StatChip>
      )}
      {summary && (
        <>
          <StatChip tone="income" icon={<Arrow dir="up" />} label={t('income')}>{`+${formatIDR(summary.income)}`}</StatChip>
          <StatChip tone="expense" icon={<Arrow dir="down" />} label={t('expense')}>{`−${formatIDR(summary.expense)}`}</StatChip>
          <StatChip icon={net < 0n ? <Arrow dir="down" /> : net > 0n ? <Arrow dir="up" /> : <Icon name="updown" size={14} />} label={t('netResult')}>
            {`${netSign}${formatIDR(summary.net.replace('-', ''))}`}
          </StatChip>
        </>
      )}
      {filters.map((f) => (
        <Key key={f.key} className="min-h-11 px-3 text-xs md:min-h-9" aria-label={t('removeFilter', { label: f.label })} onClick={f.onRemove}>
          <span className="truncate">{f.label}</span>
          <Icon name="close" size={14} strokeWidth={2.2} />
        </Key>
      ))}
    </div>
  );
}
