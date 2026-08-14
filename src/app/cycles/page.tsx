import Link from "next/link";
import { getCycles } from "@/lib/queries";
import { EmptyState, ErrorPanel } from "@/components/ui/States";

export const dynamic = "force-dynamic";

export default async function CyclesPage() {
  let cycles;
  let error: string | null = null;
  try {
    cycles = await getCycles();
  } catch (err) {
    error = err instanceof Error ? err.message : "Unknown error.";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">Circular dependencies</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)]">
          A circular dependency is a package that transitively depends on itself — A needs B, B needs C,
          C needs A again. It can deadlock installers and makes safe upgrades and removals nearly
          impossible to reason about. Finding cycles is a single variable-length self-join in Cypher;
          in SQL it needs a recursive CTE with an explicit visited-set guard to avoid infinite recursion.
        </p>
      </div>

      {error && <ErrorPanel message={error} />}

      {!error && cycles && cycles.length === 0 && (
        <EmptyState icon="✓" title="No circular dependencies found" description="The dependency graph is a clean DAG." />
      )}

      {!error && cycles && cycles.length > 0 && (
        <div className="flex flex-col gap-3">
          {cycles.map((cycle, i) => (
            <div key={i} className="rounded-xl border border-orange-400/25 bg-orange-400/5 p-4">
              <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
                {cycle.packages.map((name, idx) => (
                  <span key={idx} className="flex items-center gap-2">
                    <Link href={`/package/${encodeURIComponent(name)}`} className="text-orange-700 hover:underline">
                      {name}
                    </Link>
                    {idx < cycle.packages.length - 1 && <span className="text-orange-500/60">→</span>}
                  </span>
                ))}
                <span className="text-orange-500/60">→</span>
                <span className="text-orange-700/60">{cycle.packages[0]}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
