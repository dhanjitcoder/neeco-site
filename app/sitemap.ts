import type { MetadataRoute } from 'next';
import { getJobs, getNavPages, getPosts, getSettings } from '@/lib/content';
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [s, pages, posts, jobs] = await Promise.all([getSettings(), getNavPages(), getPosts(500), getJobs()]);
  const base = (s.seo?.site_url || 'https://www.neeco.live').replace(/\/$/, '');
  return [
    ...pages.map((p) => ({ url: `${base}/${p.slug}`, changeFrequency: 'weekly' as const, priority: p.slug === '' ? 1 : 0.8 })),
    ...jobs.map((j) => ({ url: `${base}/careers/${j.slug}`, lastModified: j.updated_at, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated_at, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}
