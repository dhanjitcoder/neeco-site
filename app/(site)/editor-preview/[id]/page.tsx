import type { Metadata } from 'next';
import { getAdmin } from '@/lib/admin-auth';
import { createClient } from '@/lib/supabase/server';
import { getSettings } from '@/lib/content';
import RenderSections from '@/components/site/Sections';
import PreviewBridge from '@/components/site/PreviewBridge';
import type { Section } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false }, title: 'Preview' };

export default async function EditorPreview({ params }: { params: { id: string } }) {
  const admin = await getAdmin();
  if (!admin) return <div className="container-x py-32 text-center text-slate-500">Sign in to the admin to see the live preview.</div>;
  const sb = createClient();
  const [{ data: draft }, { data: live }, settings] = await Promise.all([
    sb.from('page_drafts').select('sections').eq('page_id', params.id).maybeSingle(),
    sb.from('sections').select('*').eq('page_id', params.id).order('position'),
    getSettings(),
  ]);
  const sections = ((draft?.sections as Section[] | undefined) ?? (live as Section[]) ?? []).filter((s) => s.visible !== false);
  return (
    <>
      {sections.length ? <RenderSections sections={sections} settings={settings} preview /> : <div className="container-x py-40 text-center text-slate-400">This page has no visible sections yet.</div>}
      <PreviewBridge pageId={params.id} />
    </>
  );
}
