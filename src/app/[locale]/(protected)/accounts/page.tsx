'use client';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { refreshAccountSwitcher } from '@/components/AccountSwitcher';
import { AccountList, AccountsSkeleton, type Account, type Member } from '@/components/accounts/AccountList';
import { ErrorState } from '@/components/PageState';
import { Input, Select } from '@/ui/Field';
import { Key } from '@/ui/Key';
import { Panel } from '@/ui/Panel';

export default function AccountsPage() {
  const t = useTranslations('accounts');

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [tick, setTick] = useState(0);
  const [name, setName] = useState('');
  const [type, setType] = useState<'personal' | 'group'>('personal');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const createOperation = useRef<{ payload: string; id: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<'personal' | 'group'>('personal');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [inviteExpiry, setInviteExpiry] = useState('');
  const [inviting, setInviting] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [members, setMembers] = useState<Record<string, Member[]>>({});

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    fetch('/api/accounts')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setAccounts(data);
          data
            .filter((a: Account) => a.type === 'group')
            .forEach((a: Account) => loadMembers(a.id));
        } else {
          setLoadError(true);
        }
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));

    // Prefill display name from Google profile
    fetch('/api/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.name) setDisplayName(data.name);
      })
      .catch(() => {});
  }, [tick]);

  async function loadMembers(accountId: string) {
    const res = await fetch('/api/accounts/' + accountId + '/members', { credentials: 'include' });
    const data = await res.json();
    if (Array.isArray(data)) setMembers((prev) => ({ ...prev, [accountId]: data }));
  }

  async function createAccount() {
    const accountName = name.trim();
    if (!accountName) return;
    const payload = JSON.stringify({ name: accountName, type });
    if (!createOperation.current || createOperation.current.payload !== payload) {
      createOperation.current = { payload, id: crypto.randomUUID() };
    }
    setCreating(true);
    setCreateError('');
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: accountName, type, operation_id: createOperation.current.id }),
      });
      const data = await res.json();
      if (!res.ok || typeof data.id !== 'string') {
        setCreateError(t('createFailed'));
        return;
      }
      const newAcc = { ...data, role: 'owner' };
      setAccounts((prev) => [...prev, newAcc]);
      setName('');
      createOperation.current = null;
      refreshAccountSwitcher();
      if (newAcc.type === 'group') loadMembers(newAcc.id);
    } catch {
      setCreateError(t('createFailed'));
    } finally {
      setCreating(false);
    }
  }

  async function saveEdit(id: string) {
    const res = await fetch('/api/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id, name: editName.trim(), type: editType }),
    });
    const data = await res.json();
    if (data.id) setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
    setEditingId(null);
    refreshAccountSwitcher();
  }

  async function deleteAccount(id: string) {
    if (!confirm(t('confirmDelete'))) return;
    setDeleting(id);
    await fetch('/api/accounts?id=' + id, { method: 'DELETE', credentials: 'include' });
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setDeleting(null);
    refreshAccountSwitcher();
  }

  async function generateInvite(accountId: string) {
    setInviting(accountId);
    const res = await fetch('/api/accounts/' + accountId + '/invite', {
      method: 'POST',
      credentials: 'include',
    });
    const data = await res.json();
    setInviteUrl(data.url);
    setInviteExpiry(new Date(data.expiresAt).toLocaleString());
    setInviting(null);
  }

  async function saveDisplayName() {
    if (!displayName.trim() || !accounts.length) return;
    setSavingName(true);
    await Promise.all(
      accounts.map((acc) =>
        fetch('/api/members/display-name', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ accountId: acc.id, displayName: displayName.trim() }),
        }),
      ),
    );
    setSavingName(false);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  }

  return (
    <div className="max-w-2xl min-w-0">
      <h1 className="mb-4 text-xl font-semibold">{t('title')}</h1>

      <Panel className="mb-4">
        <h2 className="mb-1 text-sm font-medium text-muted">{t('displayName')}</h2>
        <p className="mb-3 text-xs text-muted">{t('displayNameHelp')}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label={t('displayName')}
            placeholder={t('displayNamePlaceholder')}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <Key variant="ink" className="sm:shrink-0" onClick={saveDisplayName} disabled={savingName || !displayName.trim()}>
            {nameSaved ? t('saved') : savingName ? t('saving') : t('save')}
          </Key>
        </div>
      </Panel>

      <Panel className="mb-4">
        <h2 className="mb-3 text-sm font-medium text-muted">{t('create')}</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label={t('name')}
            value={name}
            onChange={(e) => { setName(e.target.value); createOperation.current = null; setCreateError(''); }}
            placeholder={t('name')}
          />
          <Select
            aria-label={t('type')}
            value={type}
            onChange={(e) => { setType(e.target.value as 'personal' | 'group'); createOperation.current = null; setCreateError(''); }}
            className="sm:w-auto"
          >
            <option value="personal">{t('personal')}</option>
            <option value="group">{t('group')}</option>
          </Select>
          <Key variant="ink" className="sm:shrink-0" onClick={createAccount} disabled={creating || !name.trim()}>
            {creating ? t('saving') : t('create')}
          </Key>
        </div>
        {createError && <p role="alert" className="mt-3 text-sm text-accent-text">{createError}</p>}
      </Panel>

      {loading ? (
        <>
          <p role="status" className="sr-only">{t('loading')}</p>
          <AccountsSkeleton />
        </>
      ) : loadError ? (
        <Panel><ErrorState message={t('loadFailed')} onRetry={() => setTick((n) => n + 1)} /></Panel>
      ) : (
        <AccountList
          accounts={accounts}
          members={members}
          editingId={editingId}
          editName={editName}
          editType={editType}
          onEditName={setEditName}
          onEditType={setEditType}
          onStartEdit={(acc) => {
            setEditingId(acc.id);
            setEditName(acc.name);
            setEditType(acc.type);
          }}
          onSaveEdit={saveEdit}
          onCancelEdit={() => setEditingId(null)}
          deleting={deleting}
          onDelete={deleteAccount}
          inviting={inviting}
          inviteUrl={inviteUrl}
          inviteExpiry={inviteExpiry}
          onInvite={generateInvite}
        />
      )}
    </div>
  );
}
