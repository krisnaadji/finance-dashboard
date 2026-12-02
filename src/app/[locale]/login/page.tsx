'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase-browser';
import { AuthFrame } from '@/components/auth/AuthFrame';
import { LoginCard } from '@/components/auth/LoginCard';

export default function LoginPage() {
  const t = useTranslations('login');
  const supabase = createClient();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // The auth callback sends a failed exchange back here as ?error=auth.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error')) setFailed(true);
  }, []);

  async function signIn() {
    setBusy(true);
    setFailed(false);
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect') ?? '/dashboard';
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo:
            window.location.origin + '/api/auth/callback?next=' + encodeURIComponent(redirect),
          queryParams: { prompt: 'select_account' },
        },
      });
      // On success the browser is already navigating to Google: stay busy.
      if (error) { setFailed(true); setBusy(false); }
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <AuthFrame tagline={t('tagline')}>
      <LoginCard onSignIn={signIn} busy={busy} error={failed} />
    </AuthFrame>
  );
}
