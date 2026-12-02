'use client';
import { useTranslations } from 'next-intl';
import { Key } from '@/ui/Key';

const svg = { className: 'size-5 shrink-0', viewBox: '0 0 24 24', 'aria-hidden': true } as const;

/** Presentation only: the page owns the Supabase sign-in call. */
export function LoginCard({ onSignIn, busy, error }: { onSignIn: () => void; busy: boolean; error: boolean }) {
  const t = useTranslations('login');
  return (
    <>
      <Key className="w-full" onClick={onSignIn} disabled={busy} aria-busy={busy || undefined}>
        {/* Single-colour Google mark: the token-only rule forbids the four brand hexes. */}
        <svg {...svg}>
          <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="currentColor" opacity=".8" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="currentColor" opacity=".6" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
          <path fill="currentColor" opacity=".9" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        {busy ? t('signingIn') : t('continueWithGoogle')}
      </Key>
      {error && <p role="alert" className="mt-3 text-sm text-accent-text">{t('signInFailed')}</p>}

      <section aria-labelledby="login-how" className="mt-6 border-t border-line-soft pt-4">
        <h2 id="login-how" className="mb-3 text-sm font-medium text-muted">{t('howItWorks')}</h2>
        <ol className="space-y-4">
          {([1, 2, 3, 4] as const).map(n => (
            <li key={n} className="flex gap-3">
              <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-well text-xs font-medium tabular-nums">{n}</span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{t(`step${n}Title`)}</p>
                <p className="mt-0.5 text-sm text-muted">{t(`step${n}Desc`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
