import { badgeVars, cssVarsString, BADGE_DEFAULTS } from '@/lib/badge-style';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getSettings } from '@/lib/content';
import { hexToRgb, mix } from '@/lib/color';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const url = s.seo?.site_url || 'https://www.neeco.live';
  return {
    metadataBase: new URL(url),
    title: { default: s.seo?.title || s.brand?.name, template: `%s · ${s.brand?.name || 'NeecoTech'}` },
    description: s.seo?.description,
    keywords: s.seo?.keywords,
    applicationName: s.brand?.name,
    icons: s.brand?.favicon ? { icon: s.brand.favicon, apple: s.brand.favicon } : { icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/neeco-icon.svg', type: 'image/svg+xml' }, { url: '/icon.png', type: 'image/png', sizes: '512x512' }], apple: '/apple-touch-icon.png' },
    openGraph: { type: 'website', siteName: s.brand?.name, title: s.seo?.title, description: s.seo?.description, url, locale: 'en_IN', images: s.seo?.og_image ? [{ url: s.seo.og_image, width: 1200, height: 630 }] : undefined },
    twitter: { card: 'summary_large_image', title: s.seo?.title, description: s.seo?.description, images: s.seo?.og_image ? [s.seo.og_image] : undefined },
    verification: s.seo?.google_verification ? { google: s.seo.google_verification } : undefined,
    robots: { index: true, follow: true },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const s = await getSettings();
  return { themeColor: s.theme?.primary || '#0040FF', width: 'device-width', initialScale: 1 };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const th = s.theme || {};
  const primary = hexToRgb(th.primary, '0 64 255');
  const fonts = Array.from(new Set([th.font_display || 'Plus Jakarta Sans', th.font_body || 'Inter']));
  const fontHref = 'https://fonts.googleapis.com/css2?' + fonts.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700;800`).join('&') + '&display=swap';
  const css = `:root{--primary:${primary};--site-primary:${primary};--site-accent:${hexToRgb(th.accent, '0 194 255')};--primary-dark:${mix(primary, [0, 0, 0], 0.25)};--primary-soft:${mix(primary, [255, 255, 255], 0.92)};--accent:${hexToRgb(th.accent, '0 194 255')};--ink:${hexToRgb(th.ink, '11 18 32')};--night:${hexToRgb(th.night, '6 11 31')};--radius:${th.radius || '20px'};--font-display:'${th.font_display || 'Plus Jakarta Sans'}';--font-body:'${th.font_body || 'Inter'}';}`;
  const z = s.sizes || {};
  const pc = (v: any) => (typeof v === 'number' && v > 0 ? v / 100 : null);
  const sz = [
    z.base ? `--fs-base:${z.base}%` : '', pc(z.heading) ? `--g-h:${pc(z.heading)}` : '', pc(z.text) ? `--g-t:${pc(z.text)}` : '', pc(z.button) ? `--g-b:${pc(z.button)}` : '',
    pc(z.image) ? `--g-i:${pc(z.image)}` : '', pc(z.form) ? `--g-f:${pc(z.form)}` : '', z.container ? `--container:${z.container}px` : '', z.logo ? `--logo-h:${z.logo}px` : '', z.button_shape ? `--btn-radius:${z.button_shape}` : '',
  ].filter(Boolean).join(';');
  const bd = s.badges || {};
  const badgeCss = `:root{${cssVarsString({ ...badgeVars(bd.label ?? BADGE_DEFAULTS.label, 'bdg'), ...badgeVars(bd.hero ?? BADGE_DEFAULTS.hero, 'bdh') })}}`;
  const cssAll = css + (sz ? `:root{${sz}}` : '') + badgeCss;
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fontHref} />
        <style dangerouslySetInnerHTML={{ __html: cssAll }} />
      </head>
      <body className="bg-white font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
