import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-dvh grid place-items-center bg-cream p-8 font-almendra text-navy text-center">
      <div>
        <p className="font-almendra font-bold text-6xl">404</p>
        <p className="mt-3 text-lg">This invitation doesn&apos;t exist or the link is incorrect.</p>
        <Link href="/" className="mt-6 inline-block underline">Back home</Link>
      </div>
    </main>
  );
}
