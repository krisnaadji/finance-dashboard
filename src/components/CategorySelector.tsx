'use client';
import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { categoryLabel, selectableCategories, type Category, type CategoryLocale, type CategoryType } from '@/lib/categories';
import { Select } from '@/ui/Field';

interface Props {
  categories: Category[];
  type: CategoryType;
  value: string | null;
  onChange: (id: string | null) => void;
  locale: CategoryLocale;
  disabled?: boolean;
  historicalValue?: Category | null;
}

export function CategorySelector({ categories, type, value, onChange, locale, disabled, historicalValue }: Props) {
  const id = useId();
  const t = useTranslations('hierarchy');
  const options = selectableCategories(categories, type);
  const retained = historicalValue?.id === value && !options.some(c => c.id === value) ? historicalValue : null;
  const label = (category: Category) => {
    const parent = categories.find(c => c.id === category.parent_id);
    return parent ? `${categoryLabel(parent, locale)} / ${categoryLabel(category, locale)}` : categoryLabel(category, locale);
  };
  return <label htmlFor={id} className="block min-w-0 text-xs text-muted">
    <span className="mb-1 block">{t('category')}</span>
    <span className="relative block">
      <Select id={id} value={value ?? ''} disabled={disabled} onChange={e => onChange(e.target.value || null)} className="appearance-none pr-10">
        <option value="">{t('none')}</option>
        {retained && <option value={retained.id}>{label(retained)} ({t('inactive')})</option>}
        {options.filter(c => !c.parent_id).map(root => <optgroup key={root.id} label={categoryLabel(root, locale)}>
          <option value={root.id}>{categoryLabel(root, locale)}</option>
          {options.filter(c => c.parent_id === root.id).map(child => <option key={child.id} value={child.id}>{label(child)}</option>)}
        </optgroup>)}
      </Select>
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"><path d="m5 7.5 5 5 5-5" /></svg>
    </span>
  </label>;
}
