import Link from 'next/link';
export default function NotFound() {
  return (
    <section className="grid min-h-[60vh] place-items-center py-24 text-center">
      <div className="container-x">
        <p className="font-display text-7xl font-extrabold text-gradient">404</p>
        <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-slate-600">The page you're looking for doesn't exist or has moved.</p>
        <Link href="/" className="btn-primary mt-8">Back to home</Link>
      </div>
    </section>
  );
}
