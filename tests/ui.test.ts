import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cn } from '@/lib/cn';
import { Key } from '@/ui/Key';
import { Skeleton } from '@/ui/Skeleton';
import { Chip } from '@/ui/Chip';
import { Segmented } from '@/ui/Segmented';
import { Input, Select } from '@/ui/Field';
import { Panel } from '@/ui/Panel';

const cls = (html: string) => /class="([^"]*)"/.exec(html)?.[1];

describe('ui primitives', () => {
  it('cn drops falsy values', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b');
  });

  it('Key defaults type=button and ink differs from plain', () => {
    const ink = renderToStaticMarkup(h(Key, { variant: 'ink' }, 'x'));
    const plain = renderToStaticMarkup(h(Key, { variant: 'plain' }, 'x'));
    expect(ink).toContain('type="button"');
    expect(cls(ink)).not.toBe(cls(plain));
  });

  it('Key meets the 44px touch target in both axes', () => {
    const classes = cls(renderToStaticMarkup(h(Key, {}, 'x')))!.split(' ');
    expect(classes).toContain('min-h-11');
    expect(classes).toContain('min-w-11');
  });

  it('caller padding replaces the primitive default (cn does not merge utilities)', () => {
    const key = cls(renderToStaticMarkup(h(Key, { className: 'px-0' }, 'x')))!.split(' ');
    expect(key).toContain('px-0');
    expect(key).not.toContain('px-4');
    expect(cls(renderToStaticMarkup(h(Key, { className: 'md:px-5' }, 'x')))!.split(' ')).toContain('px-4');
    const panel = cls(renderToStaticMarkup(h(Panel, { className: 'px-4 pt-1' }, 'x')))!.split(' ');
    expect(panel).not.toContain('p-4');
    expect(cls(renderToStaticMarkup(h(Panel, {}, 'x')))!.split(' ')).toContain('p-4');
  });

  it('Skeleton is hidden from assistive tech', () => {
    const html = renderToStaticMarkup(h(Skeleton, {}));
    expect(html).toContain('data-skeleton');
    expect(html).toContain('aria-hidden');
  });

  it('Chip tone 3 dot uses --cat-4', () => {
    expect(renderToStaticMarkup(h(Chip, { tone: 3, children: 'Food' }))).toContain('var(--cat-4)');
  });

  it('Segmented is a group with aria-pressed', () => {
    const html = renderToStaticMarkup(
      h(Segmented<'a' | 'b'>, {
        value: 'a',
        onChange: () => {},
        ariaLabel: 'Type',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
      }),
    );
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
  });

  it('Input/Select never overflow and Panel renders as chosen element', () => {
    expect(renderToStaticMarkup(h(Input, { type: 'date' }))).toContain('min-w-0');
    expect(renderToStaticMarkup(h(Select, {}))).toContain('w-full');
    expect(renderToStaticMarkup(h(Panel, { as: 'div' }, 'x'))).toMatch(/^<div/);
  });
});
