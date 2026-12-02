'use client';
import { createClient } from '@/lib/supabase-browser';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Key } from '@/ui/Key';

export function SignOutButton() {
  const supabase = createClient();
  const router = useRouter();
  const t = useTranslations('nav');

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <Key onClick={signOut} aria-label={t('signOut')} className="w-full">
      <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />
      </svg>
      <span className="fold-hide">{t('signOut')}</span>
    </Key>
  );
}
