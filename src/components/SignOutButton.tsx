'use client';
import { createClient } from '@/lib/supabase-browser';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { Icon } from '@/ui/Icon';

// A flat sidebar row (same look as the nav rows), not a raised key.
export function SignOutButton({ folded = false }: { folded?: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const t = useTranslations('nav');

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <button type="button" onClick={signOut} aria-label={t('signOut')} className={cn('nav-item w-full md:min-h-8', folded && 'md:justify-center')}>
      <Icon name="signOut" size={18} />
      <span className="fold-hide">{t('signOut')}</span>
    </button>
  );
}
