'use server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { getAdmin } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function revalidateSite() {
  if (!(await getAdmin())) return { error: 'Not allowed' };
  revalidateTag('site');
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function addAdmin(email: string, password?: string) {
  if (!(await getAdmin())) return { error: 'Not allowed' };
  email = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a valid email' };
  const sb = createAdminClient();
  const { error: e1 } = await sb.from('admins').upsert({ email });
  if (e1) return { error: e1.message };
  if (password && password.length < 8) return { error: 'Password must be at least 8 characters' };
  const { error } = await sb.auth.admin.createUser({ email, password: password || undefined, email_confirm: true });
  if (error && !/already/i.test(error.message)) return { error: error.message };
  if (error && password) {
    const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
    const u = data?.users.find((x) => x.email?.toLowerCase() === email);
    if (u) await sb.auth.admin.updateUserById(u.id, { password });
  }
  return { ok: true };
}

export async function removeAdmin(email: string) {
  const me = await getAdmin();
  if (!me) return { error: 'Not allowed' };
  if (me.email?.toLowerCase() === email.toLowerCase()) return { error: "You can't remove yourself" };
  const { error } = await createAdminClient().from('admins').delete().eq('email', email);
  return error ? { error: error.message } : { ok: true };
}
