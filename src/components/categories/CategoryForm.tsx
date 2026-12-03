'use client';
import { useId, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { categoryLabel, type Category, type CategoryLocale, type CategoryType } from '@/lib/categories';
import { Input } from '@/ui/Field';
import { Select } from '@/ui/Select';
import { Key } from '@/ui/Key';
import { FormField } from '@/ui/FormField';

export interface CategoryFormValues { name_id: string; name_en: string; parent_id: string; type: CategoryType; budget: string }

interface Props {
  editing: Category | null;
  form: CategoryFormValues;
  source: CategoryLocale;
  parents: Category[];
  saving: boolean;
  translating: boolean;
  translationError: string;
  formError: string;
  locale: CategoryLocale;
  onSource: (l: CategoryLocale) => void;
  onChange: (next: Partial<CategoryFormValues>) => void;
  onSuggest: () => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}

export function CategoryForm({ editing, form, source, parents, saving, translating, translationError, formError, locale, onSource, onChange, onSuggest, onSubmit, onCancel }: Props) {
  const t = useTranslations('hierarchy');
  const uid = useId();
  return (
    <form onSubmit={onSubmit}>
      <fieldset disabled={saving} className="m-0 min-w-0 space-y-3 border-0 p-0">
        {(!editing || editing.is_custom) && (
          <>
            <FormField label={t('originalLanguage')} htmlFor={uid + '-src'}>
              <Select id={uid + '-src'} aria-label={t('originalLanguage')} value={source} onValueChange={v => onSource(v as CategoryLocale)} options={[{ value: 'id', label: 'Bahasa Indonesia' }, { value: 'en', label: 'English' }]} />
            </FormField>
            {(['id', 'en'] as const).map(language => (
              <FormField key={language} label={t(language === 'id' ? 'nameId' : 'nameEn')} htmlFor={uid + '-' + language}>
                <Input id={uid + '-' + language} maxLength={120} value={form[language === 'id' ? 'name_id' : 'name_en']} onChange={e => onChange({ [language === 'id' ? 'name_id' : 'name_en']: e.target.value })} />
              </FormField>
            ))}
            <Key className="w-full" onClick={onSuggest} disabled={translating || saving}>{t(translating ? 'translating' : translationError ? 'retryTranslation' : 'suggestTranslation')}</Key>
            {translationError && <p role="alert" className="text-sm text-accent-text">{translationError}</p>}
          </>
        )}
        {!editing && (
          <>
            <FormField label={t('type')} htmlFor={uid + '-type'}>
              <Select id={uid + '-type'} aria-label={t('type')} value={form.type} onValueChange={v => onChange({ type: v as CategoryType, parent_id: '' })} options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }]} />
            </FormField>
            <FormField label={t('parent')} htmlFor={uid + '-parent'}>
              <Select id={uid + '-parent'} aria-label={t('parent')} value={form.parent_id} onValueChange={v => onChange({ parent_id: v })} options={[{ value: '', label: t('root') }, ...parents.map(c => ({ value: c.id, label: categoryLabel(c, locale) }))]} />
            </FormField>
          </>
        )}
        {editing && !editing.parent_id && editing.type === 'expense' && (
          <FormField label={t('monthlyBudget')} htmlFor={uid + '-budget'}>
            <Input id={uid + '-budget'} inputMode="decimal" value={form.budget} onChange={e => onChange({ budget: e.target.value })} />
            <span className="mt-1 block text-xs text-muted">{t('budgetHelp')}</span>
          </FormField>
        )}
        {formError && <p role="alert" className="text-sm text-accent-text">{formError}</p>}
        <div className="flex gap-2">
          <Key type="submit" variant="ink" className="flex-1" disabled={saving}>{t(saving ? 'saving' : 'save')}</Key>
          <Key className="flex-1" onClick={onCancel} disabled={saving}>{t('cancel')}</Key>
        </div>
      </fieldset>
    </form>
  );
}
