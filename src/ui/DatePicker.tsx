'use client';
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Popover } from '@base-ui/react/popover';
import { Icon } from '@/ui/Icon';
import { Key } from '@/ui/Key';
import { Sheet } from '@/ui/Sheet';
import { useIsNarrow } from '@/lib/use-is-narrow';
import { addMonths, clampDay, isDisabledDay, monthGrid, navigate, parts, weekdayNames, ymd } from '@/lib/calendar';
import { cn, setsPadding } from '@/lib/cn';
import { formatDate, today } from '@/lib/utils';

const WEEK_START = 1; // Monday

type PanelProps = {
  value: string;
  onSelect: (date: string) => void;
  min?: string;
  max?: string;
  /** Receives the focusable (cursor) day, so the Popover/Sheet can put initial focus on it. */
  cursorRef: RefObject<HTMLButtonElement | null>;
};

/** Month grid with a roving cursor: arrows move a day/week, PageUp/PageDown a month (Shift: a year), Home/End the week. */
export function CalendarPanel({ value, onSelect, min, max, cursorRef }: PanelProps) {
  const t = useTranslations('datePicker');
  const locale = useLocale();
  const titleId = useId();
  const now = today();
  const [cursor, setCursor] = useState(() => clampDay(value || now, min, max));
  const wantsFocus = useRef(false);
  const { year, month } = parts(cursor);
  const grid = monthGrid(year, month, WEEK_START);
  const names = weekdayNames(locale, WEEK_START);
  const longNames = weekdayNames(locale, WEEK_START, 'narrow');
  const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const first = ymd(year, month, 1);

  useEffect(() => {
    if (wantsFocus.current) cursorRef.current?.focus({ preventScroll: true });
  }, [cursor, cursorRef]);

  const step = (n: number) => { wantsFocus.current = false; setCursor(clampDay(addMonths(cursor, n), min, max)); };
  const prevDisabled = !!min && min >= first;
  const nextDisabled = !!max && max < addMonths(first, 1);

  function onKeyDown(e: React.KeyboardEvent) {
    const yearJump = e.shiftKey && (e.key === 'PageUp' || e.key === 'PageDown');
    const next = yearJump ? clampDay(addMonths(cursor, e.key === 'PageUp' ? -12 : 12), min, max) : navigate(cursor, e.key, WEEK_START, min, max);
    if (!next) return;
    e.preventDefault();
    wantsFocus.current = true;
    setCursor(next);
  }

  return (
    <div className="flex w-full flex-col gap-2 md:w-72">
      <div className="flex items-center justify-between gap-2">
        <Key aria-label={t('prevMonth')} disabled={prevDisabled} onClick={() => step(-1)} className="px-0 md:min-h-9 md:min-w-9"><Icon name="chevronLeft" /></Key>
        <h3 id={titleId} aria-live="polite" className="min-w-0 truncate text-[0.9375rem] font-semibold">{title}</h3>
        <Key aria-label={t('nextMonth')} disabled={nextDisabled} onClick={() => step(1)} className="px-0 md:min-h-9 md:min-w-9"><Icon name="chevronRight" /></Key>
      </div>
      <div role="grid" aria-labelledby={titleId} onKeyDown={onKeyDown} className="flex flex-col gap-0.5">
        <div role="row" className="grid grid-cols-7">
          {names.map((n, i) => (
            <span key={i} role="columnheader" aria-label={n} title={longNames[i]} className="grid h-8 place-items-center text-xs font-semibold text-muted">{n}</span>
          ))}
        </div>
        {grid.map((row, ri) => (
          <div key={ri} role="row" className="grid grid-cols-7 justify-items-center">
            {row.map(({ date, inMonth }) => {
              const disabled = isDisabledDay(date, min, max);
              const isCursor = date === cursor;
              return (
                <button
                  key={date}
                  ref={isCursor ? cursorRef : undefined}
                  type="button"
                  role="gridcell"
                  data-date={date}
                  data-outside={inMonth ? undefined : ''}
                  aria-label={long.format(new Date(`${date}T00:00:00Z`))}
                  aria-selected={date === value}
                  aria-current={date === now ? 'date' : undefined}
                  disabled={disabled}
                  tabIndex={isCursor ? 0 : -1}
                  onClick={() => onSelect(date)}
                  className="cal-day size-11 text-sm tabular-nums md:size-9"
                >
                  {parts(date).day}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

type Props = {
  /** YYYY-MM-DD */
  value: string;
  onChange: (date: string) => void;
  /** Earliest and latest selectable day (YYYY-MM-DD); other days are disabled. */
  min?: string;
  max?: string;
  id?: string;
  'aria-label'?: string;
  disabled?: boolean;
  className?: string;
};

// The one date field: a raised key (same face as Select) opening a calendar. Popover above 768px, bottom Sheet below.
// Escape closes and returns focus to the trigger (Base UI); there is no native date input in the app.
export function DatePicker({ value, onChange, min, max, id, disabled, className, ...rest }: Props) {
  const t = useTranslations('datePicker');
  const locale = useLocale();
  const narrow = useIsNarrow();
  const [open, setOpen] = useState(false);
  const cursorRef = useRef<HTMLButtonElement>(null);
  const select = (d: string) => { onChange(d); setOpen(false); };
  const triggerClass = cn(
    'key flex min-h-11 w-full min-w-0 items-center justify-between gap-2 text-left text-sm font-medium',
    !setsPadding(className) && 'px-3.5',
    className,
  );
  const label = (
    <>
      <span className="flex min-w-0 items-center gap-2">
        <Icon name="calendar" size={16} className="shrink-0 text-muted" />
        <span className={cn('min-w-0 truncate tabular-nums', !value && 'text-muted')}>{value ? formatDate(value, locale) : t('choose')}</span>
      </span>
    </>
  );
  const name = rest['aria-label'];

  if (narrow) {
    return (
      <>
        <button type="button" id={id} aria-label={name} aria-haspopup="dialog" aria-expanded={open} disabled={disabled} className={triggerClass} onClick={() => setOpen(true)}>{label}</button>
        <Sheet open={open} onOpenChange={setOpen} title={name ?? t('choose')} initialFocus={cursorRef}>
          <CalendarPanel value={value} onSelect={select} min={min} max={max} cursorRef={cursorRef} />
        </Sheet>
      </>
    );
  }
  // modal + a z-60 portal: its own scrim (above the Sheet's) takes the outside press, so a click beside the calendar closes only the calendar, not the Sheet behind it.
  return (
    <Popover.Root modal open={open} onOpenChange={setOpen}>
      <Popover.Trigger id={id} aria-label={name} disabled={disabled} className={triggerClass}>{label}</Popover.Trigger>
      <Popover.Portal className="relative z-60">
        <Popover.Positioner sideOffset={8} align="start">
          <Popover.Popup className="cal-popup" initialFocus={cursorRef} aria-label={name ?? t('choose')}>
            <CalendarPanel value={value} onSelect={select} min={min} max={max} cursorRef={cursorRef} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
