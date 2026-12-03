'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Select } from '@base-ui/react/select';
import { Key } from '@/ui/Key';
import { Icon } from '@/ui/Icon';
import { cn } from '@/lib/cn';

interface Account {
  id: string;
  name: string;
  type: string;
  role: string;
}

// Module-level store
let _accountId = '';
let _accountRole = 'owner';
let _accountType = 'personal';
let _refresh: (() => void) | null = null;
const _subs = new Set<() => void>();

export function refreshAccountSwitcher() {
  _refresh?.();
}

export function setSelectedAccountId(id: string, role = 'owner', type = 'personal') {
  _set(id, role, type);
}

export function useAccountId() {
  const [id, setId] = useState(_accountId);
  useEffect(() => {
    const cb = () => setId(_accountId);
    _subs.add(cb);
    if (_accountId !== id) setId(_accountId);
    return () => {
      _subs.delete(cb);
    };
  }, []);
  return id;
}

export function useAccountRole() {
  const [role, setRole] = useState(_accountRole);
  useEffect(() => {
    const cb = () => setRole(_accountRole);
    _subs.add(cb);
    if (_accountRole !== role) setRole(_accountRole);
    return () => {
      _subs.delete(cb);
    };
  }, []);
  return role;
}

export function useAccountType() {
  const [type, setType] = useState(_accountType);
  useEffect(() => {
    const cb = () => setType(_accountType);
    _subs.add(cb);
    if (_accountType !== type) setType(_accountType);
    return () => {
      _subs.delete(cb);
    };
  }, []);
  return type;
}

export function AccountSwitcher({ folded = false }: { folded?: boolean }) {
  const t = useTranslations('accounts');
  const h = useTranslations('hierarchy');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [current, setCurrent] = useState(_accountId);
  const [loadError, setLoadError] = useState(false);

  function loadAccounts() {
    setLoadError(false);
    fetch('/api/accounts')
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then((data: Account[]) => {
        if (!Array.isArray(data)) throw new Error();
        setAccounts(data);
        if (!data.length) return;
        const requested = _accountId || new URLSearchParams(window.location.search).get('account_id');
        const selected = data.find(a => a.id === requested) ?? data[0];
        _set(selected.id, selected.role, selected.type);
        setCurrent(selected.id);
      }).catch(() => setLoadError(true));
  }

  useEffect(() => {
    _refresh = loadAccounts;
    loadAccounts();
    return () => {
      _refresh = null;
    };
  }, []);

  if (loadError) return <div role="alert" className="flex flex-col gap-2 p-2 text-sm text-expense">{h('loadFailed')} <Key onClick={loadAccounts}>{h('retry')}</Key></div>;
  if (!accounts.length) return null;

  function handleChange(id: string) {
    const account = accounts.find(a => a.id === id);
    if (!account) return;
    setCurrent(id);
    const url = new URL(window.location.href);
    for (const key of ['category_id', 'subcategory_id', 'category_scope']) url.searchParams.delete(key);
    window.history.replaceState(null, '', url);
    _set(account.id, account.role, account.type);
  }

  const active = accounts.find(a => a.id === current) ?? accounts[0];
  const typeLabel = (a: Account) => (a.type === 'group' ? t('group') : t('personal'));
  return (
    <Select.Root value={active.id} onValueChange={(v) => typeof v === 'string' && handleChange(v)}>
      <Select.Trigger
        data-account-trigger
        aria-label={`${t('title')}: ${active.name}`}
        className={cn('key flex min-h-11 w-full items-center gap-2.5 rounded-well px-2.75 py-2 text-left md:min-h-0 md:gap-2 md:rounded-control md:py-1.5', folded && 'md:justify-center md:px-0')}
      >
        <Initial name={active.name} />
        <span className="fold-hide min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold md:text-[0.8125rem]">{active.name}</span>
          <span className="block truncate text-xs text-muted">{typeLabel(active)}</span>
        </span>
        <Icon name="updown" size={16} className="fold-hide shrink-0 text-muted" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={8} alignItemWithTrigger={false} align="start" className="z-60">
          <Select.Popup className="menu-popup">
            {accounts.map((a) => (
              <Select.Item key={a.id} value={a.id} className="menu-item">
                <Initial name={a.name} />
                <span className="min-w-0 flex-1 leading-tight">
                  <Select.ItemText className="block truncate text-sm">{a.name}</Select.ItemText>
                  <span className="block truncate text-xs font-normal text-muted">{typeLabel(a)}</span>
                </span>
                <Select.ItemIndicator className="text-text"><Icon name="check" size={16} strokeWidth={2.2} /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

function Initial({ name }: { name: string }) {
  return <span aria-hidden className="avatar">{name.trim().charAt(0).toUpperCase()}</span>;
}

function _set(id: string, role: string, type: string) {
  _accountId = id;
  _accountRole = role;
  _accountType = type;
  const url = new URL(window.location.href);
  url.searchParams.set('account_id', id);
  window.history.replaceState(null, '', url);
  _subs.forEach((fn) => fn());
}
