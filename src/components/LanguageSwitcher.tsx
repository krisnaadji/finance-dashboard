'use client';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations('language');
  const pathname = usePathname();

  function switchLocale(newLocale: string) {
    if (newLocale === locale) return;

    // 1. Set cookie so next-intl middleware respects the chosen locale
    //    even when path has no prefix (e.g. /dashboard = Indonesian default)
    const secure = window.location.protocol === 'https:' ? ';Secure' : '';
    document.cookie = `NEXT_LOCALE=${newLocale};path=/;max-age=31536000;SameSite=Lax${secure}`;

    // 2. Build the new path with correct locale prefix
    const segments = pathname.split('/').filter(Boolean);
    if (segments[0] === 'en' || segments[0] === 'id') segments.shift();
    const base = segments.length > 0 ? '/' + segments.join('/') : '/';
    const newPath = newLocale === 'id' ? base : '/en' + base;

    // 3. Hard navigate — ensures middleware runs and reads the new cookie
    window.location.assign(newPath + window.location.search + window.location.hash);
  }

  return (
    <div role="group" aria-label={t('label')} className="seg flex w-full gap-1 p-1 md:w-auto md:gap-px md:rounded-lg md:p-0.5">
      {(['id', 'en'] as const).map((loc) => (
        <button
          key={loc}
          type="button"
          aria-label={t(loc)}
          aria-pressed={loc === locale}
          onClick={() => switchLocale(loc)}
          onTouchEnd={(e) => {
            e.preventDefault();
            switchLocale(loc);
          }}
          className="seg-item min-h-11 min-w-11 flex-1 cursor-pointer select-none text-sm font-medium md:min-h-5 md:min-w-0 md:flex-none md:rounded-md md:px-1.5 md:text-[0.6875rem]"
        >
          {loc === 'id' ? 'ID' : 'EN'}
        </button>
      ))}
    </div>
  );
}
