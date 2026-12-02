'use client';
import { useTranslations } from 'next-intl';
import { LinkCodeModal } from '@/components/LinkCodeModal';
import { EmptyState } from '@/components/PageState';
import { Chip } from '@/ui/Chip';
import { Input, Select } from '@/ui/Field';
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

export function AccountList(p: Props) {
  const t = useTranslations('accounts');
  if (!p.accounts.length) return <EmptyState>{t('empty')}</EmptyState>;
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
                  <Input aria-label={t('name')} value={p.editName} onChange={e => p.onEditName(e.target.value)} />
                  <Select aria-label={t('type')} value={p.editType} onChange={e => p.onEditType(e.target.value as AccountType)}>
                    <option value="personal">{t('personal')}</option>
                    <option value="group">{t('group')}</option>
                  </Select>
                  <div className="flex gap-2">
                    <Key variant="ink" className="flex-1" onClick={() => p.onSaveEdit(acc.id)}>{t('save')}</Key>
                    <Key className="flex-1" onClick={p.onCancelEdit}>{t('cancel')}</Key>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <div className="min-w-0 flex-1 basis-40"><span className="block truncate font-medium">{acc.name}</span></div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Chip tone={acc.type === 'group' ? 0 : 2}>{t(acc.type)}</Chip>
                      <Chip tone={acc.wa_chat_id ? 2 : 5}>{acc.wa_chat_id ? t('linked') : t('notLinked')}</Chip>
                    </div>
                    {owner && (
                      <div className="flex shrink-0 gap-2">
                        <Key aria-label={t('editNamed', { name: acc.name })} onClick={() => p.onStartEdit(acc)}>{t('edit')}</Key>
                        <Key variant="danger" aria-label={t('deleteNamed', { name: acc.name })} onClick={() => p.onDelete(acc.id)} disabled={p.deleting === acc.id}>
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
                          <Key onClick={() => p.onInvite(acc.id)} disabled={p.inviting === acc.id}>
                            {p.inviting === acc.id ? t('generating') : `+ ${t('inviteMember')}`}
                          </Key>
                          {p.invite?.accountId === acc.id && (
                            <div className="mt-3 rounded-control bg-well p-3">
                              <p className="mb-1 text-xs text-muted">{t('shareLink', { expiry: p.invite.expiry })}</p>
                              <p className="break-all text-sm">{p.invite.url}</p>
                              <Key className="mt-2" onClick={() => navigator.clipboard.writeText(p.invite!.url)}>{t('copyLink')}</Key>
                            </div>
                          )}
                        </>
                      )}
                      {people.length > 0 && (
                        <div className={owner ? rule : undefined}>
                          <h3 className="mb-1 text-xs font-medium text-muted">{t('members')}</h3>
                          <ul className="divide-y divide-line-soft">
                            {people.map(m => (
                              <li key={m.id} className="flex min-h-11 items-center justify-between gap-3">
                                <span className="min-w-0 truncate text-sm">{m.display_name ?? m.wa_phone ?? t('unknownMember')}</span>
                                <span className="shrink-0 text-xs text-muted">{m.role === 'owner' ? t('roleOwner') : m.role === 'member' ? t('roleMember') : m.role}</span>
                              </li>
                            ))}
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
