import type { ReactNode } from 'react';

type Props = { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode };

// Page title row. Under 768px it shares the row with the shell's menu key (pl-13.5 clears it)
// and the subtitle sits above the title; from 768px the title leads.
export function PageHeader({ title, subtitle, actions }: Props) {
  return (
    <header className="mb-4 flex min-h-11 items-center gap-3 pl-13.5 md:mb-5.5 md:pl-0">
      <div className="flex min-w-0 flex-1 flex-col-reverse leading-tight md:flex-col">
        <h1 className="truncate text-xl font-semibold tracking-tight md:text-[1.625rem]">{title}</h1>
        {subtitle && <div className="flex min-w-0 flex-wrap items-center gap-1.5 pb-1.5 text-xs text-muted md:mt-1.5 md:pb-0 md:text-sm">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
    </header>
  );
}
