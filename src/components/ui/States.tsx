export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse-soft rounded-md bg-white/5 ${className}`} />;
}

export function EmptyState({
  title,
  description,
  icon = "○",
}: {
  title: string;
  description?: string;
  icon?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--color-border)] px-6 py-14 text-center">
      <div className="text-2xl text-[var(--color-text-faint)]">{icon}</div>
      <p className="text-sm font-medium text-[var(--color-text)]">{title}</p>
      {description && <p className="max-w-sm text-sm text-[var(--color-text-muted)]">{description}</p>}
    </div>
  );
}

export function ErrorPanel({ message }: { message?: string }) {
  return (
    <div className="rounded-xl border border-red-400/25 bg-red-400/5 px-6 py-8">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-lg text-red-300">⚠</span>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-red-200">Can&apos;t reach the database</p>
          <p className="text-sm text-red-200/80">
            {message ?? "The CognoDB instance did not respond."}
          </p>
          <p className="text-sm text-red-200/60">
            Check that <code className="rounded bg-black/30 px-1 py-0.5 font-mono">NEO4J_URI</code>,{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono">NEO4J_USERNAME</code> and{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono">NEO4J_PASSWORD</code> are set
            correctly and that the instance is running, then reload this page.
          </p>
        </div>
      </div>
    </div>
  );
}
