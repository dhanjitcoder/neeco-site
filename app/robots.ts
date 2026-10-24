import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/content';
export default async function robots(): Promise<MetadataRoute.Robots> {
  const s = await getSettings();
  const base = (s.seo?.site_url || 'https://www.neeco.live').replace(/\/$/, '');
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api'] }], sitemap: `${base}/sitemap.xml` };
}
