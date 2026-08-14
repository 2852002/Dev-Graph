"use client";

import { useEffect, useRef, useState } from "react";
import type { PackageSummary } from "@/lib/types";
import { PackageCard } from "@/components/PackageCard";
import { EmptyState, ErrorPanel, Skeleton } from "@/components/ui/States";

export function SearchExplorer({ initialResults }: { initialResults: PackageSummary[] }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PackageSummary[]>(initialResults);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/packages?q=${encodeURIComponent(query)}`);
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Search failed.");
        setResults(body);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed.");
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-faint)]">
          ⌕
        </span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search packages by name (e.g. router, http, cli)…"
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] py-2.5 pl-10 pr-4 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] focus:border-teal-400/50 focus:outline-none focus:ring-2 focus:ring-teal-400/20"
        />
      </div>

      {error && <ErrorPanel message={error} />}

      {!error && loading && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[124px]" />
          ))}
        </div>
      )}

      {!error && !loading && results.length === 0 && (
        <EmptyState
          icon="⌕"
          title={`No packages match "${query}"`}
          description="Try a shorter or different search term."
        />
      )}

      {!error && !loading && results.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((pkg) => (
            <PackageCard key={pkg.name} pkg={pkg} />
          ))}
        </div>
      )}
    </div>
  );
}
