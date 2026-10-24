import 'server-only';
import { createClient } from './supabase/server';
export async function getAdmin() {
  const sb = createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: ok } = await sb.rpc('is_admin');
  return ok ? data.user : null;
}
