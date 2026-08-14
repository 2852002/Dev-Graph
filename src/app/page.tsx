import Link from "next/link";
import { getStats, searchPackages } from "@/lib/queries";

// Always hit the database on request — this page reports live graph state,
// so it must never be frozen into a static build-time snapshot.
export const dynamic = "force-dynamic";
import { formatCompactNumber } from "@/lib/format";
import { StatCard } from "@/components/ui/StatCard";
import { ErrorPanel } from "@/components/ui/States";
import { SearchExplorer } from "@/components/SearchExplorer";

export default async function DashboardPage() {
  let stats;
  let topPackages;
  let loadError: string | null = null;

  try {
    [stats, topPackages] = await Promise.all([getStats(), searchPackages("", 12)]);
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Unknown error.";
  }

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">
          Explore the open-source supply chain
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)]">
          SupplyLens models a package ecosystem as a graph: packages, the maintainers behind them,
          the dependencies between them, and the vulnerabilities that ride along. Search a package
          below, or jump straight to{" "}
          <Link href="/risk" className="text-teal-300 hover:underline">
            maintainer risk
          </Link>
          ,{" "}
          <Link href="/path" className="text-teal-300 hover:underline">
            path finding
          </Link>{" "}
          or{" "}
          <Link href="/cycles" className="text-teal-300 hover:underline">
            circular dependencies
          </Link>
          .
        </p>
      </section>

      {loadError && <ErrorPanel message={loadError} />}

      {stats && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Packages" value={formatCompactNumber(stats.packageCount)} />
          <StatCard label="Maintainers" value={formatCompactNumber(stats.maintainerCount)} />
          <StatCard label="Dependency edges" value={formatCompactNumber(stats.dependencyEdgeCount)} />
          <StatCard
            label="Known vulnerabilities"
            value={formatCompactNumber(stats.vulnerabilityCount)}
            tone={stats.vulnerabilityCount > 0 ? "warning" : "default"}
          />
          <StatCard
            label="Circular dependencies"
            value={formatCompactNumber(stats.cycleCount)}
            hint={stats.cycleCount > 0 ? "See the Circular Deps view" : undefined}
            tone={stats.cycleCount > 0 ? "warning" : "default"}
          />
        </section>
      )}

      {topPackages && (
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
            Search packages
          </h2>
          <SearchExplorer initialResults={topPackages} />
        </section>
      )}
    </div>
  );
}
