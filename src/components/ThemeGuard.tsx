'use client';
import { useEffect } from 'react';
import { restoreSavedTheme } from '@/lib/theme';

/** Renders nothing. After hydration it re-applies the saved theme if <html> lost data-theme (see restoreTheme). */
export function ThemeGuard() {
  useEffect(() => { restoreSavedTheme(); }, []);
  return null;
}
