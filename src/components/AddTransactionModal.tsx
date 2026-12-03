'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CategorySelector } from '@/components/CategorySelector';
import { categoryLabel, categoryPath, type Category, type CategoryLocale } from '@/lib/categories';
import { parseAmount } from '@/lib/financial-validation';
import { formatIDR, today } from '@/lib/utils';
import { Sheet } from '@/ui/Sheet';
import { Key } from '@/ui/Key';
import { Input } from '@/ui/Field';
import { AmountInput, FormField } from '@/ui/FormField';
import { Segmented } from '@/ui/Segmented';

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: string;
  type: string;
  categories: Category | null;
  parent: Category | null;
  category_id?: string | null;
  categoryProjectionError?: 'dependency_unavailable';
  recorded_by_name?: string;
  recorded_by_phone?: string;
  edited_by_name?: string;
}

interface BudgetWarning {
  category_name: string;
  category: Category;
  spent: string;
  limit: string;
  pct: number;
  over: boolean;
}

interface Props {
  accountId: string;
  open: boolean;
  onClose: () => void;
  onCreated: (txn: Transaction) => void;
}

export function AddTransactionModal({ accountId, open, onClose, onCreated }: Props) {
  const t = useTranslations('addTransaction');
  const h = useTranslations('hierarchy');
  const d = useTranslations('dashboard');
  const titleId = useId();
  const requestRevision = useRef(0);
  const scope = useRef({ accountId, open });
  scope.current = { accountId, open };
  const locale = useLocale() as CategoryLocale;

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');

  const [cats, setCats] = useState<Category[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogTick, setCatalogTick] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [categoryUnavailable, setCategoryUnavailable] = useState(false);
  const [warning, setWarning] = useState<BudgetWarning | null>(null);
  const [successTxn, setSuccessTxn] = useState<Transaction | null>(null);

  useEffect(() => {
    setCats([]);
    setCategoryId('');
    if (!open || !accountId) return;
    const controller = new AbortController(); setCatalogLoading(true); setCatalogError(false);
    fetch('/api/categories?include_inactive=true&account_id=' + accountId, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { if (!controller.signal.aborted && scope.current.accountId === accountId && scope.current.open && Array.isArray(data)) setCats(data); })
      .catch(() => { if (!controller.signal.aborted) setCatalogError(true); })
      .finally(() => { if (!controller.signal.aborted) setCatalogLoading(false); });
    return () => controller.abort();
  }, [open, accountId, catalogTick]);

  // Reset form every time the modal opens fresh
  useEffect(() => {
    requestRevision.current++;
    if (!open) return;
    setType('expense');
    setDate(today());
    setAmount('');
    setCategoryId('');
    setDescription('');
    setSaving(false);
    setError('');
    setSavedNotice(''); setCategoryUnavailable(false);
    setWarning(null);
    setSuccessTxn(null);
  }, [open, accountId]);

  // When type changes, clear the selected category if it no longer matches
  useEffect(() => {
    if (!categoryId) return;
    const cat = cats.find((c) => c.id === categoryId);
    if (cat && cat.type !== type) setCategoryId('');
  }, [type, categoryId, cats]);

  // Escape, focus trap and focus return come from Sheet (Base UI). Unmount while open must still
  // invalidate an in-flight save, as the old keydown effect's cleanup did.
  useEffect(() => () => { requestRevision.current++; }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const amt = parseAmount(amount);
    if (amt === null) {
      setError(t('amountInvalid'));
      return;
    }
    setSaving(true);
    const revision = ++requestRevision.current;
    const isCurrent = () => revision === requestRevision.current && scope.current.open && scope.current.accountId === accountId;
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          account_id: accountId,
          type,
          amount: amt,
          date,
          description,
          category_id: categoryId || null,
        }),
      });
      const data = await res.json();
      if (!isCurrent()) return;
      if (!res.ok) {
        setError(data.error ?? t('saveFailed'));
        setSaving(false);
        return;
      }
      onCreated(data.transaction);
      if (data.budgetWarning || data.budgetWarningError || data.categoryProjectionError) {
        setWarning(data.budgetWarning ?? null);
        setCategoryUnavailable(!!data.categoryProjectionError);
        setSavedNotice([data.categoryProjectionError ? h('savedCategoryUnavailable') : '', data.budgetWarningError ? h('budgetWarningUnavailable') : ''].filter(Boolean).join(' '));
        setSuccessTxn(data.transaction); setSaving(false); return;
      }
      // Otherwise just close
      setSaving(false);
      onClose();
    } catch {
      if (isCurrent()) { setError(t('saveFailed')); setSaving(false); }
    }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o && !saving) onClose(); }} title={t('title')}>
      {/* Budget warning banner (shown after a successful save) */}
      {warning && successTxn && (
        <div role="status" className="mb-4 rounded-control bg-accent-soft p-3 text-sm text-accent-text">
          <p>{t(warning.over ? 'budgetOver' : 'budgetNear', { category: categoryLabel(warning.category, locale), spent: formatIDR(warning.spent), limit: formatIDR(warning.limit), pct: warning.pct })}</p>
          {!categoryUnavailable && <p className="mt-2 break-words">{successTxn.categories ? categoryPath(successTxn.categories, successTxn.parent ? [successTxn.parent, successTxn.categories] : [successTxn.categories], locale) : h('uncategorized')}</p>}
          <div className="mt-3 flex justify-end">
            <Key variant="ink" onClick={onClose}>{d('ok')}</Key>
          </div>
        </div>
      )}
      {successTxn && savedNotice && (
        <div role="status" className="mb-4 space-y-3 text-sm">
          <p>{savedNotice}</p>
          <Key onClick={onClose}>{h('back')}</Key>
        </div>
      )}

      {!successTxn && (
        // Same layout as the phone edit sheet (mock): ink type switch, Rp amount, date + category, description.
        <form onSubmit={handleSubmit}><fieldset disabled={saving} className="flex min-w-0 flex-col gap-3.5 border-0 p-0">
          <Segmented
            value={type}
            onChange={setType}
            ariaLabel={t('type')}
            fill
            tone="ink"
            options={[{ value: 'expense', label: `− ${t('expense')}` }, { value: 'income', label: `+ ${t('income')}` }]}
          />

          <FormField label={t('amount')} htmlFor={`${titleId}-amount`}>
            <AmountInput
              type="number" id={`${titleId}-amount`} inputMode="decimal" min="0" step="any"
              value={amount} onChange={(e) => setAmount(e.target.value)} required placeholder="0"
            />
          </FormField>

          {catalogLoading && <p role="status" className="text-sm text-muted">{h('loading')}</p>}
          {catalogError && <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-accent-text">{h('loadFailed')} <Key onClick={() => setCatalogTick(n => n + 1)}>{h('retry')}</Key></div>}
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label={t('date')} htmlFor={`${titleId}-date`}>
              <Input type="date" id={`${titleId}-date`} value={date} onChange={(e) => setDate(e.target.value)} required className="h-12.5 appearance-none rounded-well text-[0.9375rem]" />
            </FormField>
            <CategorySelector categories={cats} type={type} value={categoryId || null} onChange={id => setCategoryId(id ?? '')} locale={locale} disabled={saving || catalogLoading || catalogError} className="min-h-12.5 rounded-well" />
          </div>

          <FormField label={t('description')} htmlFor={`${titleId}-description`}>
            <Input type="text" id={`${titleId}-description`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('descriptionPlaceholder')} className="h-12.5 rounded-well text-[0.9375rem]" />
          </FormField>

          {error && <p role="alert" className="rounded-control bg-accent-soft px-3 py-2 text-sm text-accent-text">{error}</p>}

          <div className="mt-0.5 flex gap-2.5">
            <Key onClick={onClose} disabled={saving} className="min-h-12.5 flex-1 rounded-well text-[0.9375rem]">{t('cancel')}</Key>
            <Key type="submit" variant="ink" disabled={saving} className="min-h-12.5 flex-1 rounded-well text-[0.9375rem]">{saving ? t('saving') : t('save')}</Key>
          </div>
        </fieldset></form>
      )}
    </Sheet>
  );
}
