import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') || '/admin';
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/admin';
  if (code) {
    const { error } = await createClient().auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safe, url.origin));
  }
  return NextResponse.redirect(new URL('/admin/login?error=link', url.origin));
}
