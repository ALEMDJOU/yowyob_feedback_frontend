'use client';

export default function NotFound() {
  return (
    <main className="px-5 py-[100px] text-center">
      <h1 className="my-[0.67em] text-[2em] font-bold">404 - Page Not Found</h1>
      <p>Sorry, the page you&apos;re looking for doesn&apos;t exist.</p>
      <a
        href="/"
        className="mt-5 inline-block rounded-lg bg-[#667eea] px-5 py-2.5 text-white no-underline"
      >
        Go back home
      </a>
    </main>
  );
}
