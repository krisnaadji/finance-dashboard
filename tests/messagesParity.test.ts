import { expect, it } from 'vitest';
import en from '../messages/en.json';
import id from '../messages/id.json';

const keys = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort();

it('en and id messages have identical keys', () => {
  expect(keys(id)).toEqual(keys(en));
});
