import type { Severity } from "@/lib/types";

const SEVERITY_STYLES: Record<Severity, string> = {
  LOW: "bg-blue-400/10 text-blue-700 ring-1 ring-inset ring-blue-400/30",
  MODERATE: "bg-amber-400/10 text-amber-700 ring-1 ring-inset ring-amber-400/30",
  HIGH: "bg-orange-400/10 text-orange-700 ring-1 ring-inset ring-orange-400/30",
  CRITICAL: "bg-red-400/10 text-red-700 ring-1 ring-inset ring-red-400/30",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium tracking-wide ${SEVERITY_STYLES[severity]}`}
    >
      {severity}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "warning";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-slate-900/[0.04] text-[var(--color-text-muted)] ring-1 ring-inset ring-[var(--color-border)]",
    brand: "bg-teal-400/10 text-teal-700 ring-1 ring-inset ring-teal-400/30",
    warning: "bg-orange-400/10 text-orange-700 ring-1 ring-inset ring-orange-400/30",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
