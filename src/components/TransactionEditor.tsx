'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { CategorySelector } from '@/components/CategorySelector';
import type { Category, CategoryLocale, CategoryType } from '@/lib/categories';
import { Input, Select } from '@/ui/Field';
import { Key } from '@/ui/Key';
import { Sheet } from '@/ui/Sheet';
import { cn } from '@/lib/cn';

export interface EditForm { description: string; amount: string; type: string; date: string; category_id: string }

interface Props {
  /** wide: inline in the row. narrow: the same form inside a Sheet. */
  layout: 'wide' | 'narrow';
  form: EditForm;
  onChange: (update: (f: EditForm) => EditForm) => void;
  categories: Category[];
  original?: { categories: Category | null };
  locale: CategoryLocale;
  saving: boolean;
  selectorDisabled: boolean;
  error: string;
  onSave: () => void;
  onCancel: () => void;
}

function Field({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn('block min-w-0 text-xs text-muted', className)}>
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

// Presentational: all state and saving stay in TransactionTable. A render of this component never remounts
// inputs on keystroke because it is a stable component, not defined inside another.
export function TransactionEditor({ layout, form, onChange, categories, original, locale, saving, selectorDisabled, error, onSave, onCancel }: Props) {
  const t = useTranslations('transactions');
  const h = useTranslations('hierarchy');
  const narrow = layout === 'narrow';
  const set = (patch: Partial<EditForm>) => onChange(f => ({ ...f, ...patch }));
  const body = (
    <fieldset disabled={saving} data-layout={layout} className={cn('min-w-0 border-0 p-0', narrow ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 gap-3 lg:grid-cols-6')}>
      <Field label={t('description')} className={narrow ? '' : 'col-span-2 lg:col-span-2'}>
        <Input value={form.description} onChange={e => set({ description: e.target.value })} />
      </Field>
      <Field label={t('amount')}>
        <Input inputMode="decimal" value={form.amount} onChange={e => set({ amount: e.target.value })} className="tabular-nums" />
      </Field>
      <Field label={t('date')}>
        <Input type="date" value={form.date} onChange={e => set({ date: e.target.value })} className="max-w-full appearance-none" />
      </Field>
      <Field label={t('type')}>
        <Select value={form.type} onChange={e => set({ type: e.target.value, category_id: '' })}>
          <option value="expense">{t('expense')}</option>
          <option value="income">{t('income')}</option>
        </Select>
      </Field>
      <div className={cn('min-w-0', narrow ? '' : 'col-span-2 lg:col-span-1')}>
        <CategorySelector categories={categories} type={form.type as CategoryType} value={form.category_id || null} onChange={value => set({ category_id: value ?? '' })} locale={locale} historicalValue={original?.categories} disabled={selectorDisabled} />
      </div>
      {narrow && error && <p role="alert" className="text-sm text-accent-text">{error}</p>}
      <div className={cn('flex gap-2', narrow ? '' : 'col-span-2 lg:col-span-6 lg:justify-end')}>
        <Key variant="ink" onClick={onSave} disabled={saving} className="flex-1 lg:flex-none">{h(saving ? 'saving' : 'save')}</Key>
        <Key onClick={onCancel} disabled={saving} className="flex-1 lg:flex-none">{h('cancel')}</Key>
      </div>
    </fieldset>
  );
  if (!narrow) return body;
  return <Sheet open onOpenChange={o => { if (!o && !saving) onCancel(); }} title={t('editTitle')}>{body}</Sheet>;
}
