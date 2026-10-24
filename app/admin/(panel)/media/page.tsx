'use client';
import { MediaGrid } from '@/components/admin/MediaPicker';
import { PageTitle } from '@/components/admin/ui';
export default function MediaAdmin() {
  return (<div><PageTitle title="Media library" subtitle="Upload images once and reuse them anywhere on the site." /><div className="card p-6"><MediaGrid /></div></div>);
}
