// Icon values are 24x24 stroke SVG path data.
export const NAV_ITEMS = [
  { href: '/dashboard', key: 'dashboard', icon: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z' },
  { href: '/transactions', key: 'transactions', icon: 'M7 4v16M7 4 3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4' },
  { href: '/accounts', key: 'accounts', icon: 'M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2' },
  { href: '/categories', key: 'categories', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
] as const satisfies readonly {
  href: '/dashboard' | '/transactions' | '/accounts' | '/categories';
  key: 'dashboard' | 'transactions' | 'accounts' | 'categories';
  icon: string;
}[];

export function isActivePath(pathname: string, href: string): boolean {
  const path = pathname.replace(/^\/(en|id)(?=\/|$)/, '') || '/';
  return path === href || path.startsWith(`${href}/`);
}
