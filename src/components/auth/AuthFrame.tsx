import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Panel } from '@/ui/Panel';

/** Login and invite sit outside the app shell: a centred panel on the stone ground, no sidebar. */
export function AuthFrame({ children, tagline }: { children: ReactNode; tagline?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ground px-4 py-8 text-text">
      <div className="w-full min-w-0 max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span aria-hidden className="flex size-12 items-center justify-center rounded-control bg-key-ink text-xl font-bold text-[var(--on-key)]">F</span>
          <h1 className="text-2xl font-semibold tracking-tight">FinanceBot</h1>
          {tagline && <p className="text-sm text-muted">{tagline}</p>}
        </div>
        <Panel as="div" className="panel-in min-w-0">{children}</Panel>
        <div className="mx-auto mt-4 max-w-40"><LanguageSwitcher /></div>
      </div>
    </main>
  );
}
