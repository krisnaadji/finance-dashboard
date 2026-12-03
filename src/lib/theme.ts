// Theme preference: light | dark | system. Stored in localStorage; applied as <html data-theme>.
// "system" removes the attribute so tokens.css follows prefers-color-scheme.
export type ThemePref = 'light' | 'dark' | 'system';
export const THEME_KEY = 'theme';
export const THEMES: ThemePref[] = ['light', 'dark', 'system'];

export const parseTheme = (v: unknown): ThemePref => (v === 'light' || v === 'dark' ? v : 'system');
export const resolveTheme = (pref: ThemePref, systemDark: boolean): 'light' | 'dark' => (pref === 'system' ? (systemDark ? 'dark' : 'light') : pref);
/** Folded-rail button order: light -> dark -> system -> light. */
export const nextTheme = (pref: ThemePref): ThemePref => THEMES[(THEMES.indexOf(pref) + 1) % THEMES.length];

/** Blocking script for <head>: sets data-theme before first paint, so there is no flash of the wrong theme. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`;

/** The live preference is the attribute the init script / applyTheme set, so it stays right even when storage is blocked. */
export const readTheme = (): ThemePref => parseTheme(document.documentElement.getAttribute('data-theme'));

type Root = Pick<Element, 'getAttribute' | 'setAttribute'>;

/**
 * Puts the saved light/dark choice back on <html> when the attribute is missing or different. React clears <html>
 * attributes when hydration fails and it regenerates the document, and the init script does not run again;
 * this is the safety net for that (the actual mismatches are fixed at their source). Returns true when it changed anything.
 */
export function restoreTheme(read: () => string | null, root: Root): boolean {
  let saved: ThemePref = 'system';
  try { saved = parseTheme(read()); } catch { return false; }
  if (saved === 'system' || root.getAttribute('data-theme') === saved) return false;
  root.setAttribute('data-theme', saved);
  return true;
}

/** Client side of restoreTheme: reads localStorage, fixes <html>, tells the ThemeSwitcher. */
export function restoreSavedTheme() {
  if (restoreTheme(() => localStorage.getItem(THEME_KEY), document.documentElement)) {
    syncThemeMeta(readTheme());
    listeners.forEach((cb) => cb());
  }
}

const listeners = new Set<() => void>();
export const subscribeTheme = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};

/** Keeps the browser chrome in step: <meta theme-color> follows --ground, <meta color-scheme> the preference. */
export function syncThemeMeta(pref: ThemePref) {
  const set = (name: string, content: string) => {
    let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (!el) { el = document.createElement('meta'); el.name = name; document.head.append(el); }
    el.content = content;
  };
  const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
  if (ground) set('theme-color', ground);
  set('color-scheme', pref === 'system' ? 'light dark' : pref);
}

/** Applies and persists a preference. Transitions are switched off for the swap so colours change in one frame. */
export function applyTheme(pref: ThemePref) {
  const root = document.documentElement;
  const style = document.createElement('style');
  style.append('*,*::before,*::after{transition:none !important}');
  document.head.append(style);
  if (pref === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', pref);
  try { localStorage.setItem(THEME_KEY, pref); } catch { /* private mode or blocked storage: the choice lasts for this page only */ }
  void document.body.offsetHeight; // flush styles while transitions are off
  syncThemeMeta(pref);
  requestAnimationFrame(() => requestAnimationFrame(() => style.remove()));
  listeners.forEach((cb) => cb());
}
