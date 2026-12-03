'use client';

import { currentMonthRange } from '@/lib/reporting-period';
import { isBusinessDate } from '@/lib/financial-validation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Segmented } from '@/ui/Segmented';
import { DatePicker } from '@/ui/DatePicker';
import { Select } from '@/ui/Select';
import { Key } from '@/ui/Key';
import { Icon } from '@/ui/Icon';
import { cn } from '@/lib/cn';
import { formatRange } from '@/lib/utils';

export type PeriodMode = 'this_month' | 'salary_cycle' | 'custom';

export interface PeriodValue {
  mode: PeriodMode;
  from: string;
  to: string;
  salaryMonth: number;
  salaryYear: number;
  valid: boolean;
  resolvedAccountId?: string;
}

export interface PeriodControlProps {
  accountId: string;
  value: PeriodValue;
  onChange: (value: PeriodValue) => void;
  className?: string;
  id?: string;
  /** Hidden (but still resolving) until its PeriodKey opens it. */
  collapsed?: boolean;
}

type PeriodApiResponse =
  | {
      ok: true;
      from: string;
      to: string;
      salaryMonth?: number;
      salaryYear?: number;
    }
  | {
      ok: false;
      reason: 'salary_not_found' | 'invalid_period' | 'query_failed';
    };

export function createInitialPeriodValue(now = new Date(), restoreQuery = false): PeriodValue {
  const range = currentMonthRange(now);
  const salaryMonth = Number(range.from.slice(5, 7));
  const salaryYear = Number(range.from.slice(0, 4));

  if (restoreQuery && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    const mode = query.get('period');
    if (mode === 'custom') {
      const from = query.get('from') ?? '';
      const to = query.get('to') ?? '';
      if (isBusinessDate(from) && isBusinessDate(to) && from <= to) {
        return { mode, from, to, salaryMonth, salaryYear, valid: true };
      }
    }
    if (mode === 'salary_cycle') {
      const salaryMonth = Number(query.get('salary_month'));
      const salaryYear = Number(query.get('salary_year'));
      if (Number.isInteger(salaryMonth) && salaryMonth >= 1 && salaryMonth <= 12 && Number.isInteger(salaryYear) && salaryYear >= 1900 && salaryYear <= 9999) {
        return { mode, from: range.from, to: range.to, salaryMonth, salaryYear, valid: false };
      }
    }
  }
  return {
    mode: 'this_month',
    from: range.from,
    to: range.to,
    salaryMonth,
    salaryYear,
    valid: true,
  };
}

/**
 * Page period state. The first render must equal the server render (this month), so the URL-restored period
 * (?period=custom&from=…) is captured on the first client render but only applied after mount; reading
 * window.location during the first render made the HTML differ and React discarded it (clearing <html> attributes).
 * Captured before PeriodControl's own effect rewrites the URL.
 */
export function usePeriodValue(): [PeriodValue, Dispatch<SetStateAction<PeriodValue>>] {
  const [saved] = useState(() => (typeof window === 'undefined' ? null : createInitialPeriodValue(new Date(), true)));
  const [period, setPeriod] = useState<PeriodValue>(() => createInitialPeriodValue(new Date()));
  useEffect(() => { if (saved && saved.mode !== 'this_month') setPeriod(saved); }, [saved]);
  return [period, setPeriod];
}

/** Short range for the period key, e.g. "25 Nov – 24 Dec" (kept for the phone key label). */
export function shortRange(from: string, to: string, locale: string): string {
  const f = (d: string) => (isBusinessDate(d) ? new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '');
  return `${f(from)} – ${f(to)}`;
}

/**
 * The one place the selected range is shown on desktop: a raised key with the preset name and the
 * locale-formatted range, opening the PeriodControl it controls (by id). Compact (phone) keeps it icon-only.
 */
export function PeriodKey({ value, open, onToggle, controls, compact = false }: { value: PeriodValue; open: boolean; onToggle: () => void; controls: string; compact?: boolean }) {
  const t = useTranslations('period');
  const locale = useLocale();
  const range = isBusinessDate(value.from) && isBusinessDate(value.to) ? formatRange(value.from, value.to, locale) : '';
  const preset = value.mode === 'this_month' ? t('thisMonth') : value.mode === 'salary_cycle' ? t('salaryCycle') : t('custom');
  return (
    <Key aria-expanded={open} aria-controls={controls} aria-label={`${t('label')}: ${preset}, ${range}`} onClick={onToggle} className={cn('tabular-nums', compact && 'max-md:px-0')}>
      <Icon name="calendar" />
      <span className={cn('flex items-baseline gap-1.5', compact && 'max-md:sr-only')}>
        <span className="hidden font-normal text-muted lg:inline">{preset}</span>
        <span>{range}</span>
      </span>
    </Key>
  );
}

