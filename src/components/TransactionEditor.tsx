'use client';
import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { CategorySelector } from '@/components/CategorySelector';
import type { Category, CategoryLocale, CategoryType } from '@/lib/categories';
import { Input } from '@/ui/Field';
import { AmountInput, FormField } from '@/ui/FormField';
import { Icon } from '@/ui/Icon';
import { Key } from '@/ui/Key';
import { Segmented } from '@/ui/Segmented';
import { Select } from '@/ui/Select';
import { Sheet } from '@/ui/Sheet';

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
  /** Row being edited, for the "Editing · …" line (wide) and the sheet title (narrow). */
  heading?: string;
  /** Date (and who recorded it) for the heading. */
  meta?: string;
  /** Narrow only: the sheet's delete key (owner). Opens the existing confirm. */
  onDelete?: () => void;
}

// Presentational: all state and saving stay in TransactionTable. A render of this component never remounts
// inputs on keystroke because it is a stable component, not defined inside another.
export function TransactionEditor({ layout, form, onChange, categories, original, locale, saving, selectorDisabled, error, onSave, onCancel, heading, meta, onDelete }: Props) {
  const t = useTranslations('transactions');
  const h = useTranslations('hierarchy');
  const id = useId();
  const set = (patch: Partial<EditForm>) => onChange(f => ({ ...f, ...patch }));
  const typeOptions = [{ value: 'expense', label: `− ${t('expense')}` }, { value: 'income', label: `+ ${t('income')}` }];
  const setType = (type: string) => set({ type, category_id: '' });

  if (layout === 'wide') {
    // Mock inline row: a pressed well, accent "Editing" line, raised fields, ink Save + plain Cancel.
    return (
      <fieldset disabled={saving} data-layout="wide" className="inset my-1 min-w-0 border-0 px-4.5 py-4">
        {heading && <p className="mb-3 truncate text-[0.8125rem] font-semibold text-accent-text">{t('editingRow', { description: heading, date: meta ?? '' })}</p>}
        <div className="grid grid-cols-2 items-end gap-2.5 lg:grid-cols-[8.75rem_9.5rem_8.25rem_minmax(0,1fr)_auto]">
          <FormField label={t('date')} htmlFor={`${id}-date`}>
            <Input id={`${id}-date`} type="date" value={form.date} onChange={e => set({ date: e.target.value })} className="field-raised appearance-none" />
          </FormField>
          <FormField label={t('amount')} htmlFor={`${id}-amount`}>
            <Input id={`${id}-amount`} inputMode="decimal" value={form.amount} onChange={e => set({ amount: e.target.value })} className="field-raised tabular-nums" />
          </FormField>
          <FormField label={t('type')} htmlFor={`${id}-type`}>
            <Select id={`${id}-type`} value={form.type} onValueChange={setType} options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }]} />
          </FormField>
          <CategorySelector categories={categories} type={form.type as CategoryType} value={form.category_id || null} onChange={value => set({ category_id: value ?? '' })} locale={locale} historicalValue={original?.categories} disabled={selectorDisabled} />
          <div className="col-span-2 flex gap-2 lg:col-span-1">
            <Key variant="ink" onClick={onSave} disabled={saving} className="flex-1 px-5.5 lg:flex-none">{h(saving ? 'saving' : 'save')}</Key>
            <Key onClick={onCancel} disabled={saving} className="flex-1 lg:flex-none">{h('cancel')}</Key>
          </div>
        </div>
        <FormField label={t('description')} htmlFor={`${id}-desc`} className="mt-2.5">
          <Input id={`${id}-desc`} value={form.description} onChange={e => set({ description: e.target.value })} className="field-raised" />
        </FormField>
      </fieldset>
    );
  }

  // Mock bottom sheet: ink type switch, large Rp amount, date + category, description, delete / cancel / save.
  return (
    <Sheet open onOpenChange={o => { if (!o && !saving) onCancel(); }} title={heading || t('editTitle')} meta={meta}>
      <fieldset disabled={saving} data-layout="narrow" className="flex min-w-0 flex-col gap-3.5 border-0 p-0">
        <Segmented ariaLabel={t('type')} value={form.type} onChange={setType} options={typeOptions} fill tone="ink" />
        <FormField label={t('amount')} htmlFor={`${id}-amount`}>
          <AmountInput id={`${id}-amount`} inputMode="decimal" value={form.amount} onChange={e => set({ amount: e.target.value })} />
        </FormField>
        <div className="grid grid-cols-2 gap-2.5">
          <FormField label={t('date')} htmlFor={`${id}-date`}>
            <Input id={`${id}-date`} type="date" value={form.date} onChange={e => set({ date: e.target.value })} className="h-12.5 appearance-none rounded-well text-[0.9375rem]" />
          </FormField>
          <CategorySelector categories={categories} type={form.type as CategoryType} value={form.category_id || null} onChange={value => set({ category_id: value ?? '' })} locale={locale} historicalValue={original?.categories} disabled={selectorDisabled} className="min-h-12.5 rounded-well" />
        </div>
        <FormField label={t('description')} htmlFor={`${id}-desc`}>
          <Input id={`${id}-desc`} value={form.description} onChange={e => set({ description: e.target.value })} className="h-12.5 rounded-well text-[0.9375rem]" />
        </FormField>
        {error && <p role="alert" className="text-sm text-accent-text">{error}</p>}
        <div className="mt-0.5 flex items-center gap-2.5">
          {onDelete && (
            <Key onClick={onDelete} disabled={saving} aria-label={t('delete')} className="size-12.5 rounded-well px-0 text-expense">
              <Icon name="trash" size={19} />
            </Key>
          )}
          <Key onClick={onCancel} disabled={saving} className="min-h-12.5 flex-1 rounded-well text-[0.9375rem]">{h('cancel')}</Key>
          <Key variant="ink" onClick={onSave} disabled={saving} className="min-h-12.5 flex-1 rounded-well text-[0.9375rem]">{h(saving ? 'saving' : 'save')}</Key>
        </div>
      </fieldset>
    </Sheet>
  );
}
