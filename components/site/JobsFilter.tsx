'use client';
import { useState } from 'react';
export default function JobsFilter({ depts }: { depts: string[] }) {
  const [sel, setSel] = useState('');
  function pick(d: string) {
    setSel(d);
    document.querySelectorAll<HTMLElement>('#job-list .job-card').forEach((el) => { el.style.display = !d || el.dataset.dept === d ? '' : 'none'; });
  }
  return (
    <div className="mb-6 flex flex-wrap justify-center gap-2">
      {['', ...depts].map((d) => (
        <button key={d || 'all'} onClick={() => pick(d)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${sel === d ? 'bg-primary text-white shadow-lg shadow-primary/25' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-primary'}`}>{d || 'All roles'}</button>
      ))}
    </div>
  );
}
