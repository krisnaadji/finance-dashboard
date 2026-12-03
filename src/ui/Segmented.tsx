'use client';

type Props<T extends string> = {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
  fill?: boolean;
};

export function Segmented<T extends string>({ value, onChange, options, ariaLabel, fill }: Props<T>) {
  return (
    <div role="group" aria-label={ariaLabel} className={fill ? 'seg seg-fill gap-1 p-1' : 'seg inline-flex gap-1 p-1'}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={fill ? 'seg-item min-h-11 px-2 text-sm font-medium md:px-4 md:whitespace-nowrap' : 'seg-item min-h-11 px-3.5 text-sm font-medium'}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
