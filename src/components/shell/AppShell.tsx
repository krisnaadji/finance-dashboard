'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AccountSwitcher } from '@/components/AccountSwitcher';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';
import { Key } from '@/ui/Key';
import { Icon } from '@/ui/Icon';
import { cn } from '@/lib/cn';
import { foldedCookie } from '@/lib/sidebar-state';
import { NavItems } from './NavItems';
import { SalaryCycleCard } from './SalaryCycleCard';
import { ThemeSwitcher } from './ThemeSwitcher';

/** Escape closes the drawer, except inside an open list (account switcher, any Select): that closes only the list. */
export function closesDrawer(e: Pick<KeyboardEvent, 'key' | 'target'>): boolean {
  return e.key === 'Escape' && !(e.target as Element | null)?.closest?.('[role="listbox"]');
}

function Brand({ folded }: { folded: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.75 px-1 pt-1 pb-3.5 md:gap-2.5 md:pt-0.5 md:pb-2.5', folded && 'md:justify-center md:px-0')}>
      <span aria-hidden className="brand-key">F</span>
      <span className="fold-hide text-[1.0625rem] font-semibold tracking-tight md:text-[0.9375rem]">FinanceBot</span>
    </div>
  );
}

// One sidebar instance: sticky at >=768px (256px, 80px folded), off-canvas drawer below.
// A single mount keeps AccountSwitcher's module-level store and element ids unique.
export function AppShell({ initialFolded, children }: { initialFolded: boolean; children: ReactNode }) {
  const t = useTranslations('nav');
  const l = useTranslations('language');
  const pathname = usePathname();
  const [folded, setFolded] = useState(initialFolded);
  const [open, setOpen] = useState(false);

  const asideRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => setOpen(false), [pathname]);
  // Drawer state never outlives the phone layout.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      asideRef.current?.querySelector<HTMLElement>('[data-drawer-close]')?.focus();
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      // Escape inside the account list closes only that list.
      const onKey = (e: KeyboardEvent) => closesDrawer(e) && setOpen(false);
      window.addEventListener('keydown', onKey);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', onKey);
      };
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      headerRef.current?.querySelector<HTMLElement>('button')?.focus();
    }
  }, [open]);

  function toggleFold() {
    const next = !folded;
    setFolded(next);
    document.cookie = foldedCookie(next);
  }

  return (
    <div className="min-h-screen bg-ground text-text md:flex">
      {open && <div aria-hidden className="shell-backdrop md:hidden" onClick={() => setOpen(false)} />}
      <aside
        ref={asideRef}
        className="shell-side"
        data-open={open}
        data-folded={folded}
        aria-label={t('primary')}
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
      >
        <div className="flex items-start justify-between gap-2">
          <Brand folded={folded} />
          <Key data-drawer-close aria-label={t('close')} className="md:hidden" onClick={() => setOpen(false)}>
            <Icon name="close" size={20} strokeWidth={2} />
          </Key>
        </div>
        <AccountSwitcher folded={folded} />
        <nav className="mt-3.5 flex flex-col gap-0.75 md:mt-2 md:gap-0.5">
          <NavItems variant="sidebar" folded={folded} />
        </nav>
        <div className="mt-auto flex flex-col gap-2 pt-2 md:gap-1.5 md:pb-1">
          <SalaryCycleCard />
          <div className="flex flex-col gap-0.5 md:gap-px">
          <button
            type="button"
            aria-label={folded ? t('unfold') : t('fold')}
            aria-pressed={folded}
            className={cn('nav-item hidden w-full md:flex md:min-h-7', folded && 'md:justify-center')}
            onClick={toggleFold}
          >
            <Icon name={folded ? 'unfold' : 'fold'} size={18} />
            <span className="fold-hide">{folded ? t('unfold') : t('fold')}</span>
          </button>
          <div className="fold-hide flex min-h-11 items-center gap-3 pl-3 text-[0.90625rem] font-medium text-muted md:min-h-7 md:gap-2 md:pl-2.5 md:text-xs">
            <Icon name="globe" size={18} className="shrink-0 md:hidden" />
            <span className="min-w-0 flex-1 truncate">{l('label')}</span>
            <div className="w-25 shrink-0 md:w-auto"><LanguageSwitcher /></div>
          </div>
          <ThemeSwitcher />
          <SignOutButton folded={folded} />
          </div>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Phone: the menu key sits on the page title row (PageHeader leaves room for it). */}
        <header ref={headerRef} inert={open || undefined} className="absolute top-4 left-4 z-10 md:hidden">
          <Key aria-label={t('menu')} aria-expanded={open} className="px-0" onClick={() => setOpen(true)}>
            <Icon name="menu" size={20} />
          </Key>
        </header>
        <main inert={open || undefined} className="min-w-0 flex-1 px-4 pt-4 pb-28 md:px-9 md:pt-6.5 md:pb-8">{children}</main>
      </div>

      <nav inert={open || undefined} aria-label={t('primary')} className="shell-tabs md:hidden">
        <NavItems variant="tabs" />
      </nav>
    </div>
  );
}
