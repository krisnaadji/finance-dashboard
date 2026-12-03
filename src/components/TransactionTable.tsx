'use client';
import { useState, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { TransactionEditor, type EditForm } from '@/components/TransactionEditor';
import { Amount } from '@/components/dashboard/Section';
import { categoryPath, type Category, type CategoryLocale } from '@/lib/categories';
import { formatIDR, formatDate, friendlyDay } from '@/lib/utils';
import { groupByDate } from '@/lib/group-by-date';
import { cents } from '@/lib/money';
import { categoryTone as tone } from '@/lib/category-tone';
import { useAccountId } from '@/components/AccountSwitcher';
import { Chip } from '@/ui/Chip';
import { EmptyState } from '@/ui/EmptyState';
import { Key } from '@/ui/Key';
import { Icon } from '@/ui/Icon';
import { cn } from '@/lib/cn';
import { Sheet } from '@/ui/Sheet';
import { Skeleton } from '@/ui/Skeleton';

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: string;
  category_id: string | null;
  type: string;
  categories: Category | null;
  parent: Category | null;
  categoryProjectionError?: 'dependency_unavailable';
  recorded_by_name?: string;
  recorded_by_phone?: string;
  edited_by_name?: string;
}
interface Props {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onUpdate: (txn: Transaction) => void;
  isOwner?: boolean;
  isGroup?: boolean;
  /** wide: inline editor in the row. narrow: edit form in a Sheet. The page derives it from useIsNarrow(). */
  layout?: 'wide' | 'narrow';
  /** Filters are active: the empty state offers a way out. */
  filtered?: boolean;
  onClearFilters?: () => void;
  /** Primary action of the unfiltered empty state. */
  onAdd?: () => void;
  /** More rows exist than are shown: the first and last day may be cut, so their totals are not shown. */
  partialEdges?: boolean;
}

/** Accessible name for a row: description, else category, else date. */
function rowLabelOf(txn: Transaction, locale: CategoryLocale, fallback: string) {
  return (txn.description ?? '').trim() || (txn.categories ? categoryPath(txn.categories, txn.parent ? [txn.parent, txn.categories] : [txn.categories], locale) : '') || formatDate(txn.date, locale) || fallback;
}

