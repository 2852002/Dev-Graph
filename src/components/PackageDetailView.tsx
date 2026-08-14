"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PackageDetail, BlastRadiusResult, DependencyTreeNode } from "@/lib/types";
import { formatCompactNumber, formatDate } from "@/lib/format";
import { Badge, SeverityBadge } from "@/components/ui/Badge";
import { EmptyState, ErrorPanel, Skeleton } from "@/components/ui/States";

type Tab = "dependencies" | "dependents" | "vulnerabilities" | "blast-radius" | "tree";

const TABS: { id: Tab; label: string }[] = [
  { id: "dependencies", label: "Dependencies" },
  { id: "dependents", label: "Dependents" },
  { id: "vulnerabilities", label: "Vulnerabilities" },
  { id: "blast-radius", label: "Blast Radius" },
  { id: "tree", label: "Full Dependency Tree" },
];

export function PackageDetailView({ name }: { name: string }) {
  const [pkg, setPkg] = useState<PackageDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "not_found" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("dependencies");

  useEffect(() => {
    setStatus("loading");
    setPkg(null);
    fetch(`/api/packages/${encodeURIComponent(name)}`)
      .then(async (res) => {
        const body = await res.json();
        if (res.status === 404) {
          setStatus("not_found");
          return;
        }
        if (!res.ok) {
          setErrorMessage(body.message ?? "Failed to load package.");
          setStatus("error");
          return;
        }
        setPkg(body);
        setStatus("ready");
      })
      .catch((err) => {
        setErrorMessage(err instanceof Error ? err.message : "Failed to load package.");
        setStatus("error");
      });
  }, [name]);

  if (status === "loading") return <DetailSkeleton />;
  if (status === "not_found")
    return (
      <EmptyState
        icon="□"
        title={`Package "${name}" not found`}
        description="It may have been removed from the seed data, or the name is misspelled."
      />
    );
  if (status === "error") return <ErrorPanel message={errorMessage ?? undefined} />;
  if (!pkg) return null;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-mono text-xl font-semibold text-[var(--color-text)]">{pkg.name}</h1>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">{pkg.description}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge>v{pkg.version}</Badge>
            {pkg.license && <Badge>{pkg.license}</Badge>}
            <Badge>{formatCompactNumber(pkg.weeklyDownloads)} downloads/wk</Badge>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t border-[var(--color-border-subtle)] pt-4 text-sm sm:grid-cols-4">
          <Info label="First published" value={formatDate(pkg.createdAt)} />
          <Info label="Direct dependencies" value={String(pkg.dependencyCount)} />
          <Info label="Direct dependents" value={String(pkg.dependentCount)} />
          <Info label="Known vulnerabilities" value={String(pkg.vulnerabilityCount)} warn={pkg.vulnerabilityCount > 0} />
        </dl>

        <div className="border-t border-[var(--color-border-subtle)] pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
            Maintainers
          </p>
          {pkg.maintainers.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No maintainers on record.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {pkg.maintainers.map((m) => (
                <span
                  key={m.username}
                  className="rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-muted)]"
                  title={`Maintaining since ${formatDate(m.since)}`}
                >
                  {m.name} <span className="text-[var(--color-text-faint)]">@{m.username}</span>
                </span>
              ))}
            </div>
          )}
          {pkg.maintainers.length === 1 && (
            <p className="mt-2 text-xs text-orange-600">
              ⚠ Solely maintained by one person.{" "}
              <Link href="/risk" className="underline">
                See maintainer risk
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1 border-b border-[var(--color-border-subtle)]">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                tab === t.id
                  ? "border-teal-400 text-[var(--color-text)]"
                  : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              }`}
            >
              {t.label}
              {t.id === "dependencies" && ` (${pkg.dependencyCount})`}
              {t.id === "dependents" && ` (${pkg.dependentCount})`}
              {t.id === "vulnerabilities" && ` (${pkg.vulnerabilityCount})`}
            </button>
          ))}
        </div>

        {tab === "dependencies" && <EdgeList rows={pkg.dependencies} emptyLabel="This package has no dependencies." />}
        {tab === "dependents" && <EdgeList rows={pkg.dependents} emptyLabel="No other package depends on this one directly." />}
        {tab === "vulnerabilities" && <VulnerabilityList vulns={pkg.vulnerabilities} />}
        {tab === "blast-radius" && <BlastRadiusPanel name={pkg.name} />}
        {tab === "tree" && <DependencyTreePanel name={pkg.name} />}
      </section>
    </div>
  );
}

function Info({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-[var(--color-text-faint)]">{label}</dt>
      <dd className={`mt-0.5 font-medium ${warn ? "text-orange-600" : "text-[var(--color-text)]"}`}>{value}</dd>
    </div>
  );
}

function EdgeList({
  rows,
  emptyLabel,
}: {
  rows: { name: string; versionRange: string; type: string }[];
  emptyLabel: string;
}) {
  if (rows.length === 0) return <EmptyState title={emptyLabel} icon="—" />;
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--color-border)]">
      <table className="w-full text-sm">
        <thead className="bg-slate-900/[0.03] text-xs uppercase tracking-wide text-[var(--color-text-faint)]">
          <tr>
            <th className="px-4 py-2.5 text-left font-medium">Package</th>
            <th className="px-4 py-2.5 text-left font-medium">Version range</th>
            <th className="px-4 py-2.5 text-left font-medium">Type</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {rows.map((row) => (
            <tr key={row.name} className="hover:bg-slate-900/[0.02]">
              <td className="px-4 py-2.5">
                <Link href={`/package/${encodeURIComponent(row.name)}`} className="font-mono text-teal-700 hover:underline">
                  {row.name}
                </Link>
              </td>
              <td className="px-4 py-2.5 font-mono text-xs text-[var(--color-text-muted)]">{row.versionRange}</td>
              <td className="px-4 py-2.5">
                <Badge>{row.type}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VulnerabilityList({ vulns }: { vulns: PackageDetail["vulnerabilities"] }) {
  if (vulns.length === 0)
    return <EmptyState icon="✓" title="No known vulnerabilities" description="Nothing on record for this package." />;
  return (
    <div className="flex flex-col gap-3">
      {vulns.map((v) => (
        <div key={v.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm font-medium text-[var(--color-text)]">{v.id}</span>
            <SeverityBadge severity={v.severity} />
          </div>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">{v.description}</p>
          <p className="mt-2 text-xs text-[var(--color-text-faint)]">
            {v.fixedInVersion ? `Fixed in v${v.fixedInVersion}` : "No fix published yet"}
          </p>
        </div>
      ))}
    </div>
  );
}

function BlastRadiusPanel({ name }: { name: string }) {
  const [data, setData] = useState<BlastRadiusResult | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setStatus("loading");
    fetch(`/api/packages/${encodeURIComponent(name)}/blast-radius`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Failed to compute blast radius.");
        setData(body);
        setStatus("ready");
      })
      .catch((err) => {
        setErrorMessage(err instanceof Error ? err.message : "Failed to compute blast radius.");
        setStatus("error");
      });
  }, [name]);

  if (status === "loading")
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-40" />
      </div>
    );
  if (status === "error") return <ErrorPanel message={errorMessage ?? undefined} />;
  if (!data) return null;

  if (data.affectedCount === 0) {
    return (
      <EmptyState
        icon="✓"
        title="Nothing depends on this package (directly or transitively)"
        description="If it were compromised today, no other package in the graph would inherit the risk."
      />
    );
  }

  const grouped = new Map<number, typeof data.nodesByHop>();
  for (const node of data.nodesByHop) {
    if (!grouped.has(node.hops)) grouped.set(node.hops, []);
    grouped.get(node.hops)!.push(node);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl border border-orange-400/25 bg-orange-400/5 p-4 text-sm text-orange-900">
        If <span className="font-mono text-orange-700">{name}</span> were compromised (malicious code, a
        hijacked maintainer account, a bad release), <strong>{data.affectedCount} package{data.affectedCount === 1 ? "" : "s"}</strong> would
        transitively pull that code in, representing about{" "}
        <strong>{formatCompactNumber(data.totalWeeklyDownloadsAffected)}</strong> combined weekly downloads of
        exposure.
        {data.rootVulnerabilities.length > 0 && (
          <span>
            {" "}
            It already has {data.rootVulnerabilities.length} known vulnerabilit
            {data.rootVulnerabilities.length === 1 ? "y" : "ies"}:{" "}
            {data.rootVulnerabilities.map((v) => (
              <span key={v.id} className="mr-1 inline-flex align-middle">
                <SeverityBadge severity={v.severity} />
              </span>
            ))}
          </span>
        )}
      </div>

      {[...grouped.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([hops, nodes]) => (
          <div key={hops}>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
              {hops} hop{hops > 1 ? "s" : ""} away · {nodes.length} package{nodes.length > 1 ? "s" : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              {nodes.map((n) => (
                <Link
                  key={n.name}
                  href={`/package/${encodeURIComponent(n.name)}`}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-text-muted)] hover:border-teal-400/40 hover:text-teal-700"
                >
                  {n.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

function DependencyTreePanel({ name }: { name: string }) {
  const [nodes, setNodes] = useState<DependencyTreeNode[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setStatus("loading");
    fetch(`/api/packages/${encodeURIComponent(name)}/dependency-tree`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Failed to compute dependency tree.");
        setNodes(body.nodes);
        setStatus("ready");
      })
      .catch((err) => {
        setErrorMessage(err instanceof Error ? err.message : "Failed to compute dependency tree.");
        setStatus("error");
      });
  }, [name]);

  if (status === "loading") return <Skeleton className="h-40" />;
  if (status === "error") return <ErrorPanel message={errorMessage ?? undefined} />;
  if (!nodes) return null;

  if (nodes.length === 0) {
    return <EmptyState icon="—" title="This package pulls in nothing transitively" />;
  }

  const grouped = new Map<number, typeof nodes>();
  for (const node of nodes) {
    if (!grouped.has(node.hops)) grouped.set(node.hops, []);
    grouped.get(node.hops)!.push(node);
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-[var(--color-text-muted)]">
        Installing <span className="font-mono text-[var(--color-text)]">{name}</span> transitively pulls in{" "}
        <strong className="text-[var(--color-text)]">{nodes.length}</strong> other package
        {nodes.length === 1 ? "" : "s"}.
      </p>
      {[...grouped.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([hops, group]) => (
          <div key={hops}>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
              {hops} hop{hops > 1 ? "s" : ""} away · {group.length} package{group.length > 1 ? "s" : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              {group.map((n) => (
                <Link
                  key={n.name}
                  href={`/package/${encodeURIComponent(n.name)}`}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-text-muted)] hover:border-teal-400/40 hover:text-teal-700"
                >
                  {n.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <Skeleton className="h-48" />
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-56" />
    </div>
  );
}
