'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AccountSwitcher } from '@/components/AccountSwitcher';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';
import { Key } from '@/ui/Key';
import { cn } from '@/lib/cn';
import { foldedCookie } from '@/lib/sidebar-state';
import { NavItems } from './NavItems';

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-control bg-key-ink text-sm font-bold text-[var(--on-key)]">F</span>
      <span className="fold-hide text-sm font-semibold tracking-tight">FinanceBot</span>
    </div>
  );
}

// One sidebar instance: fixed at >=768px (256px, 80px folded), off-canvas drawer below.
// A single mount keeps AccountSwitcher's module-level store and element ids unique.
export function AppShell({ initialFolded, children }: { initialFolded: boolean; children: ReactNode }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [folded, setFolded] = useState(initialFolded);
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function toggleFold() {
    const next = !folded;
    setFolded(next);
    document.cookie = foldedCookie(next);
  }

  return (
    <div className="min-h-screen bg-ground text-text md:flex">
      {open && <div aria-hidden className="shell-backdrop md:hidden" onClick={() => setOpen(false)} />}
      <aside className="shell-side" data-open={open} data-folded={folded} aria-label={t('primary')}>
        <div className={cn('flex items-center justify-between gap-2 p-4', folded && 'md:justify-center')}>
          <Brand />
          <Key aria-label={t('close')} className="md:hidden" onClick={() => setOpen(false)}>
            <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </Key>
        </div>
        <div className="fold-hide px-3 pb-3"><AccountSwitcher /></div>
        <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
          <NavItems variant="sidebar" folded={folded} />
        </nav>
        <div className="flex flex-col gap-2 p-3">
          <div className="fold-hide"><LanguageSwitcher /></div>
          <SignOutButton />
          <Key
            aria-label={folded ? t('unfold') : t('fold')}
            aria-pressed={folded}
            className="hidden md:inline-flex"
            onClick={toggleFold}
          >
            <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn(folded && 'rotate-180')}><path d="m15 6-6 6 6 6" /></svg>
            <span className="fold-hide">{folded ? t('unfold') : t('fold')}</span>
          </Key>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 p-3 md:hidden">
          <Key aria-label={t('menu')} aria-expanded={open} onClick={() => setOpen(true)}>
            <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </Key>
          <Brand />
        </header>
        <main className="min-w-0 flex-1 p-4 pb-28 md:p-8">{children}</main>
      </div>

      <nav aria-label={t('primary')} className="shell-tabs md:hidden">
        <NavItems variant="tabs" />
      </nav>
    </div>
  );
}
