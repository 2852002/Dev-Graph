import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <p className="text-3xl">404</p>
      <p className="text-sm text-[var(--color-text-muted)]">This page doesn&apos;t exist.</p>
      <Link href="/" className="mt-2 text-sm text-teal-700 hover:underline">
        Back to Explore
      </Link>
    </div>
  );
}
