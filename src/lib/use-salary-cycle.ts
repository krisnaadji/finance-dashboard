'use client';
import { useEffect, useState } from 'react';
import { today as todayISO } from './utils';
import { salaryCycleProgress } from './cycle';

type Progress = NonNullable<ReturnType<typeof salaryCycleProgress>>;
/** ready: a cycle with progress. empty: no cycle to show (no salary yet, or today is outside it). error: the lookup failed. */
export type CycleState = ({ status: 'ready' } & Progress) | { status: 'empty' } | { status: 'error' };
type Lookup = { from: string; to: string } | 'empty' | 'error';

/** Maps the /api/period reply to a lookup result: ok -> range, salary_not_found -> empty, anything else (503, 500, bad body) -> error. */
export function classifyPeriod(httpOk: boolean, body: unknown): Lookup {
  const d = body as { ok?: boolean; from?: string; to?: string; reason?: string } | null;
  if (httpOk && d?.ok && d.from && d.to) return { from: d.from, to: d.to };
  return d?.reason === 'salary_not_found' ? 'empty' : 'error';
}

export function toCycleState(r: Lookup, day: string): CycleState {
  if (r === 'error') return { status: 'error' };
  const p = r === 'empty' ? null : salaryCycleProgress(r.from, r.to, day);
  return p ? { status: 'ready', ...p } : { status: 'empty' };
}

// One request per account per day for the whole session: the shell remounts nothing on navigation,
// and a remount (or a second consumer) reuses the same promise. Failures are dropped so a later mount retries.
const cache = new Map<string, Promise<Lookup>>();

function latestCycle(accountId: string, day: string): Promise<Lookup> {
  const key = `${accountId}|${day}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = fetch(`/api/period?account_id=${accountId}&period=salary_cycle`)
      .then(async (r) => classifyPeriod(r.ok, await r.json().catch(() => null)))
      .then((r) => { if (r === 'error') cache.delete(key); return r; })
      .catch((): Lookup => { cache.delete(key); return 'error'; });
    cache.set(key, hit);
  }
  return hit;
}

/** The latest salary cycle for an account; `undefined` while loading (or before an account is selected). Never null: unknown is `empty` or `error`. */
export function useSalaryCycle(accountId: string): CycleState | undefined {
  const [state, setState] = useState<{ key: string; value: CycleState } | null>(null);
  const day = todayISO();
  const key = `${accountId}|${day}`;
  useEffect(() => {
    if (!accountId) return;
    let live = true;
    latestCycle(accountId, day).then((r) => { if (live) setState({ key, value: toCycleState(r, day) }); });
    return () => { live = false; };
  }, [accountId, day, key]);
  // No account id yet means the switcher is still loading accounts: stay in the skeleton instead of flashing "empty".
  if (!accountId) return undefined;
  return state?.key === key ? state.value : undefined;
}
