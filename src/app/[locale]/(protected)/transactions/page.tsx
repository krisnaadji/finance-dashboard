'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useAccountId, useAccountRole, useAccountType } from '@/components/AccountSwitcher';
import { TransactionTable, TransactionSkeleton } from '@/components/TransactionTable';
import { AddTransactionModal } from '@/components/AddTransactionModal';
import { PeriodControl, PeriodKey, createInitialPeriodValue, type PeriodValue } from '@/components/PeriodControl';
import { Panel } from '@/ui/Panel';
import { Key } from '@/ui/Key';
import { Input } from '@/ui/Field';
import { Select } from '@/ui/Select';
import { Segmented } from '@/ui/Segmented';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { useIsNarrow } from '@/lib/use-is-narrow';
import { categoryLabel, categoryPath, type Category, type CategoryLocale } from '@/lib/categories';
import type { Summary, TransactionRow } from '@/lib/reporting-contract';
import { parseTransactionFilters } from '@/lib/transaction-filters';
import { TransactionSummary } from '@/components/TransactionSummary';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100, 99999];
function initialQuery() { return typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search); }

export default function TransactionsPage() {
  const t = useTranslations('transactions'); const h = useTranslations('hierarchy'); const p = useTranslations('period');
  const locale = useLocale() as CategoryLocale;
  const accountId = useAccountId(); const owner = useAccountRole() === 'owner'; const group = useAccountType() === 'group';
  const [period, setPeriod] = useState<PeriodValue>(() => createInitialPeriodValue(new Date(), true));
  const [type, setType] = useState(() => { const value = initialQuery().get('type'); return value === 'income' || value === 'expense' ? value : ''; });
  const [categoryId, setCategoryId] = useState(''); const [detail, setDetail] = useState('');
  const [search, setSearch] = useState(() => initialQuery().get('search') ?? '');
  const [draftSearch, setDraftSearch] = useState(search);
  const [categories, setCategories] = useState<Category[]>([]); const [categoryAccount, setCategoryAccount] = useState('');
  const [rows, setRows] = useState<TransactionRow[]>([]); const [summary, setSummary] = useState<Pick<Summary, 'income' | 'expense' | 'net'> | null>(null);
  const [total, setTotal] = useState(0); const [page, setPage] = useState(1); const [size, setSize] = useState(20);
  const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [filterNotice, setFilterNotice] = useState('');
  const [tick, setTick] = useState(0); const [addOpen, setAddOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [catalogTick, setCatalogTick] = useState(0);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const catalogScope = useRef('');
  const catalogRequest = useRef('');
  catalogRequest.current = `${accountId}|${catalogTick}`;
  const [jumpInput, setJumpInput] = useState('');
  const [exporting, setExporting] = useState(false); const [exportError, setExportError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const restored = useRef(false); const currentKey = useRef('');
  const restoredQuery = useRef(initialQuery());
  const periodReady = period.valid && (period.mode !== 'salary_cycle' || period.resolvedAccountId === accountId);
  useEffect(() => {
    const switchingAccount = catalogScope.current !== accountId;
    catalogScope.current = accountId;
    if (switchingAccount) {
      setCategories([]); setCategoryId(''); setDetail(''); setCategoryAccount(''); setRows([]); setSummary(null); setTotal(0); setAddOpen(false); setPage(1); setSavedNotice('');
    }
    if (!accountId) { setCatalogLoading(false); return; }
    const requested = `${accountId}|${catalogTick}`;
    const controller = new AbortController(); setCatalogError(false); setCatalogLoading(true);
    fetch(`/api/categories?account_id=${accountId}&include_inactive=true`, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then((cats: Category[]) => {
        if (controller.signal.aborted || catalogRequest.current !== requested) return;
        setCategories(cats); setCategoryAccount(accountId);
        if (!restored.current) {
          restored.current = true; const q = restoredQuery.current; const requested = q.get('category_id');
          const category = cats.find(c => c.id === requested && (!q.get('type') || c.type === q.get('type')));
          if (requested && category && (!q.get('account_id') || q.get('account_id') === accountId)) {
            setCategoryId(category.id);
            const child = q.get('subcategory_id');
            if (child && cats.some(c => c.id === child && c.parent_id === category.id && c.type === category.type)) setDetail(child);
            else if (!category.parent_id && q.get('category_scope') === 'direct') setDetail('direct');
            else if (child) setFilterNotice(h('filtersReset'));
          } else if (requested) setFilterNotice(h('filtersReset'));
        }
      }).catch(() => { if (!controller.signal.aborted && catalogRequest.current === requested) setCatalogError(true); })
      .finally(() => { if (!controller.signal.aborted && catalogRequest.current === requested) setCatalogLoading(false); });
    return () => controller.abort();
  }, [accountId, h, catalogTick]);
  const params = useMemo(() => {
    if (!accountId || categoryAccount !== accountId || !periodReady || catalogLoading || catalogError) return null;
    const q = new URLSearchParams({ account_id: accountId, from: period.from, to: period.to, locale });
    if (type) q.set('type', type); if (search.trim()) q.set('search', search.trim());
    if (categoryId) { q.set('category_id', categoryId); if (detail === 'direct') q.set('category_scope', 'direct'); else if (detail) q.set('subcategory_id', detail); }
    return parseTransactionFilters(q) ? q.toString() : null;
  }, [accountId, categoryAccount, periodReady, period.from, period.to, locale, type, search, categoryId, detail, catalogLoading, catalogError]);
  const key = `${params}|${page}|${size}|${tick}`; currentKey.current = key;
  useEffect(() => { setPage(1); }, [params, size]);
  useEffect(() => {
    setRows([]); setTotal(0); setSummary(null);
    if (!params) { setLoading(false); return; }
    const controller = new AbortController(); const requested = key; setLoading(true); setError('');
    fetch(`/api/transactions?${params}&page=${page}&page_size=${size}`, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { if (!controller.signal.aborted && currentKey.current === requested) { setRows(data.data); setTotal(data.total); setSummary(data.summary); } })
      .catch(() => { if (!controller.signal.aborted && currentKey.current === requested) setError(h('loadFailed')); })
      .finally(() => { if (!controller.signal.aborted && currentKey.current === requested) setLoading(false); });
    return () => controller.abort();
  }, [params, page, size, tick, key, h]);
  useEffect(() => {
    if (!params) return;
    const url = new URL(window.location.href); const normalized = new URLSearchParams(params);
    for (const name of ['account_id', 'type', 'category_id', 'subcategory_id', 'category_scope', 'search']) {
      const value = normalized.get(name); if (value) url.searchParams.set(name, value); else url.searchParams.delete(name);
    }
    window.history.replaceState(null, '', url);
  }, [params]);
  async function exportCSV() {
    if (!params || exporting) return;
    const requested = key; setExporting(true); setExportError('');
    try {
      const r = await fetch(`/api/transactions/export?${params}`);
      if (!r.ok) { const body = await r.json().catch(() => null); throw new Error(body?.code === 'export_limit_exceeded' ? t('exportLimitExceeded') : t('exportFailed')); }
      const blob = await r.blob(); if (currentKey.current !== requested) return;
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `transactions-${period.from}-${period.to}.csv`; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (e) { if (currentKey.current === requested) setExportError(e instanceof Error ? e.message : t('exportFailed')); }
    finally { setExporting(false); }
  }
  const parent = categories.find(c => c.id === categoryId); const totalPages = Math.max(1, Math.ceil(total / size));
  const filteredCategories = categories.filter(c => !c.parent_id && (!type || c.type === type));
  const hasActiveFilters = !!(type || categoryId || search);
  const showPagination = size !== 99999 && totalPages > 1;
  function handleJump() { const n = Number(jumpInput); if (Number.isInteger(n) && n >= 1 && n <= totalPages) setPage(n); setJumpInput(''); }
  function clearFilters() { setType(''); setCategoryId(''); setDetail(''); setSearch(''); setDraftSearch(''); }
  const narrow = useIsNarrow();
  const periodNames = { this_month: p('thisMonth'), salary_cycle: p('salaryCycle'), custom: p('custom') };
  const typeOptions = [{ value: '', label: h('allTypes') }, { value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }];
  const detailOptions = parent && !parent.parent_id ? categories.filter(c => c.parent_id === parent.id) : [];
  const showList = !loading && !error && !catalogLoading && !catalogError && !!params;
  const busy = !error && !catalogError && (loading || catalogLoading);
  return (
    <div className="min-w-0">
      <PageHeader
        title={t('title')}
        subtitle={showList ? h('transactionCount', { count: total }) : undefined}
        actions={<>
          <Key onClick={exportCSV} disabled={!params || exporting} aria-busy={exporting} aria-label={t('exportCsv')} className="max-md:px-0">
            <Icon name="download" />
            <span className="max-md:sr-only">{t('exportCsv')}</span>
          </Key>
          <Key variant="ink" onClick={() => setAddOpen(true)} aria-label={t('add')} className="max-md:px-0 md:px-5">
            <Icon name="plus" strokeWidth={2.2} />
            <span className="max-md:sr-only">{t('add')}</span>
          </Key>
        </>}
      />
      {exporting && <p className="mb-3 text-sm" role="status" aria-live="polite">{t('exporting')}</p>}
      {exportError && <p className="mb-3 text-sm text-accent-text" role="alert">{exportError}</p>}

      <AddTransactionModal
        accountId={accountId}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={() => setTick((n) => n + 1)}
      />

      {/* Filters: one row on desktop. Phone: search, then the type switch, then period + category. */}
      <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2.5">
        <div className="max-md:order-2"><PeriodKey value={period} open={periodOpen} onToggle={() => setPeriodOpen(o => !o)} controls="tx-period" compact /></div>
        <div className="max-md:order-1 max-md:w-full">
          <Segmented
            ariaLabel={h('type')}
            value={type}
            options={typeOptions}
            fill
            onChange={(v) => { setType(v); setCategoryId(''); setDetail(''); }}
          />
        </div>
        <div className="min-w-0 max-md:order-2 max-md:flex-1 md:w-48">
          <Select
            aria-label={t('category')}
            value={categoryId}
            onValueChange={(v) => { setCategoryId(v); setDetail(''); }}
            options={[{ value: '', label: h('allCategories') }, ...filteredCategories.map((c) => ({ value: c.id, label: categoryLabel(c, locale) }))]}
          />
        </div>
        {parent && !parent.parent_id && (
          <div className="min-w-0 max-md:order-2 max-md:flex-1 md:w-48">
            <Select
              aria-label={h('subcategory')}
              value={detail}
              onValueChange={setDetail}
              options={[{ value: '', label: h('allDetail') }, { value: 'direct', label: h('direct') }, ...detailOptions.map(c => ({ value: c.id, label: categoryLabel(c, locale) }))]}
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 basis-full items-center gap-2 max-md:order-first md:min-w-64 md:basis-0">
          <label className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"><Icon name="search" /></span>
            <Input
              type="text"
              aria-label={h('search')}
              placeholder={h('search')}
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && setSearch(draftSearch)}
              className="pr-3 pl-10"
            />
          </label>
          <Key onClick={() => setSearch(draftSearch)}>{t('searchButton')}</Key>
          {search && <Key aria-label={h('clear')} onClick={() => { setSearch(''); setDraftSearch(''); }}>✕</Key>}
        </div>
      </div>
      <PeriodControl id="tx-period" collapsed={!periodOpen} accountId={accountId} value={period} onChange={setPeriod} className="panel mb-4 p-4 md:p-5" />

      {filterNotice && <p role="status" className="mb-3 text-xs text-accent-text">{filterNotice}</p>}
      {savedNotice && <p role="status" className="mb-3 text-xs text-accent-text">{savedNotice}</p>}
      {catalogError && <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 text-sm text-accent-text">{h('loadFailed')} <Key onClick={() => setCatalogTick(n => n + 1)}>{h('retry')}</Key></div>}
      {error && <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 text-sm text-accent-text">{error} <Key onClick={() => setTick(n => n + 1)}>{h('retry')}</Key></div>}
      {/* Selected range, totals and the removable active filters: one chip group. */}
      <TransactionSummary
        summary={summary}
        from={periodReady ? period.from : ''}
        to={periodReady ? period.to : ''}
        presetLabel={periodNames[period.mode]}
        filters={[
          ...(type ? [{ key: 'type', label: type === 'income' ? t('income') : t('expense'), onRemove: () => { setType(''); setCategoryId(''); } }] : []),
          ...(categoryId && parent ? [{ key: 'category', label: categoryPath(parent, categories, locale), onRemove: () => { setCategoryId(''); setDetail(''); } }] : []),
          ...(search ? [{ key: 'search', label: `“${search}”`, onRemove: () => { setSearch(''); setDraftSearch(''); } }] : []),
        ]}
      />

      {/* One frame for loading and loaded, so the page-size select keeps focus across a reload. */}
      {(busy || showList) && (
        <Panel aria-busy={busy || undefined} className="px-4 pt-1 pb-2 md:px-6 md:pt-1.5 md:pb-3.5">
          {showList ? (
            <TransactionTable
              transactions={rows}
              onDelete={() => setTick(n => n + 1)}
              onUpdate={txn => { setSavedNotice(txn.categoryProjectionError ? h('savedCategoryUnavailable') : ''); setTick(n => n + 1); }}
              isOwner={owner}
              isGroup={group}
              layout={narrow ? 'narrow' : 'wide'}
              filtered={hasActiveFilters}
              partialEdges={total > rows.length}
              onClearFilters={clearFilters}
            />
          ) : <TransactionSkeleton />}
          {/* Result count + page size */}
          <div className="mt-1.5 flex items-center justify-between gap-3 border-t border-line-soft pt-2.5 text-xs text-muted">
            <span className="tabular-nums">{showList && h('transactionCount', { count: total })}</span>
            <div className="flex items-center gap-1.5">
              <span aria-hidden>{h('show')}</span>
              <span className="w-24">
                <Select aria-label={h('show')} value={String(size)} onValueChange={(v) => setSize(Number(v))} className="px-3 text-xs"
                  options={PAGE_SIZE_OPTIONS.map((s) => ({ value: String(s), label: s === 99999 ? t('allSizes') : String(s) }))} />
              </span>
            </div>
          </div>
        </Panel>
      )}

      {/* Pagination */}
      {showPagination && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Key onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>← {h('previous')}</Key>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span>{h('page')}</span>
            <span className="w-16">
            <Input
              type="number"
              aria-label={h('page')}
              min={1}
              max={totalPages}
              value={jumpInput}
              placeholder={String(page)}
              onChange={(e) => setJumpInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJump()}
              className="text-center tabular-nums [appearance:textfield]"
            />
            </span>
            <span className="whitespace-nowrap">{t('pageOf', { total: totalPages })}</span>
            <Key onClick={handleJump} className="px-3 text-xs">{t('go')}</Key>
          </div>
          <Key onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>{h('next')} →</Key>
        </div>
      )}
    </div>
  );
}
