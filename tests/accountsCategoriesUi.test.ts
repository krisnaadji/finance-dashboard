import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AccountList, AccountsSkeleton, type Account, type Member } from '../src/components/accounts/AccountList';
import { LinkCodeBody } from '../src/components/LinkCodeModal';
import { CategoryList } from '../src/components/categories/CategoryList';
import { CategoryForm } from '../src/components/categories/CategoryForm';
import { ErrorState } from '../src/components/PageState';
import { AuthFrame } from '../src/components/auth/AuthFrame';
import { LoginCard } from '../src/components/auth/LoginCard';
import { InviteStatus } from '../src/components/auth/InviteStatus';
import type { Category } from '../src/lib/categories';
import type { Summary } from '../src/lib/reporting-contract';
import en from '../messages/en.json';
import id from '../messages/id.json';

vi.stubGlobal('React', React);
// Sheet portals into document.body, which static rendering never reaches.
vi.mock('../src/ui/Sheet', () => ({
  Sheet: (p: { open: boolean; title: string; children: React.ReactNode }) =>
    p.open ? React.createElement('div', { 'data-sheet': p.title }, p.children) : null,
}));

const h = React.createElement;
const noop = () => {};
function render(element: React.ReactElement, locale: 'en' | 'id' = 'en') {
  return renderToStaticMarkup(h(NextIntlClientProvider, { locale, messages: locale === 'id' ? id : en, timeZone: 'Asia/Jakarta', children: element }));
}

const personal: Account = { id: 'a1', name: 'Home', type: 'personal', wa_chat_id: null, role: 'owner' };
const group: Account = { id: 'a2', name: 'Family', type: 'group', wa_chat_id: 'chat', role: 'owner' };
const accountProps = {
  accounts: [personal, group], members: {} as Record<string, Member[]>, editingId: null, editName: '', editType: 'personal' as const,
  onEditName: noop, onEditType: noop, onStartEdit: noop, onSaveEdit: noop, onCancelEdit: noop,
  deleting: null, onDelete: noop, inviting: null, invite: null, onInvite: noop,
};
const accounts = (props: Partial<React.ComponentProps<typeof AccountList>> = {}, locale: 'en' | 'id' = 'en') =>
  render(h(AccountList, { ...accountProps, ...props }), locale);

describe('accounts', () => {
  it('skeleton is decorative placeholders, no controls', () => {
    const html = render(h(AccountsSkeleton));
    expect(html).toContain('data-skeleton');
    expect(html).not.toContain('<button');
  });

  it('empty state in both locales', () => {
    expect(accounts({ accounts: [] })).toContain(en.accounts.empty);
    expect(accounts({ accounts: [] }, 'id')).toContain(id.accounts.empty);
  });

  it('error state is an alert with a retry key', () => {
    const html = render(h(ErrorState, { message: en.accounts.loadFailed, onRetry: noop }));
    expect(html).toContain('role="alert"');
    expect(html).toContain(en.accounts.loadFailed);
    expect(html).toContain(en.hierarchy.retry);
  });

  it('owner sees edit, delete, link code and invite; edit/delete keys carry the account name', () => {
    const html = accounts();
    expect(html).toContain('aria-label="Edit Home"');
    expect(html).toContain('aria-label="Delete Family"');
    expect(html).toContain(en.accounts.inviteMember);
    expect(html).toContain('Link WhatsApp');
  });

  it('member sees no owner controls but still sees members of a group', () => {
    const member = { ...group, role: 'member' };
    const html = accounts({ accounts: [member], members: { a2: [{ id: 'm1', display_name: 'Rani', wa_phone: null, role: 'member' }] } });
    expect(html).toContain('Family');
    expect(html).toContain('Rani');
    expect(html).not.toContain('aria-label="Edit');
    expect(html).not.toContain('aria-label="Delete');
    expect(html).not.toContain(en.accounts.inviteMember);
    expect(html).not.toContain('Link WhatsApp');
  });

  it('a member with no name or phone falls back to a translated label, never undefined', () => {
    const html = accounts({ members: { a2: [{ id: 'm1', display_name: null, wa_phone: null, role: 'owner' }] } });
    expect(html).toContain(en.accounts.unknownMember);
    expect(html).not.toContain('undefined');
  });

  it('long names truncate inside a min-w-0 parent', () => {
    const html = accounts({ accounts: [{ ...personal, name: 'x'.repeat(200) }] });
    expect(html).toMatch(/<div class="[^"]*\bmin-w-0\b[^"]*"><span class="[^"]*\btruncate\b/);
  });

  it('shows the invite link with its expiry', () => {
    const html = accounts({ invite: { accountId: 'a2', url: 'https://app.example/invite/tok', expiry: 'Dec 9' } });
    expect(html).toContain('https://app.example/invite/tok');
    expect(html).toContain(en.accounts.copyLink);
  });

  it('an invite link appears only under the account it was generated for', () => {
    const familyB: Account = { ...group, id: 'a3', name: 'Cousins' };
    const html = accounts({ accounts: [group, familyB], invite: { accountId: 'a2', url: 'https://app.example/invite/for-a', expiry: 'Dec 9' } });
    expect(html.match(/https:\/\/app\.example\/invite\/for-a/g)).toHaveLength(1);
    const [first, second] = html.split('Cousins');
    expect(first).toContain('/invite/for-a');
    expect(second).not.toContain('/invite/for-a');
  });

  it('link code body: empty hint, generated code with expiry, and error', () => {
    const body = (p: Partial<React.ComponentProps<typeof LinkCodeBody>> = {}) =>
      render(h(LinkCodeBody, { code: '', expiry: '', loading: false, error: false, onGenerate: noop, onClose: noop, ...p }));
    expect(body()).toContain(en.accounts.linkHelp);
    const withCode = body({ code: 'AB12', expiry: '10:00' });
    expect(withCode).toContain('/setup AB12');
    expect(withCode).toContain('10:00');
    expect(body({ error: true })).toContain(en.accounts.codeFailed);
  });
});

