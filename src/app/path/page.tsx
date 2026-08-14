"use client";

import { useState } from "react";
import Link from "next/link";
import type { PathResult } from "@/lib/types";
import { PackageAutocomplete } from "@/components/PackageAutocomplete";
import { EmptyState, ErrorPanel, Skeleton } from "@/components/ui/States";

export default function PathFinderPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [result, setResult] = useState<PathResult | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function findPath(e: React.FormEvent) {
    e.preventDefault();
    if (!from.trim() || !to.trim()) return;
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch(`/api/path?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Path lookup failed.");
      setResult(body);
      setStatus("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Path lookup failed.");
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">Dependency path finder</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)]">
          Pick two packages to see the shortest chain of dependencies connecting them — useful for
          answering &quot;why on earth is this in my install?&quot;. Under the hood this is a single{" "}
          <code className="rounded bg-slate-900/5 px-1 py-0.5 font-mono text-xs">shortestPath()</code> Cypher call.
        </p>
      </div>

      <form onSubmit={findPath} className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <PackageAutocomplete label="From (depends on…)" value={from} onChange={setFrom} placeholder="e.g. swift-router-cli" />
        <PackageAutocomplete label="To" value={to} onChange={setTo} placeholder="e.g. lodasher" />
        <button
          type="submit"
          disabled={!from.trim() || !to.trim() || status === "loading"}
          className="h-[42px] shrink-0 rounded-lg bg-teal-400 px-5 text-sm font-medium text-[#04120f] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Find path
        </button>
      </form>

      {status === "loading" && <Skeleton className="h-24" />}
      {status === "error" && <ErrorPanel message={error ?? undefined} />}

      {status === "ready" && result && !result.found && (
        <EmptyState
          icon="✕"
          title={`No dependency path from "${result.from}" to "${result.to}"`}
          description="They may be connected in the other direction, or not connected at all."
        />
      )}

      {status === "ready" && result && result.found && (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5">
          <p className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
            {result.length} hop{result.length > 1 ? "s" : ""}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {result.nodes.map((node, i) => (
              <div key={i} className="flex items-center gap-2">
                <Link
                  href={`/package/${encodeURIComponent(node.name)}`}
                  className="rounded-lg border border-teal-400/30 bg-teal-400/5 px-3 py-1.5 font-mono text-sm text-teal-700 hover:bg-teal-400/10"
                >
                  {node.name}
                </Link>
                {i < result.nodes.length - 1 && (
                  <div className="flex flex-col items-center text-[var(--color-text-faint)]">
                    <span>→</span>
                    <span className="font-mono text-[10px]">{result.relationships[i]?.versionRange ?? ""}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
