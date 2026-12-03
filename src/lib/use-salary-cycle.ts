'use client';
import { useEffect, useState } from 'react';
import { today as todayISO } from './utils';
import { salaryCycleProgress } from './cycle';

type Range = { from: string; to: string } | null;

// One request per account per day for the whole session: the shell remounts nothing on navigation,
// and a remount (or a second consumer) reuses the same promise. Failures are dropped so a later mount retries.
const cache = new Map<string, Promise<Range>>();

function latestCycle(accountId: string, day: string): Promise<Range> {
  const key = `${accountId}|${day}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = fetch(`/api/period?account_id=${accountId}&period=salary_cycle`)
      .then(async r => { const d = await r.json(); return r.ok && d?.ok ? { from: d.from, to: d.to } : null; })
      .catch(() => { cache.delete(key); return null; });
    cache.set(key, hit);
  }
  return hit;
}

/** The latest salary cycle's progress for an account; `undefined` while loading, null when unknown. */
export function useSalaryCycle(accountId: string) {
  const [state, setState] = useState<{ key: string; value: ReturnType<typeof salaryCycleProgress> } | null>(null);
  const day = todayISO();
  const key = `${accountId}|${day}`;
  useEffect(() => {
    if (!accountId) return;
    let live = true;
    latestCycle(accountId, day).then(r => { if (live) setState({ key, value: r && salaryCycleProgress(r.from, r.to, day) }); });
    return () => { live = false; };
  }, [accountId, day, key]);
  if (!accountId) return null;
  return state?.key === key ? state.value : undefined;
}
