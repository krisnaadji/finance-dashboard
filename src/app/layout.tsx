// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import { themeInitScript } from '@/lib/theme';
import { ThemeGuard } from '@/components/ThemeGuard';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
});
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Finance Bot Dashboard',
  description: 'Personal finance tracking via WhatsApp',
};

// <meta name="color-scheme">; ThemeSwitcher keeps it and theme-color (read from --ground) in step with the chosen theme.
export const viewport: Viewport = { colorScheme: 'light dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the blocking script below sets data-theme before React hydrates.
    <html suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable}`}><ThemeGuard />{children}</body>
    </html>
  );
}
