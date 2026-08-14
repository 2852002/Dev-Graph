"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { RiskEntry } from "@/lib/types";
import { formatCompactNumber } from "@/lib/format";
import { EmptyState, ErrorPanel, Skeleton } from "@/components/ui/States";
import { Badge } from "@/components/ui/Badge";

export default function RiskPage() {
  const [entries, setEntries] = useState<RiskEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/risk")
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Failed to load risk data.");
        setEntries(body);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load risk data."));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">Maintainer bus-factor risk</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)]">
          A package with exactly one maintainer is a single point of failure: if that person&apos;s
          account is compromised, or they simply stop responding, everything that transitively depends
          on their package inherits the risk. This ranks maintainers by how many packages downstream
          would be affected — a query that needs a recursive transitive closure per maintainer, computed
          fresh on every load.
        </p>
      </div>

      {error && <ErrorPanel message={error} />}

      {!error && !entries && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      )}

      {!error && entries && entries.length === 0 && (
        <EmptyState icon="✓" title="No single points of failure found" description="Every package has more than one maintainer." />
      )}

      {!error && entries && entries.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/[0.03] text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Maintainer</th>
                <th className="px-4 py-2.5 text-left font-medium">Solely maintains</th>
                <th className="px-4 py-2.5 text-left font-medium">Transitive blast radius</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {entries.map((entry, i) => (
                <tr key={entry.username} className="hover:bg-slate-900/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--color-text)]">
                      {i < 3 && <span className="mr-1.5 text-orange-600">⚠</span>}
                      {entry.name}
                    </div>
                    <div className="text-xs text-[var(--color-text-faint)]">@{entry.username}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {entry.soloPackages.map((p) => (
                        <Link key={p} href={`/package/${encodeURIComponent(p)}`}>
                          <Badge>{p}</Badge>
                        </Link>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums text-[var(--color-text)]">
                    {formatCompactNumber(entry.transitiveBlastRadius)} packages
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
