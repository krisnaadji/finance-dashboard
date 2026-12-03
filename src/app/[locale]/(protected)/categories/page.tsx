'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useAccountId, useAccountRole } from '@/components/AccountSwitcher';
import { categoryLabel, type Category, type CategoryLocale, type CategoryType } from '@/lib/categories';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { StatChip } from '@/ui/Chip';
import type { Summary } from '@/lib/reporting-contract';
import { canApplyTranslation, type CategoryFormRevision } from '@/lib/category-form-state';
import { parseAmount } from '@/lib/financial-validation';
import { startOfMonth, today } from '@/lib/utils';
import { CategoryList } from '@/components/categories/CategoryList';
import type { Budget } from '@/lib/budget-state';
import { CategoryForm } from '@/components/categories/CategoryForm';
import { Key } from '@/ui/Key';
import { Sheet } from '@/ui/Sheet';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { PageShell } from '@/ui/PageShell';

const blank = { name_id: '', name_en: '', parent_id: '', type: 'expense' as CategoryType, budget: '' };

export default function CategoriesPage() {
  const t = useTranslations('hierarchy');
  const locale = useLocale() as CategoryLocale;
  const accountId = useAccountId();
  const owner = useAccountRole() === 'owner';
  const [cats, setCats] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState(blank);
  const [source, setSource] = useState<CategoryLocale>('id');
  const [editing, setEditing] = useState<Category | null>(null);
  const [opened, setOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [removing, setRemoving] = useState<Category | null>(null);
  const [formError, setFormError] = useState('');
  const [translationError, setTranslationError] = useState('');
  const revision = useRef(0);
  const targetRevision = useRef(0);
  const formSnapshot = useRef<CategoryFormRevision>({ accountId, revision: 0, targetRevision: 0, source, target: source === 'id' ? 'en' : 'id', sourceText: '', parentId: null });
  formSnapshot.current = { accountId, revision: revision.current, targetRevision: targetRevision.current, source, target: source === 'id' ? 'en' : 'id', sourceText: form[source === 'id' ? 'name_id' : 'name_en'].trim(), parentId: form.parent_id || null };
  const request = useRef<AbortController | null>(null);
  const currentAccount = useRef(accountId);
  currentAccount.current = accountId;
  const loadKey = `${accountId}|${locale}|${tick}`;
  const currentLoad = useRef(loadKey); currentLoad.current = loadKey;
  function cancelSuggestion() { revision.current++; formSnapshot.current.revision = revision.current; request.current?.abort(); setTranslating(false); }
  function close() { cancelSuggestion(); setOpened(false); setEditing(null); setSaving(false); }
  function change(next: Partial<typeof blank>) {
    if (Object.hasOwn(next, source === 'id' ? 'name_en' : 'name_id')) targetRevision.current++;
    cancelSuggestion(); setForm(f => ({ ...f, ...next }));
  }
  useEffect(() => {
    cancelSuggestion();
    setOpened(false); setEditing(null); setCats([]); setBudgets([]); setSummary(null); setSaving(false);
    if (!accountId) return;
    const controller = new AbortController(); const requested = loadKey;
    setLoading(true); setError('');
    const load = async (url: string) => { const r = await fetch(url, { signal: controller.signal }); if (!r.ok) throw new Error(); return r.json(); };
    Promise.all([
      load(`/api/categories?account_id=${accountId}&include_inactive=true`),
      load(`/api/budgets?account_id=${accountId}`),
      load(`/api/summary?account_id=${accountId}&from=${startOfMonth()}&to=${today()}`),
    ]).then(([c, b, s]) => { if (!controller.signal.aborted && currentLoad.current === requested) { setCats(c); setBudgets(b); setSummary(s); } })
      .catch(() => { if (!controller.signal.aborted && currentLoad.current === requested) setError(t('loadFailed')); })
      .finally(() => { if (!controller.signal.aborted && currentLoad.current === requested) setLoading(false); });
    return () => { controller.abort(); request.current?.abort(); revision.current++; };
  }, [accountId, tick, loadKey, t]);
  function open(category?: Category) {
    cancelSuggestion(); setSaving(false); setEditing(category ?? null); setFormError(''); setTranslationError(''); setSource(locale);
    setForm(category ? { name_id: category.name_id ?? '', name_en: category.name_en ?? '', parent_id: category.parent_id ?? '', type: category.type, budget: budgets.find(b => b.category_id === category.id)?.amount ?? '' } : blank);
    setOpened(true);
  }
  async function suggest() {
    cancelSuggestion();
    const text = form[source === 'id' ? 'name_id' : 'name_en'].trim();
    if (!text) { setTranslationError(t('nameRequired')); return; }
    const controller = new AbortController(); request.current = controller;
    const snapshot = { ...formSnapshot.current, revision: revision.current, targetRevision: targetRevision.current };
    const account = accountId;
    setTranslating(true); setTranslationError('');
    try {
      const response = await fetch('/api/categories/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal, body: JSON.stringify({ account_id: account, name: text, source, target: source === 'id' ? 'en' : 'id' }) });
      const body = await response.json();
      if (!canApplyTranslation(snapshot, formSnapshot.current, controller.signal.aborted)) return;
      if (!response.ok || typeof body.translation !== 'string' || !body.translation.trim()) throw new Error();
      setForm(f => ({ ...f, [snapshot.target === 'id' ? 'name_id' : 'name_en']: body.translation }));
    } catch { if (canApplyTranslation(snapshot, formSnapshot.current, controller.signal.aborted)) setTranslationError(t('translationFailed')); }
    finally { if (snapshot.revision === revision.current) setTranslating(false); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); cancelSuggestion(); setFormError('');
    if ((!editing || editing.is_custom) && !form.name_id.trim() && !form.name_en.trim()) { setFormError(t('nameRequired')); return; }
    const rootExpense = form.type === 'expense' && !form.parent_id;
    const budget = parseAmount(form.budget);
    const clearBudget = !form.budget.trim() || /^0+(?:\.0{1,2})?$/.test(form.budget.trim());
    if (editing && rootExpense && !clearBudget && budget === null) { setFormError(t('budgetInvalid')); return; }
    const existingBudget = editing ? budgets.find(b => b.category_id === editing.id) : undefined;
    const budgetChanged = editing && rootExpense && (clearBudget ? !!existingBudget : budget !== parseAmount(existingBudget?.amount));
    setSaving(true); const account = accountId; const saveRevision = revision.current; let labelsSaved = false;
    const isCurrent = () => account === currentAccount.current && saveRevision === revision.current;
    try {
      if (!editing || editing.is_custom) {
        const r = await fetch('/api/categories', { method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(editing ? { id: editing.id } : { account_id: account, type: form.type, parent_id: form.parent_id || null }), name_id: form.name_id.trim() || null, name_en: form.name_en.trim() || null }) });
        if (!r.ok) throw new Error();
        const category = await r.json(); labelsSaved = true;
        if (!isCurrent()) return;
        setCats(cs => editing ? cs.map(c => c.id === editing.id ? category : c) : [...cs, category]);
      }
      if (editing && budgetChanged) {
        const existing = existingBudget;
        let response: Response | undefined;
        if (!clearBudget) response = await fetch('/api/budgets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account_id: account, category_id: editing.id, amount: budget }) });
        else if (existing) response = await fetch(`/api/budgets?id=${existing.id}`, { method: 'DELETE' });
        if (response && !response.ok) { if (isCurrent()) setFormError(t(labelsSaved ? 'budgetPartialFailure' : 'saveFailed')); return; }
        if (response && !clearBudget) { const b = await response.json(); if (isCurrent()) setBudgets(bs => [...bs.filter(x => x.category_id !== editing.id), b]); }
        else if (isCurrent()) setBudgets(bs => bs.filter(x => x.category_id !== editing.id));
      }
      if (isCurrent()) { setSaving(false); close(); }
    } catch { if (isCurrent()) setFormError(t(labelsSaved && editing && rootExpense ? 'budgetPartialFailure' : 'saveFailed')); }
    finally { if (isCurrent()) setSaving(false); }
  }
  async function remove(category: Category) {
    setRemoving(null);
    const account = accountId;
    try { const r = await fetch(`/api/categories?id=${category.id}`, { method: 'DELETE' }); if (!r.ok) throw new Error(); if (account === currentAccount.current) setCats(cs => cs.map(c => c.id === category.id ? { ...c, is_active: false } : c)); }
    catch { if (account === currentAccount.current) setError(t('saveFailed')); }
  }
  const parents = cats.filter(c => c.is_active && !c.parent_id && c.type === form.type && c.code !== 'salary');
  return <PageShell>
    <PageHeader
      title={t('categories')}
      subtitle={!loading && !error ? <StatChip icon={<Icon name="categories" size={14} />}>{t('categoryCount', { count: cats.length })}</StatChip> : undefined}
      actions={owner && (
        <Key variant="ink" onClick={() => open()} disabled={!accountId || loading || !!error} aria-label={t('addCategory')} className="max-md:px-0 md:px-5">
          <Icon name="plus" strokeWidth={2.2} />
          <span className="max-md:sr-only">{t('addCategory')}</span>
        </Key>
      )}
    />
    <CategoryList cats={cats} budgets={budgets} summary={summary} owner={owner} locale={locale} loading={loading} error={error} onRetry={() => setTick(n => n + 1)} onEdit={open} onRemove={setRemoving} onAdd={type => { open(); setForm(f => ({ ...f, type })); }} />
    <p className="inset mt-4 px-4 py-3 text-xs text-muted md:mt-5 md:px-6.5">{t('legacyBudgetNote')}</p>
    <ConfirmSheet
      open={!!removing && owner} title={t('deactivateTitle')} message={t('confirmDelete')} name={removing ? categoryLabel(removing, locale) : undefined}
      confirmLabel={t('delete')} cancelLabel={t('cancel')} onConfirm={() => removing && remove(removing)} onCancel={() => setRemoving(null)}
    />
    {/* Dismissal (Escape, backdrop) is ignored while saving, like the Cancel key. */}
    <Sheet open={opened && owner} onOpenChange={o => { if (!o && !saving) close(); }} title={t(editing ? 'edit' : 'addCategory')}>
      <CategoryForm
        editing={editing} form={form} source={source} parents={parents} saving={saving} translating={translating}
        translationError={translationError} formError={formError} locale={locale}
        onSource={l => { cancelSuggestion(); setSource(l); }} onChange={change} onSuggest={suggest} onSubmit={save} onCancel={close}
      />
    </Sheet>
  </PageShell>;
}
