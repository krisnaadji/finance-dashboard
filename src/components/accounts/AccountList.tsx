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
    <div aria-hidden="true" className="divide-y divide-line-soft border-t border-line-soft">
      {[0, 1, 2].map(i => (
        <div key={i} className="flex min-h-14 items-center gap-3 py-3">
          <Skeleton className="size-7.5 shrink-0 rounded-full" /><Skeleton className="h-5 w-2/5" /><Skeleton className="ml-auto h-6 w-24 shrink-0 rounded-full" />
        </div>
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
    <ul className="divide-y divide-line-soft border-t border-line-soft">
      {p.accounts.map(acc => {
        const owner = acc.role === 'owner';
        const people = p.members[acc.id] ?? [];
        return (
          <li key={acc.id} className="min-w-0 py-3">
            <div>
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
                      <div className="-mr-2 flex shrink-0">
                        <Key variant="ghost" className="px-0" aria-label={t('editNamed', { name: acc.name })} onClick={() => p.onStartEdit(acc)}><Icon name="edit" /></Key>
                        <Key variant="ghost" className="px-0" aria-label={t('deleteNamed', { name: acc.name })} aria-busy={p.deleting === acc.id || undefined} onClick={() => p.onDelete(acc.id)} disabled={p.deleting === acc.id}><Icon name="trash" /></Key>
                      </div>
                    )}
                  </div>

                  {/* One action row (link + invite), then the invite link, then members: one rule each. */}
                  {owner && (
                    <div className={cn(rule, 'flex flex-wrap items-center gap-2')}>
                      <LinkCodeModal accountId={acc.id} accountName={acc.name} />
                      {acc.type === 'group' && (
                        <Key onClick={() => p.onInvite(acc.id)} disabled={p.inviting === acc.id}>
                          {p.inviting === acc.id ? t('generating') : <><Icon name="plus" size={16} strokeWidth={2.2} />{t('inviteMember')}</>}
                        </Key>
                      )}
                    </div>
                  )}
                  {owner && acc.type === 'group' && p.invite?.accountId === acc.id && (
                    <div className="inset mt-3 p-3">
                      <p className="mb-1 text-xs text-muted">{t('shareLink', { expiry: p.invite.expiry })}</p>
                      <p className="break-all text-sm">{p.invite.url}</p>
                      <Key className="mt-2" onClick={() => navigator.clipboard.writeText(p.invite!.url)}>{t('copyLink')}</Key>
                    </div>
                  )}
                  {acc.type === 'group' && people.length > 0 && (
                    <div className={rule}>
                      <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold text-muted">{t('members')}<span className="chip rounded-full px-2 py-0.5 tabular-nums">{people.length}</span></h3>
                      <ul className="divide-y divide-line-soft">
                        {people.map(m => {
                          const who = m.display_name ?? m.wa_phone ?? t('unknownMember');
                          return (
                            <li key={m.id} className="flex min-h-11 items-center gap-3 py-1">
                              <span aria-hidden className="avatar">{who.trim().charAt(0).toUpperCase()}</span>
                              <span className="min-w-0 flex-1 truncate text-sm">{who}</span>
                              <RoleTag>{m.role === 'owner' ? t('roleOwner') : m.role === 'member' ? t('roleMember') : m.role}</RoleTag>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
