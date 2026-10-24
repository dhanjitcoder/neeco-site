import { notFound } from 'next/navigation';
import { getPage, getSettings } from '@/lib/content';
import RenderSections from '@/components/site/Sections';
export const revalidate = 3600;
export async function generateMetadata() {
  const r = await getPage('');
  return r?.page.seo_title ? { title: { absolute: r.page.seo_title }, description: r.page.seo_description || undefined } : {};
}
export default async function Home() {
  const [r, s] = await Promise.all([getPage(''), getSettings()]);
  if (!r) notFound();
  return <RenderSections sections={r.sections} settings={s} />;
}
