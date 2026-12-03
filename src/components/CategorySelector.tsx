'use client';
import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { categoryLabel, selectableCategories, type Category, type CategoryLocale, type CategoryType } from '@/lib/categories';
import { Select, type SelectOption } from '@/ui/Select';
import { cn } from '@/lib/cn';

interface Props {
  categories: Category[];
  type: CategoryType;
  value: string | null;
  onChange: (id: string | null) => void;
  locale: CategoryLocale;
  disabled?: boolean;
  historicalValue?: Category | null;
  /** Trigger classes (height and radius follow the form it sits in). */
  className?: string;
  labelClassName?: string;
}

export function CategorySelector({ categories, type, value, onChange, locale, disabled, historicalValue, className, labelClassName }: Props) {
  const id = useId();
  const t = useTranslations('hierarchy');
  const options = selectableCategories(categories, type);
  const retained = historicalValue?.id === value && !options.some(c => c.id === value) ? historicalValue : null;
  const label = (category: Category) => {
    const parent = categories.find(c => c.id === category.parent_id);
    return parent ? `${categoryLabel(parent, locale)} / ${categoryLabel(category, locale)}` : categoryLabel(category, locale);
  };
  // Flat list: each root followed by its children as "Root / Child" (a group heading would repeat the root).
  const entries: SelectOption[] = [
    { value: '', label: t('none') },
    ...(retained ? [{ value: retained.id, label: `${label(retained)} (${t('inactive')})` }] : []),
    ...options.filter(c => !c.parent_id).flatMap(root => [
      { value: root.id, label: categoryLabel(root, locale) },
      ...options.filter(c => c.parent_id === root.id).map(child => ({ value: child.id, label: label(child) })),
    ]),
  ];
  return <div className="flex min-w-0 flex-col gap-1.5">
    <label htmlFor={id} className={cn('text-xs font-semibold text-muted', labelClassName)}>{t('category')}</label>
    <Select id={id} value={value ?? ''} disabled={disabled} onValueChange={v => onChange(v || null)} options={entries} className={className} />
  </div>;
}