const cat = (over: Partial<Category>): Category => ({ id: 'c', account_id: 'a', code: null, name_id: 'Hewan', name_en: 'Pets', parent_id: null, type: 'expense', is_active: true, is_custom: true, sort_order: 0, ...over });
const pets = cat({ id: 'pets' });
const care = cat({ id: 'care', parent_id: 'pets', name_id: 'Perawatan', name_en: 'Care' });
const salary = cat({ id: 'sal', type: 'income', name_en: 'Pay', name_id: 'Gaji', is_custom: false });
const summary = { spendingByCategoryId: { pets: '1200000.00' }, categoryDetails: [{ parentId: 'pets', categoryId: 'care', amount: '1200000.00' }] } as unknown as Summary;
const listProps = {
  cats: [pets, care, salary], budgets: [{ id: 'b1', category_id: 'pets', amount: '1000000.00' }], summary, owner: true, locale: 'en' as const,
  loading: false, error: '', onRetry: noop, onEdit: noop, onRemove: noop,
};
const categories = (props: Partial<React.ComponentProps<typeof CategoryList>> = {}, locale: 'en' | 'id' = 'en') =>
  render(h(CategoryList, { ...listProps, locale, ...props }), locale);

describe('categories', () => {
  it('loading renders skeletons and a status, not the empty message', () => {
    const html = categories({ loading: true, cats: [] });
    expect(html).toContain('data-skeleton');
    expect(html).toContain('role="status"');
    expect(html).not.toContain(en.hierarchy.emptyCategories);
  });

  it('empty state per column in both locales', () => {
    expect(categories({ cats: [] })).toContain(en.hierarchy.emptyCategories);
    expect(categories({ cats: [] }, 'id')).toContain(id.hierarchy.emptyCategories);
  });

  it('load error shows an alert with retry and does not claim the lists are empty', () => {
    const html = categories({ cats: [], error: en.hierarchy.loadFailed });
    expect(html).toContain('role="alert"');
    expect(html).toContain(en.hierarchy.loadFailed);
    expect(html).toContain(en.hierarchy.retry);
    expect(html).not.toContain(en.hierarchy.emptyCategories);
  });

  it('exact money, over-budget wording (not colour alone), tabular figures and a progressbar', () => {
    const html = categories();
    expect(html).toContain('Rp1.200.000');
    expect(html).toContain('Rp1.000.000');
    expect(html).toContain(en.hierarchy.overBudget);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toContain('tabular-nums');
  });

  it('category label is a chip with a colour dot; long names truncate', () => {
    const html = categories({ cats: [cat({ id: 'long', name_en: 'y'.repeat(200) })], budgets: [] });
    expect(html).toContain('class="chip');
    expect(html).toContain('var(--cat-');
    expect(html).toMatch(/class="[^"]*\btruncate\b[^"]*">y{200}</);
  });

  it('owner sees named edit and deactivate keys, as ghost icon keys like a transaction row (no loud filled key)', () => {
    const html = categories();
    expect(html).toContain('aria-label="Edit Pets"');
    expect(html).toContain('aria-label="Deactivate Pets"');
    expect(html).toContain('key-ghost');
    expect(html).not.toContain('key-danger');
  });

  it('member sees the lists with no edit or deactivate controls', () => {
    const html = categories({ owner: false });
    expect(html).toContain('Pets');
    expect(html).not.toContain('aria-label="Edit');
    expect(html).not.toContain('aria-label="Deactivate');
    expect(html).not.toContain('key-danger');
  });

  it('a default expense root is editable (budget) but never deactivatable', () => {
    const def = cat({ id: 'food', name_en: 'Food', is_custom: false });
    const html = categories({ cats: [def], budgets: [] });
    expect(html).toContain('aria-label="Edit Food"');
    expect(html).not.toContain('aria-label="Deactivate');
  });

  const formProps = {
    editing: pets, form: { name_id: 'Hewan', name_en: 'Pets', parent_id: '', type: 'expense' as const, budget: '1000000.00' }, source: 'en' as const,
    parents: [pets], saving: false, translating: false, translationError: '', formError: '', locale: 'en' as const,
    onSource: noop, onChange: noop, onSuggest: noop, onSubmit: noop, onCancel: noop,
  };
  const form = (props: Partial<React.ComponentProps<typeof CategoryForm>> = {}) => render(h(CategoryForm, { ...formProps, ...props }));

  it('budget field is an Input well, decimal keyboard, full width and shrinkable', () => {
    const html = form();
    const budget = html.match(/<input[^>]*inputMode="decimal"[^>]*>/)?.[0] ?? '';
    expect(budget).toMatch(/class="[^"]*\bwell\b[^"]*\bw-full\b[^"]*\bmin-w-0\b/);
    expect(budget).toContain('value="1000000.00"');
    expect(html).toContain(en.hierarchy.budgetHelp);
  });

  it('form shows save error and translation error as alerts; saving disables the fieldset', () => {
    const html = form({ formError: 'Save broke', translationError: 'Nope', saving: true });
    expect(html.match(/role="alert"/g)).toHaveLength(2);
    expect(html).toContain('<fieldset disabled=""');
    expect(html).toContain(en.hierarchy.saving);
  });

  it('default category edit shows only the budget, no name fields', () => {
    const html = form({ editing: cat({ id: 'food', is_custom: false }) });
    expect(html).not.toContain(en.hierarchy.nameId);
    expect(html).toContain(en.hierarchy.monthlyBudget);
  });

  it('create form shows type and parent, not the budget', () => {
    const html = form({ editing: null });
    expect(html).toContain(en.hierarchy.parent);
    expect(html).not.toContain(en.hierarchy.monthlyBudget);
  });
});

