// next.config.ts
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Dev only: move the Next.js dev badge off the sidebar's bottom-left footer (it covered the Sign out row).
const nextConfig: NextConfig = { devIndicators: { position: 'bottom-right' } };

export default withNextIntl(nextConfig);
