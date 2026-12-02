import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AddTransactionModal } from '../src/components/AddTransactionModal';
import en from '../messages/en.json';

// Static rendering cannot press Save, so force every `useState(false)` to true to reach saving=true.
const force = { on: false };
vi.mock('react', async (orig) => {
  const actual = await orig<typeof import('react')>();
  return { ...actual, useState: (init: unknown) => (force.on && init === false ? [true, () => {}] : (actual.useState as (i: unknown) => unknown)(init)) };
});
vi.stubGlobal('React', React);
const sheets: Array<(o: boolean) => void> = [];
vi.mock('../src/ui/Sheet', () => ({
  Sheet: (p: { open: boolean; onOpenChange: (o: boolean) => void; children: React.ReactNode }) => {
    if (p.open) sheets.push(p.onOpenChange);
    return p.open ? React.createElement('div', null, p.children) : null;
  },
}));

function render(onClose: () => void) {
  return renderToStaticMarkup(React.createElement(NextIntlClientProvider, {
    locale: 'en', messages: en, timeZone: 'Asia/Jakarta',
    children: React.createElement(AddTransactionModal, { accountId: 'a', open: true, onClose, onCreated: () => {} }),
  }));
}

describe('add transaction sheet', () => {
  it('dismissal is ignored while saving, honoured otherwise; Cancel is disabled while saving', () => {
    for (const [saving, expected] of [[true, 0], [false, 1]] as const) {
      force.on = saving; sheets.length = 0;
      const onClose = vi.fn();
      const html = render(onClose);
      sheets[0](false);
      expect(onClose, `saving=${saving}`).toHaveBeenCalledTimes(expected);
      const cancel = html.match(/<button[^>]*>(?:(?!<\/button>).)*Cancel<\/button>/)?.[0] ?? '';
      expect(/\sdisabled(=|\s|>)/.test(cancel), `cancel saving=${saving}`).toBe(saving);
    }
    force.on = false;
  });
});
