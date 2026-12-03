'use client';
import { useTranslations } from 'next-intl';
import { LinkCodeModal } from '@/components/LinkCodeModal';
import { EmptyState } from '@/ui/EmptyState';
import { Icon } from '@/ui/Icon';
import { FormField } from '@/ui/FormField';
import { cn } from '@/lib/cn';
import { useId } from 'react';
import { Chip } from '@/ui/Chip';
import { Input } from '@/ui/Field';
import { Select } from '@/ui/Select';
import { Key } from '@/ui/Key';
import { Panel } from '@/ui/Panel';
import { Skeleton } from '@/ui/Skeleton';

export interface Member {
  id: string;
  display_name: string | null;
  wa_phone: string | null;
  role: string;
}

export interface Account {
  id: string;
  name: string;
  type: 'personal' | 'group';
  wa_chat_id: string | null;
  role?: string;
}

type AccountType = Account['type'];

/** The last generated invite, tied to its account so it never shows under another one. */
export interface Invite { accountId: string; url: string; expiry: string }

interface Props {
  accounts: Account[];
  members: Record<string, Member[]>;
  editingId: string | null;
  editName: string;
  editType: AccountType;
  onEditName: (v: string) => void;
  onEditType: (v: AccountType) => void;
  onStartEdit: (acc: Account) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  deleting: string | null;
  onDelete: (id: string) => void;
  inviting: string | null;
  invite: Invite | null;
  onInvite: (id: string) => void;
  /** Empty-state action: open the create form. */
  onCreate?: () => void;
}

/** Same frame as a final account panel, so loading does not shift the layout. */
export function AccountsSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      {[0, 1].map(i => (
        <Panel as="div" key={i}>
          <div className="flex items-center gap-3"><Skeleton className="h-5 w-2/5" /><Skeleton className="h-6 w-20 shrink-0 rounded-full" /></div>
          <Skeleton className="mt-4 h-11 w-full" />
        </Panel>
      ))}
    </div>
  );
}

const rule = 'mt-3 border-t border-line-soft pt-3';

function RoleTag({ children }: { children: string }) {
  return <span className="shrink-0 rounded-full bg-well px-2 py-0.5 text-[0.6875rem] font-medium text-muted">{children}</span>;
}

export function AccountList(p: Props) {
  const t = useTranslations('accounts');
  const uid = useId();
  if (!p.accounts.length) {
    return (
      <EmptyState
        icon="accounts" title={t('empty')} hint={t('emptyHint')}
        action={p.onCreate && <Key variant="ink" onClick={p.onCreate}><Icon name="plus" strokeWidth={2.2} />{t('create')}</Key>}
      />
    );
  }
  return (
    <ul className="space-y-4">
      {p.accounts.map(acc => {
        const owner = acc.role === 'owner';
        const people = p.members[acc.id] ?? [];
        return (
          <li key={acc.id} className="min-w-0">
            <Panel as="div">
              {p.editingId === acc.id ? (
                <div className="space-y-3">
                  <FormField label={t('name')} htmlFor={uid + '-name'}>
                    <Input id={uid + '-name'} value={p.editName} onChange={e => p.onEditName(e.target.value)} />
                  </FormField>
                  <FormField label={t('type')} htmlFor={uid + '-type'}>
                    <Select id={uid + '-type'} aria-label={t('type')} value={p.editType} onValueChange={v => p.onEditType(v as AccountType)} options={[{ value: 'personal', label: t('personal') }, { value: 'group', label: t('group') }]} />
                  </FormField>
                  <div className="flex gap-2">
                    <Key variant="ink" className="flex-1" onClick={() => p.onSaveEdit(acc.id)}>{t('save')}</Key>
                    <Key className="flex-1" onClick={p.onCancelEdit}>{t('cancel')}</Key>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span aria-hidden className={cn('avatar', acc.type === 'group' && 'avatar-soft')}>{acc.name.trim().charAt(0).toUpperCase()}</span>
                    <div className="min-w-0 flex-1 basis-40"><span className="block truncate font-medium">{acc.name}</span></div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Chip tone={acc.type === 'group' ? 0 : 2}>{t(acc.type)}</Chip>
                      <Chip tone={acc.wa_chat_id ? 2 : 5}>{acc.wa_chat_id ? t('linked') : t('notLinked')}</Chip>
                    </div>
                    {owner && (
                      <div className="flex shrink-0 gap-2">
                        <Key className="md:min-h-9" aria-label={t('editNamed', { name: acc.name })} onClick={() => p.onStartEdit(acc)}>{t('edit')}</Key>
                        <Key variant="danger" className="md:min-h-9" aria-label={t('deleteNamed', { name: acc.name })} onClick={() => p.onDelete(acc.id)} disabled={p.deleting === acc.id}>
                          {p.deleting === acc.id ? t('deleting') : t('delete')}
                        </Key>
                      </div>
                    )}
                  </div>

                  {owner && <div className={rule}><LinkCodeModal accountId={acc.id} accountName={acc.name} /></div>}

                  {acc.type === 'group' && (owner || people.length > 0) && (
                    <div className={rule}>
                      {owner && (
                        <>
                          <Key className="md:min-h-9" onClick={() => p.onInvite(acc.id)} disabled={p.inviting === acc.id}>
                            {p.inviting === acc.id ? t('generating') : <><Icon name="plus" size={16} strokeWidth={2.2} />{t('inviteMember')}</>}
                          </Key>
                          {p.invite?.accountId === acc.id && (
                            <div className="inset mt-3 p-3">
                              <p className="mb-1 text-xs text-muted">{t('shareLink', { expiry: p.invite.expiry })}</p>
                              <p className="break-all text-sm">{p.invite.url}</p>
                              <Key className="mt-2 md:min-h-9" onClick={() => navigator.clipboard.writeText(p.invite!.url)}>{t('copyLink')}</Key>
                            </div>
                          )}
                        </>
                      )}
                      {people.length > 0 && (
                        <div className={owner ? rule : undefined}>
                          <h3 className="mb-1 flex items-center gap-2 text-xs font-medium text-muted">{t('members')}<span className="chip rounded-full px-2 py-0.5 tabular-nums">{people.length}</span></h3>
                          <ul className="divide-y divide-line-soft">
                            {people.map(m => {
                              const who = m.display_name ?? m.wa_phone ?? t('unknownMember');
                              return (
                                <li key={m.id} className="flex min-h-11 items-center gap-3 md:min-h-10">
                                  <span aria-hidden className="avatar">{who.trim().charAt(0).toUpperCase()}</span>
                                  <span className="min-w-0 flex-1 truncate text-sm">{who}</span>
                                  <RoleTag>{m.role === 'owner' ? t('roleOwner') : m.role === 'member' ? t('roleMember') : m.role}</RoleTag>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </Panel>
          </li>
        );
      })}
    </ul>
  );
}
