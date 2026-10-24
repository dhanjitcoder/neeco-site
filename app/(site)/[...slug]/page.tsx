import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPage, getSettings } from '@/lib/content';
import RenderSections from '@/components/site/Sections';
export const revalidate = 3600;
export async function generateMetadata({ params }: { params: { slug: string[] } }): Promise<Metadata> {
  const r = await getPage(params.slug.join('/'));
  if (!r) return {};
  return { title: r.page.seo_title ? { absolute: r.page.seo_title } : r.page.title, description: r.page.seo_description || undefined, alternates: { canonical: '/' + r.page.slug } };
}
export default async function SitePage({ params }: { params: { slug: string[] } }) {
  const [r, s] = await Promise.all([getPage(params.slug.join('/')), getSettings()]);
  if (!r) notFound();
  return <RenderSections sections={r.sections} settings={s} />;
}
