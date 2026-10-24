import { getAdmin } from '@/lib/admin-auth';
import { createClient } from '@/lib/supabase/server';
import AdminShell from '@/components/admin/AdminShell';
import SignOut from '@/components/admin/SignOut';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center">
        <div className="card max-w-sm p-8"><h1 className="text-lg font-bold">No admin access</h1><p className="mt-2 text-sm text-slate-600">This account isn't on the admin list. Ask an existing admin to add you.</p><div className="mt-6"><SignOut /></div></div>
      </div>
    );
  }
  const { count } = await createClient().from('messages').select('id', { count: 'exact', head: true }).eq('read', false);
  return <AdminShell email={admin.email || ''} unread={count || 0}>{children}</AdminShell>;
}