export function PeriodControl({ accountId, value, onChange, className = '', id, collapsed = false }: PeriodControlProps) {
  const t = useTranslations('period');
  const locale = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [retry, setRetry] = useState(0);
  const onChangeRef = useRef(onChange);
  const accountIdRef = useRef(accountId);
  const valueRef = useRef(value);
  const currentValueKeyRef = useRef(valueKey(value));

  accountIdRef.current = accountId;
  valueRef.current = value;
  currentValueKeyRef.current = valueKey(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const emitValue = useCallback((nextValue: PeriodValue) => {
    const nextKey = valueKey(nextValue);
    if (nextKey === currentValueKeyRef.current) return;

    onChangeRef.current(nextValue);
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('period', value.mode);
    if (value.mode === 'salary_cycle') {
      url.searchParams.set('salary_month', String(value.salaryMonth));
      url.searchParams.set('salary_year', String(value.salaryYear));
    } else {
      url.searchParams.delete('salary_month');
      url.searchParams.delete('salary_year');
    }
    if (value.valid) {
      url.searchParams.set('from', value.from);
      url.searchParams.set('to', value.to);
    }
    window.history.replaceState(null, '', url);
  }, [value.mode, value.from, value.to, value.salaryMonth, value.salaryYear, value.valid]);

  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => {
        const month = index + 1;
        return {
          value: month,
          label: new Intl.DateTimeFormat(locale, { month: 'short' }).format(
            new Date(2024, index, 1),
          ),
        };
      }),
    [locale],
  );

  const years = useMemo(() => {
    const currentYear = Number(currentMonthRange().from.slice(0, 4));
    return [...new Set([...Array.from({ length: 7 }, (_, index) => currentYear - 3 + index), value.salaryYear])].sort((a, b) => a - b);
  }, [value.salaryYear]);

  useEffect(() => {
    if (value.mode !== 'salary_cycle') {
      setResolving(false);
      return;
    }
    if (!accountId) {
      setResolving(false);
      return;
    }

    const controller = new AbortController();
    const requestKey = [accountId, value.salaryMonth, value.salaryYear].join('|');
    const params = new URLSearchParams({
      account_id: accountId,
      period: 'salary_cycle',
      salary_month: String(value.salaryMonth),
      salary_year: String(value.salaryYear),
    });

    setResolving(true);
    setError(null);
    emitValue({ ...valueRef.current, valid: false });

    fetch(`/api/period?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json()) as PeriodApiResponse;
        const isStale =
          controller.signal.aborted ||
          valueRef.current.mode !== 'salary_cycle' ||
          currentSalaryRequestKey(accountIdRef.current, valueRef.current) !== requestKey;
        if (isStale) return;

        if (!response.ok || !data.ok) {
          setError(periodErrorMessage(data, t));
          emitValue({ ...valueRef.current, valid: false });
          return;
        }

        emitValue({
          ...valueRef.current,
          from: data.from,
          to: data.to,
          salaryMonth: data.salaryMonth ?? value.salaryMonth,
          salaryYear: data.salaryYear ?? value.salaryYear,
          valid: true,
          resolvedAccountId: accountId,
        });
      })
      .catch((resolveError: unknown) => {
        if (resolveError instanceof DOMException && resolveError.name === 'AbortError') return;
        if (
          controller.signal.aborted ||
          valueRef.current.mode !== 'salary_cycle' ||
          currentSalaryRequestKey(accountIdRef.current, valueRef.current) !== requestKey
        ) {
          return;
        }

        setError(t('resolveFailed'));
        emitValue({ ...valueRef.current, valid: false });
      })
      .finally(() => {
        if (
          !controller.signal.aborted &&
          valueRef.current.mode === 'salary_cycle' &&
          currentSalaryRequestKey(accountIdRef.current, valueRef.current) === requestKey
        ) {
          setResolving(false);
        }
      });

    return () => controller.abort();
  }, [accountId, emitValue, t, value.mode, value.salaryMonth, value.salaryYear, retry]);

  function selectThisMonth() {
    setError(null);
    emitValue(createInitialPeriodValue());
  }

  function selectSalaryCycle() {
    setError(null);
    emitValue({
      ...value,
      mode: 'salary_cycle',
      salaryMonth: value.salaryMonth || createInitialPeriodValue().salaryMonth,
      salaryYear: value.salaryYear || createInitialPeriodValue().salaryYear,
      valid: false,
    });
  }

  function selectCustom() {
    const nextValue = { ...value, mode: 'custom' as const };
    const valid = validateCustomRange(nextValue);
    setError(valid ? null : t('invalidPeriod'));
    emitValue({ ...nextValue, valid });
  }

  function updateSalaryTarget(next: { salaryMonth?: number; salaryYear?: number }) {
    emitValue({
      ...value,
      ...next,
      mode: 'salary_cycle',
      valid: false,
    });
  }

  function updateCustomRange(next: { from?: string; to?: string }) {
    const nextValue = {
      ...value,
      ...next,
      mode: 'custom' as const,
    };
    const valid = validateCustomRange(nextValue);

    setError(valid ? null : t('invalidPeriod'));
    emitValue({ ...nextValue, valid });
  }

  const showError = error || (!value.valid && value.mode === 'custom' ? t('invalidPeriod') : null);
  const select = { this_month: selectThisMonth, salary_cycle: selectSalaryCycle, custom: selectCustom };
  const label = 'grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-xs text-muted sm:flex';

  // Collapsed behind a PeriodKey, but an error always shows (it needs the user's action).
  return (
    <div id={id} hidden={collapsed && !showError} className={`max-w-full min-w-0 space-y-2 ${className}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="min-w-0">
          <Segmented
            value={value.mode}
            onChange={(mode) => select[mode]()}
            ariaLabel={t('label')}
            options={[
              { value: 'this_month', label: t('thisMonth') },
              { value: 'salary_cycle', label: t('salaryCycle') },
              { value: 'custom', label: t('custom') },
            ]}
          />
        </div>

        {value.mode === 'salary_cycle' && (
          <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
            <label className={label}>
              <span>{t('month')}</span>
              <Select
                aria-label={t('month')}
                value={String(value.salaryMonth)}
                onValueChange={(v) => updateSalaryTarget({ salaryMonth: Number(v) })}
                options={months.map((month) => ({ value: String(month.value), label: month.label }))}
                className="sm:w-36"
              />
            </label>
            <label className={label}>
              <span>{t('year')}</span>
              <Select
                aria-label={t('year')}
                value={String(value.salaryYear)}
                onValueChange={(v) => updateSalaryTarget({ salaryYear: Number(v) })}
                options={years.map((year) => ({ value: String(year), label: String(year) }))}
                className="sm:w-28"
              />
            </label>
          </div>
        )}

        {value.mode === 'custom' && (
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex sm:flex-wrap">
            <DatePicker
              aria-label={t('from')}
              value={value.from}
              max={isBusinessDate(value.to) ? value.to : undefined}
              onChange={(from) => updateCustomRange({ from })}
              className="sm:w-44"
            />
            <span aria-hidden className="text-xs text-muted">–</span>
            <DatePicker
              aria-label={t('to')}
              value={value.to}
              min={isBusinessDate(value.from) ? value.from : undefined}
              onChange={(to) => updateCustomRange({ to })}
              className="sm:w-44"
            />
          </div>
        )}
      </div>

      {/* The range itself lives in the PeriodKey (never raw ISO here); only the resolving status shows. */}
      {resolving && <p role="status" className="text-xs text-muted">{t('resolving')}</p>}

      {showError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-accent-text">
          {showError}
          {value.mode === 'salary_cycle' && <Key onClick={() => setRetry(n => n + 1)}>{t('retry')}</Key>}
        </div>
      )}
    </div>
  );
}

function validateCustomRange(value: PeriodValue): boolean {
  return isBusinessDate(value.from) && isBusinessDate(value.to) && value.from <= value.to;
}

function periodErrorMessage(
  response: PeriodApiResponse,
  t: (key: 'salaryMissing' | 'invalidPeriod' | 'resolveFailed') => string,
): string {
  if (response.ok) return t('resolveFailed');
  if (response.reason === 'salary_not_found') return t('salaryMissing');
  if (response.reason === 'invalid_period') return t('invalidPeriod');

  return t('resolveFailed');
}

function valueKey(value: PeriodValue): string {
  return [
    value.mode,
    value.from,
    value.to,
    value.salaryMonth,
    value.salaryYear,
    value.valid ? 'valid' : 'invalid',
    value.resolvedAccountId ?? '',
  ].join('|');
}

function currentSalaryRequestKey(accountId: string, value: PeriodValue): string {
  return [accountId, value.salaryMonth, value.salaryYear].join('|');
}
