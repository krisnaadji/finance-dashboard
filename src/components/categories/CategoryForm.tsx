'use client';
import type { FormEvent, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { categoryLabel, type Category, type CategoryLocale, type CategoryType } from '@/lib/categories';
import { Input, Select } from '@/ui/Field';
import { Key } from '@/ui/Key';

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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 text-sm"><span className="mb-1 block text-muted">{label}</span>{children}</label>;
}

export function CategoryForm({ editing, form, source, parents, saving, translating, translationError, formError, locale, onSource, onChange, onSuggest, onSubmit, onCancel }: Props) {
  const t = useTranslations('hierarchy');
  return (
    <form onSubmit={onSubmit}>
      <fieldset disabled={saving} className="m-0 min-w-0 space-y-3 border-0 p-0">
        {(!editing || editing.is_custom) && (
          <>
            <Field label={t('originalLanguage')}>
              <Select value={source} onChange={e => onSource(e.target.value as CategoryLocale)}>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </Select>
            </Field>
            {(['id', 'en'] as const).map(language => (
              <Field key={language} label={t(language === 'id' ? 'nameId' : 'nameEn')}>
                <Input maxLength={120} value={form[language === 'id' ? 'name_id' : 'name_en']} onChange={e => onChange({ [language === 'id' ? 'name_id' : 'name_en']: e.target.value })} />
              </Field>
            ))}
            <Key className="w-full" onClick={onSuggest} disabled={translating || saving}>{t(translating ? 'translating' : translationError ? 'retryTranslation' : 'suggestTranslation')}</Key>
            {translationError && <p role="alert" className="text-sm text-accent-text">{translationError}</p>}
          </>
        )}
        {!editing && (
          <>
            <Field label={t('type')}>
              <Select value={form.type} onChange={e => onChange({ type: e.target.value as CategoryType, parent_id: '' })}>
                <option value="expense">{t('expense')}</option>
                <option value="income">{t('income')}</option>
              </Select>
            </Field>
            <Field label={t('parent')}>
              <Select value={form.parent_id} onChange={e => onChange({ parent_id: e.target.value })}>
                <option value="">{t('root')}</option>
                {parents.map(c => <option key={c.id} value={c.id}>{categoryLabel(c, locale)}</option>)}
              </Select>
            </Field>
          </>
        )}
        {editing && !editing.parent_id && editing.type === 'expense' && (
          <Field label={t('monthlyBudget')}>
            <Input inputMode="decimal" value={form.budget} onChange={e => onChange({ budget: e.target.value })} />
            <span className="mt-1 block text-xs text-muted">{t('budgetHelp')}</span>
          </Field>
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
