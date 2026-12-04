'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Segmented } from '@/ui/Segmented';
import { Icon, type IconName } from '@/ui/Icon';
import { applyTheme, nextTheme, readTheme, subscribeTheme, syncThemeMeta, THEMES, type ThemePref } from '@/lib/theme';

const ICON: Record<ThemePref, IconName> = { light: 'sun', dark: 'moon', system: 'monitor' };

function useThemePref(): ThemePref {
  return useSyncExternalStore(subscribeTheme, readTheme, () => 'system');
}

/** Keeps theme-color / color-scheme meta right on load and when the OS theme changes while on "system". */
function useThemeMeta(pref: ThemePref) {
  useEffect(() => {
    syncThemeMeta(pref);
    if (pref !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => syncThemeMeta('system');
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [pref]);
}

/**
 * Sidebar footer. Expanded: a Theme row with a Light / Dark / System segmented control
 * (icon only on desktop, icon + word in the phone drawer). Folded rail: one icon button that cycles.
 */
export function ThemeSwitcher() {
  const t = useTranslations('theme');
  const pref = useThemePref();
  useThemeMeta(pref);
  const next = nextTheme(pref);
  return (
    <>
      <div className="fold-hide flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1.5 pl-3 text-[0.90625rem] font-medium text-muted max-md:py-1.5 md:min-h-7 md:gap-x-2 md:pl-2.5 md:text-xs">
        <Icon name={ICON[pref]} size={18} className="shrink-0 md:hidden" />
        <span className="min-w-0 flex-1 truncate">{t('label')}</span>
        <Segmented
          ariaLabel={t('label')}
          value={pref}
          onChange={applyTheme}
          compact
          className="max-md:flex max-md:w-full"
          itemClassName="min-h-11 max-md:min-w-0 max-md:flex-1 max-md:px-1 md:min-h-5 md:min-w-5 md:rounded-md md:px-1"
          options={THEMES.map((v) => ({
            value: v,
            label: (
              <span className="inline-flex min-w-0 items-center justify-center gap-1.5 max-md:flex-col max-md:gap-0.5 max-md:text-xs md:[&_svg]:size-3">
                <Icon name={ICON[v]} size={16} />
                <span className="md:sr-only">{t(v)}</span>
              </span>
            ),
          }))}
        />
      </div>
      <button
        type="button"
        aria-label={t('cycle', { current: t(pref), next: t(next) })}
        className="nav-item fold-only w-full justify-center md:min-h-7"
        onClick={() => applyTheme(next)}
      >
        <Icon name={ICON[pref]} size={18} />
      </button>
    </>
  );
}