describe('accounts and categories layout hooks', () => {
  it('categories: sections have an arrow, title and count chip; children sit in an indented tree under their parent', () => {
    const html = categories();
    expect(html.match(/data-count/g)).toHaveLength(2);
    expect(html).toContain('data-arrow="up"');
    expect(html).toContain('data-arrow="down"');
    const tree = html.match(/<ul data-children[^>]*>.*?<\/ul>/)?.[0] ?? '';
    expect(tree).toContain('border-s-2');
    expect(tree).toContain('Care');
    expect(html.indexOf('Pets')).toBeLessThan(html.indexOf('data-children'));
    expect(html).not.toContain('↳'); // no text glyph standing in for hierarchy
  });
  it('categories: default / custom / inactive are tags, not bare text', () => {
    const html = categories({ cats: [pets, cat({ id: 'old', name_en: 'Old', is_active: false })] });
    expect(html).toContain(`>${en.hierarchy.custom}</span>`);
    expect(html).toContain(`>${en.hierarchy.inactive}</span>`);
    expect(html).toContain('rounded-full bg-well');
  });
  it('categories: empty column is a designed empty state with an Add action for owners only', () => {
    const owner = categories({ cats: [], onAdd: noop });
    expect(owner.match(/data-empty="empty"/g)).toHaveLength(2);
    expect(owner).toContain(en.hierarchy.addCategory);
    const member = categories({ cats: [], owner: false, onAdd: noop });
    expect(member).toContain(en.hierarchy.emptyCategories);
    expect(member).not.toContain(en.hierarchy.addCategory);
  });
  it('categories form: every field has a visible label bound to its control', () => {
    const html = render(h(CategoryForm, { editing: null, form: { name_id: '', name_en: '', parent_id: '', type: 'expense', budget: '' }, source: 'id', parents: [], saving: false, translating: false, translationError: '', formError: '', locale: 'en', onSource: noop, onChange: noop, onSuggest: noop, onSubmit: noop, onCancel: noop }));
    const labels = [...html.matchAll(/<label for="([^"]+)"/g)].map(m => m[1]);
    expect(labels.length).toBeGreaterThanOrEqual(5);
    for (const id of labels) expect(html, id).toContain(`id="${id}"`);
  });
  it('accounts: designed empty state with a create action; none without one', () => {
    const html = accounts({ accounts: [], onCreate: noop });
    expect(html).toContain('data-empty="empty"');
    expect(html).toContain(en.accounts.emptyHint);
    expect(html).toContain(en.accounts.create);
    expect(accounts({ accounts: [] })).not.toContain(en.accounts.create);
    expect(accounts({ accounts: [], onCreate: noop }, 'id')).toContain(id.accounts.emptyHint);
  });
  it('accounts: avatar initial, and members listed with avatar, name and a role tag', () => {
    const html = accounts({ members: { a2: [{ id: 'm1', display_name: 'Rani', wa_phone: null, role: 'owner' }, { id: 'm2', display_name: 'Budi', wa_phone: null, role: 'member' }] } });
    expect(html).toContain('class="avatar');
    expect(html.match(/rounded-full bg-well/g)!.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain(en.accounts.roleOwner);
    expect(html).toContain(en.accounts.roleMember);
  });
  it('accounts: inline edit fields are labelled', () => {
    const html = accounts({ editingId: 'a1', editName: 'Home' });
    expect(html).toMatch(/<label for="[^"]+"[^>]*>Account Name<\/label>/);
    expect(html).toMatch(/<label for="[^"]+"[^>]*>Type<\/label>/);
  });
  it('row actions are ghost icon keys: min-h-11 (44px on phone, 40px on desktop through the spacing scale)', () => {
    for (const html of [categories(), accounts()]) {
      expect(html).toContain('key-ghost');
      expect(html).toContain('min-h-11');
    }
    expect(accounts()).toContain('aria-label="Edit Home"');
  });
});

describe('login and invite', () => {
  it('auth frame names the app and is centred on the ground, no sidebar', () => {
    const html = render(h(AuthFrame, null, h('p', null, 'body')));
    expect(html).toContain('FinanceBot');
    expect(html).toContain('bg-ground');
    expect(html).toContain('class="panel');
    expect(html).toContain('body');
  });

  it('login card: google key, how it works in both locales, error alert, busy state', () => {
    const card = (p: Partial<React.ComponentProps<typeof LoginCard>> = {}, locale: 'en' | 'id' = 'en') =>
      render(h(LoginCard, { onSignIn: noop, busy: false, error: false, ...p }), locale);
    expect(card()).toContain(en.login.continueWithGoogle);
    expect(card()).toContain(en.login.step1Title);
    expect(card({}, 'id')).toContain(id.login.step1Title);
    expect(card()).not.toContain('role="alert"');
    expect(card({ error: true })).toContain(en.login.signInFailed);
    const busy = card({ busy: true });
    expect(busy).toMatch(/<button[^>]*disabled=""[^>]*>/);
    expect(busy).toContain(en.login.signingIn);
  });

  it('invite: loading is a skeleton status', () => {
    const html = render(h(InviteStatus, { status: 'loading' }));
    expect(html).toContain('data-skeleton');
    expect(html).toContain('role="status"');
    expect(html).toContain(en.invite.joining);
  });

  it('invite: success names the account and says it is redirecting', () => {
    const html = render(h(InviteStatus, { status: 'success', detail: 'Family' }));
    expect(html).toContain('You have joined Family!');
    expect(html).toContain(en.invite.redirecting);
    expect(render(h(InviteStatus, { status: 'success', detail: 'Keluarga' }), 'id')).toContain('Keluarga');
  });

  it('invite: error is an alert; a server message wins, otherwise the translated fallback; links to the dashboard', () => {
    const server = render(h(InviteStatus, { status: 'error', detail: 'Invite expired' }));
    expect(server).toContain('role="alert"');
    expect(server).toContain('Invite expired');
    expect(server).toContain('href="/dashboard"');
    expect(render(h(InviteStatus, { status: 'error' }))).toContain(en.invite.invalidLink);
    expect(render(h(InviteStatus, { status: 'error' }), 'id')).toContain(id.invite.invalidLink);
  });
});
