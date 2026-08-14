import Link from "next/link";
import type { PackageSummary } from "@/lib/types";
import { formatCompactNumber } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";

export function PackageCard({ pkg }: { pkg: PackageSummary }) {
  return (
    <Link
      href={`/package/${encodeURIComponent(pkg.name)}`}
      className="group flex flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4 transition-colors hover:border-teal-400/40 hover:bg-[var(--color-bg-elevated)]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="truncate font-mono text-[15px] font-medium text-[var(--color-text)] group-hover:text-teal-300">
          {pkg.name}
        </span>
        <span className="shrink-0 text-xs text-[var(--color-text-faint)]">v{pkg.version}</span>
      </div>
      <p className="line-clamp-2 text-sm text-[var(--color-text-muted)]">{pkg.description}</p>
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        <Badge>{formatCompactNumber(pkg.weeklyDownloads)}/wk</Badge>
        <Badge>{pkg.dependentCount} dependents</Badge>
        <Badge>{pkg.dependencyCount} deps</Badge>
        {pkg.vulnerabilityCount > 0 && <Badge tone="warning">{pkg.vulnerabilityCount} CVE{pkg.vulnerabilityCount > 1 ? "s" : ""}</Badge>}
      </div>
    </Link>
  );
}