/** Same shape as a final row (avatar-less), so loading does not shift the layout. */
export function TransactionSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1].map(g => (
        <div key={g} className="mb-2">
          <Skeleton className="mb-1 h-8 w-full" />
          {[0, 1, 2].map(i => (
            <div key={i} className="flex min-h-16 items-center gap-3 py-2">
              <div className="min-w-0 flex-1"><Skeleton className="mb-2 h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div>
              <Skeleton className="h-5 w-24 shrink-0" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

interface DeleteConfirmProps {
  open: boolean; description: string; amount: string; kind: 'income' | 'expense';
  title: string; message: string; deleteLabel: string; cancelLabel: string;
  cancelRef: RefObject<HTMLButtonElement | null>;
  onConfirm: () => void; onCancel: () => void;
}

/** The only path to a DELETE request: its danger Key. Focus starts on Cancel so Enter never deletes by accident. */
export function DeleteConfirm({ open, description, amount, kind, title, message, deleteLabel, cancelLabel, cancelRef, onConfirm, onCancel }: DeleteConfirmProps) {
  return (
    <Sheet open={open} onOpenChange={o => { if (!o) onCancel(); }} title={title} initialFocus={cancelRef}>
      <p className="mb-4 text-sm">{message}</p>
      <p className="mb-4 flex min-w-0 items-center gap-2 text-sm text-muted"><span className="min-w-0 flex-1 truncate">{description}</span><Amount value={amount} kind={kind} className="text-sm" /></p>
      <div className="flex gap-2">
        <Key variant="danger" className="flex-1" onClick={onConfirm}>{deleteLabel}</Key>
        <Key ref={cancelRef} className="flex-1" onClick={onCancel}>{cancelLabel}</Key>
      </div>
    </Sheet>
  );
}

// Header-styled, never row-styled: small muted text with a "Day total" label, the sign as text, no color or arrow.
function DayTotal({ total, label }: { total: string; label: string }) {
  const value = cents(total);
  const sign = value < 0n ? '−' : value > 0n ? '+' : '';
  return (
    <span data-day-total className="flex items-baseline gap-1.5 text-xs whitespace-nowrap text-muted">
      <span>{label}</span>
      <span className="font-semibold tabular-nums">{`${sign}${formatIDR(total.replace('-', ''))}`}</span>
    </span>
  );
}

/** "Today · Thu, Dec 3" / "Yesterday · Wed, Dec 2" / "Tue, Nov 3": weekday, day and month, locale aware. */
function DayHeading({ date, locale, today, yesterday }: { date: string; locale: string; today: string; yesterday: string }) {
  const { text, relative } = friendlyDay(date, locale);
  return (
    <h3 className="flex min-w-0 items-baseline gap-1.5 truncate text-[0.8125rem] font-semibold text-muted">
      {relative && <span className="text-text">{relative === 'today' ? today : yesterday}<span aria-hidden className="ml-1.5 font-normal text-muted">·</span></span>}
      <span className="truncate">{text}</span>
    </h3>
  );
}

export function TransactionTable({ transactions, onDelete, onUpdate, isOwner, isGroup, layout = 'wide', filtered, onClearFilters, onAdd, partialEdges }: Props) {
  const t = useTranslations('transactions');
  const h = useTranslations('hierarchy');
  const locale = useLocale() as CategoryLocale;
  const accountId = useAccountId();
  const [error, setError] = useState('');
  const currentAccount = useRef(accountId);
  currentAccount.current = accountId;
  const [cats, setCats] = useState<Category[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogTick, setCatalogTick] = useState(0);
  const editRevision = useRef(0);
  const catalogAccount = useRef('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<Transaction | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({
    description: '',
    amount: '',
    type: 'expense',
    date: '',
    category_id: '',
  });
  const [saving, setSaving] = useState(false);
  const groups = useMemo(() => groupByDate(transactions), [transactions]);

  useEffect(() => {
    if (catalogAccount.current !== accountId) {
      catalogAccount.current = accountId; editRevision.current++; setEditing(null); setCats([]); setError(''); setSaving(false); setDeleting(null); setConfirming(null);
    }
    if (!accountId) return;
    const controller = new AbortController(); setCatalogLoading(true); setCatalogError(false);
    fetch('/api/categories?include_inactive=true&account_id=' + accountId, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { if (!controller.signal.aborted && Array.isArray(data)) setCats(data); })
      .catch(() => { if (!controller.signal.aborted) setCatalogError(true); })
      .finally(() => { if (!controller.signal.aborted) setCatalogLoading(false); });
    return () => controller.abort();
  }, [accountId, catalogTick]);

  function startEdit(txn: Transaction) {
    editRevision.current++;
    setSaving(false);
    setEditing(txn.id);
    setError('');
    setEditForm({
      description: txn.description,
      amount: String(txn.amount),
      type: txn.type,
      date: txn.date.slice(0, 10),
      category_id: txn.category_id ?? '',
    });
  }

  async function saveEdit(id: string) {
    setSaving(true); setError('');
    const account = accountId;
    const revision = editRevision.current;
    const original = transactions.find(txn => txn.id === id);
    try {
      const res = await fetch('/api/transactions/' + id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: editForm.description, amount: editForm.amount, type: editForm.type, date: editForm.date,
          ...((editForm.category_id || null) !== original?.category_id || editForm.type !== original?.type ? { category_id: editForm.category_id || null } : {}),
        }),
      });
      if (!res.ok) { if (res.status === 409 && account === currentAccount.current && revision === editRevision.current) { setError(h('editConflict')); return; } throw new Error(); }
      const updated = await res.json();
      if (account !== currentAccount.current || revision !== editRevision.current) return;
      onUpdate(updated); setEditing(null);
    } catch { if (account === currentAccount.current && revision === editRevision.current) setError(h('saveFailed')); }
    finally { if (account === currentAccount.current && revision === editRevision.current) setSaving(false); }
  }

  // The native confirm() is replaced by a Sheet; everything after the user's yes is unchanged.
  async function handleDelete(id: string) {
    const account = accountId; setDeleting(id); setError('');
    try {
      const response = await fetch('/api/transactions/' + id, { method: 'DELETE' });
      if (!response.ok) throw new Error();
      if (account === currentAccount.current) onDelete(id);
    } catch { if (account === currentAccount.current) setError(h('saveFailed')); }
    finally { if (account === currentAccount.current) setDeleting(null); }
  }

  if (!transactions.length)
    return filtered ? (
      <EmptyState
        variant="filtered" icon="search" title={t('emptyFiltered')} hint={t('emptyFilteredHint')}
        action={onClearFilters && <Key onClick={onClearFilters}>{t('clearFilters')}</Key>}
        className="my-3"
      />
    ) : (
      <EmptyState
        icon="transactions" title={t('empty')} hint={t('emptyHint')}
        action={onAdd && <Key variant="ink" onClick={onAdd}><Icon name="plus" strokeWidth={2.2} />{h('addTransaction')}</Key>}
        className="my-3"
      />
    );

  const label = (txn: Transaction) => rowLabelOf(txn, locale, txn.id);
  const original = transactions.find(txn => txn.id === editing);
  const history = [original?.parent, original?.categories].filter((c): c is Category => !!c && !cats.some(option => option.id === c.id));
  const editor = (id: string, as: 'wide' | 'narrow') => (
    <TransactionEditor
      layout={as} form={editForm} onChange={setEditForm} categories={[...cats, ...history]} original={original} locale={locale}
      saving={saving} selectorDisabled={saving || catalogLoading || catalogError} error={error}
      onSave={() => saveEdit(id)} onCancel={() => { editRevision.current++; setEditing(null); }}
      heading={original ? label(original) : undefined}
      meta={original ? [formatDate(original.date, locale), isGroup && original.recorded_by_name].filter(Boolean).join(' · ') : undefined}
      // Phone: delete lives in the edit sheet (mock); it hands over to the same confirm sheet.
      onDelete={as === 'narrow' && isOwner !== false && original ? () => { editRevision.current++; setEditing(null); setConfirming(original); } : undefined}
    />
  );

  return (
    <div>
      {error && !(editing && layout === 'narrow') && <p role="alert" className="p-3 text-sm text-accent-text">{error}</p>}
      {catalogLoading && editing && <p role="status" className="p-3 text-sm text-muted">{h('loading')}</p>}
      {catalogError && <div role="alert" className="flex flex-wrap items-center gap-3 p-3 text-sm text-accent-text">{h('loadFailed')} <Key onClick={() => setCatalogTick(n => n + 1)}>{h('retry')}</Key></div>}
      {groups.map((group, gi) => (
        <section key={`${group.date}-${gi}`} aria-label={formatDate(group.date, locale)}>
          <header className="flex items-center justify-between gap-3 pt-3.5 pb-1.5 md:pt-4 md:pb-2">
            <DayHeading date={group.date} locale={locale} today={t('today')} yesterday={t('yesterday')} />
            {!(partialEdges && (gi === 0 || gi === groups.length - 1)) && (
              <DayTotal total={group.total} label={t('dayTotal')} />
            )}
          </header>
          <ul>
            {group.rows.map(txn => (
              <li key={txn.id} className="border-t border-line-soft py-2.5">
                {editing === txn.id && layout === 'wide' ? editor(txn.id, 'wide') : (() => {
                  const chip = (
                    <Chip tone={txn.categories ? tone(txn.categories.id) : 5}>
                      {txn.categories ? categoryPath(txn.categories, txn.parent ? [txn.parent, txn.categories] : [txn.categories], locale) : h('uncategorized')}
                    </Chip>
                  );
                  const people = isGroup && (txn.recorded_by_name || txn.edited_by_name) && (
                    <span className="flex min-w-0 flex-wrap gap-x-2 text-xs text-muted">
                      {txn.recorded_by_name && <span>{t('recordedBy', { name: txn.recorded_by_name })}</span>}
                      {txn.edited_by_name && <span>{t('editedBy', { name: txn.edited_by_name })}</span>}
                    </span>
                  );
                  const wide = layout === 'wide';
                  return (
                    <div className={wide ? 'grid grid-cols-[minmax(0,1fr)_11rem_9.5rem_5.5rem] items-center gap-3.5' : 'grid grid-cols-[minmax(0,1fr)_7.75rem] items-center gap-3'}>
                      <div className="flex min-w-0 items-center gap-3">
                        {isGroup && txn.recorded_by_name && (
                          <span data-avatar aria-hidden className={cn('avatar', txn.recorded_by_name.trim().charCodeAt(0) % 2 === 0 && 'avatar-soft')}>
                            {txn.recorded_by_name.trim().charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{txn.description}</p>
                          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            {!wide && chip}
                            {people}
                          </div>
                        </div>
                      </div>
                      {wide && <div className="min-w-0">{chip}</div>}
                      <div className={wide ? 'contents' : 'flex flex-col items-end'}>
                        <Amount value={txn.amount} kind={txn.type === 'income' ? 'income' : 'expense'} className="justify-self-end text-sm font-semibold" />
                        <div className="-mr-2 flex justify-self-end">
                          <Key variant="ghost" onClick={() => startEdit(txn)} aria-label={t('editRow', { description: label(txn) })} className="px-0">
                            <Icon name="edit" />
                          </Key>
                          {wide && isOwner !== false && (
                            <Key variant="ghost" onClick={() => setConfirming(txn)} disabled={deleting === txn.id} aria-busy={deleting === txn.id || undefined} aria-label={t('deleteRow', { description: label(txn) })} className="px-0">
                              <Icon name="trash" />
                            </Key>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {editing && layout === 'narrow' && editor(editing, 'narrow')}
      <DeleteConfirm
        open={!!confirming} description={confirming?.description ?? ''} amount={confirming?.amount ?? '0.00'} kind={confirming?.type === 'income' ? 'income' : 'expense'}
        title={t('deleteConfirmTitle')} message={t('confirmDelete')} deleteLabel={t('delete')} cancelLabel={h('cancel')} cancelRef={cancelRef}
        onCancel={() => setConfirming(null)}
        onConfirm={() => { const id = confirming?.id; setConfirming(null); if (id) handleDelete(id); }}
      />
    </div>
  );
}
