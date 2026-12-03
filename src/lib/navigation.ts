import { ICONS } from '@/ui/Icon';

// Icon values are 24x24 stroke SVG path data (the Keycap mock set).
export const NAV_ITEMS = [
  { href: '/dashboard', key: 'dashboard', icon: ICONS.dashboard },
  { href: '/transactions', key: 'transactions', icon: ICONS.transactions },
  { href: '/accounts', key: 'accounts', icon: ICONS.accounts },
  { href: '/categories', key: 'categories', icon: ICONS.categories },
] as const satisfies readonly {
  href: '/dashboard' | '/transactions' | '/accounts' | '/categories';
  key: 'dashboard' | 'transactions' | 'accounts' | 'categories';
  icon: string;
}[];

export function isActivePath(pathname: string, href: string): boolean {
  const path = pathname.replace(/^\/(en|id)(?=\/|$)/, '') || '/';
  return path === href || path.startsWith(`${href}/`);
}
