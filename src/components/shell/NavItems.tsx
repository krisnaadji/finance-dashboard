'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { NAV_ITEMS, isActivePath } from '@/lib/navigation';
import { cn } from '@/lib/cn';

export function NavItems({ variant, folded = false }: { variant: 'sidebar' | 'tabs'; folded?: boolean }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const tabs = variant === 'tabs';

  return (
    <>
      {NAV_ITEMS.map(({ href, key, icon }) => {
        const label = tabs && key === 'transactions' ? t('transactionsShort') : t(key);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActivePath(pathname, href) ? 'page' : undefined}
            aria-label={folded ? t(key) : undefined}
            className={cn('nav-item', tabs && 'nav-item-tab', folded && 'md:justify-center')}
          >
            <svg aria-hidden viewBox="0 0 24 24" width={tabs ? 20 : 19} height={tabs ? 20 : 19} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <path d={icon} />
            </svg>
            <span className={cn(!tabs && 'fold-hide')}>{label}</span>
          </Link>
        );
      })}
    </>
  );
}
