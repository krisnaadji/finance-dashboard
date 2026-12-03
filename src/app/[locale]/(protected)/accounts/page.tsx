'use client';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { refreshAccountSwitcher } from '@/components/AccountSwitcher';
import { AccountList, AccountsSkeleton, type Account, type Invite, type Member } from '@/components/accounts/AccountList';
import { Input } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Sheet } from '@/ui/Sheet';
import { Icon } from '@/ui/Icon';
import { PageShell, PageGrid } from '@/ui/PageShell';
import { Section } from '@/components/dashboard/Section';
import { StatChip } from '@/ui/Chip';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Select } from '@/ui/Select';
import { Key } from '@/ui/Key';
import { PageHeader } from '@/ui/PageHeader';

export default function AccountsPage() {
  const t = useTranslations('accounts');

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [tick, setTick] = useState(0);
  const [name, setName] = useState('');
  const [type, setType] = useState<'personal' | 'group'>('personal');
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [removing, setRemoving] = useState<Account | null>(null);
  const [createError, setCreateError] = useState('');
  const createOperation = useRef<{ payload: string; id: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<'personal' | 'group'>('personal');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [invite, setInvite] = useState<Invite | null>(null);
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

  async function createAccount(): Promise<boolean> {
    const accountName = name.trim();
    if (!accountName) return false;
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
        return false;
      }
      const newAcc = { ...data, role: 'owner' };
      setAccounts((prev) => [...prev, newAcc]);
      setName('');
      createOperation.current = null;
      refreshAccountSwitcher();
      if (newAcc.type === 'group') loadMembers(newAcc.id);
      return true;
    } catch {
      setCreateError(t('createFailed'));
      return false;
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
    setInvite({ accountId, url: data.url, expiry: new Date(data.expiresAt).toLocaleString() });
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
    <PageShell>
      <PageHeader
        title={t('title')}
        subtitle={!loading && !loadError ? <StatChip icon={<Icon name="accounts" size={14} />}>{t('accountCount', { count: accounts.length })}</StatChip> : undefined}
        actions={
          <Key variant="ink" onClick={() => { setCreateError(''); setCreateOpen(true); }} aria-label={t('create')} className="max-md:px-0 md:px-5">
            <Icon name="plus" strokeWidth={2.2} />
            <span className="max-md:sr-only">{t('create')}</span>
          </Key>
        }
      />

      <PageGrid className="items-start lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Section
          id="acc-list" title={t('listTitle')} loading={loading} error={loadError ? t('loadFailed') : ''} onRetry={() => setTick((n) => n + 1)}
          skeleton={<><p role="status" className="sr-only">{t('loading')}</p><AccountsSkeleton /></>}
        >
          {() => (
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
              onDelete={(id) => setRemoving(accounts.find((a) => a.id === id) ?? null)}
              inviting={inviting}
              invite={invite}
              onInvite={generateInvite}
              onCreate={() => { setCreateError(''); setCreateOpen(true); }}
            />
          )}
        </Section>

        <Section id="acc-profile" title={t('displayName')} skeleton={null}>
          {() => (
            <>
              <p className="mb-3 text-sm text-muted">{t('displayNameHelp')}</p>
              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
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
            </>
          )}
        </Section>
      </PageGrid>

      {/* Create: a Sheet, not an always-open panel. Dismissal is ignored while the request runs. */}
      <Sheet open={createOpen} onOpenChange={(o) => { if (!o && !creating) setCreateOpen(false); }} title={t('create')}>
        <form
          onSubmit={async (e) => { e.preventDefault(); if (await createAccount()) setCreateOpen(false); }}
        >
          <fieldset disabled={creating} className="m-0 min-w-0 space-y-3 border-0 p-0">
            <FormField label={t('name')} htmlFor="new-account-name">
              <Input
                id="new-account-name"
                value={name}
                onChange={(e) => { setName(e.target.value); createOperation.current = null; setCreateError(''); }}
                placeholder={t('namePlaceholder')}
                autoComplete="off"
              />
            </FormField>
            <FormField label={t('type')} htmlFor="new-account-type">
              <Select
                id="new-account-type"
                aria-label={t('type')}
                value={type}
                onValueChange={(v) => { setType(v as 'personal' | 'group'); createOperation.current = null; setCreateError(''); }}
                options={[{ value: 'personal', label: t('personal') }, { value: 'group', label: t('group') }]}
              />
            </FormField>
            {createError && <p role="alert" className="text-sm text-accent-text">{createError}</p>}
            <div className="flex gap-2">
              <Key type="submit" variant="ink" className="flex-1" disabled={creating || !name.trim()}>{creating ? t('saving') : t('create')}</Key>
              <Key className="flex-1" onClick={() => setCreateOpen(false)}>{t('cancel')}</Key>
            </div>
          </fieldset>
        </form>
      </Sheet>

      <ConfirmSheet
        open={!!removing} title={t('deleteTitle')} message={t('confirmDelete')} name={removing?.name}
        confirmLabel={t('delete')} cancelLabel={t('cancel')}
        onConfirm={() => { const id = removing?.id; setRemoving(null); if (id) deleteAccount(id); }} onCancel={() => setRemoving(null)}
      />
    </PageShell>
  );
}
