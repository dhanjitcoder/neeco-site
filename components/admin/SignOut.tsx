'use client';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
export default function SignOut({ compact = false }: { compact?: boolean }) {
  return (
    <button onClick={async () => { await createClient().auth.signOut(); localStorage.removeItem('neeco_admin'); location.href = '/admin/login'; }}
      className={compact ? 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white' : 'btn-ghost'}>
      <LogOut className="h-4 w-4" />Sign out
    </button>
  );
}
