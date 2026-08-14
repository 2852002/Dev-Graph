export type Severity = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";

export interface PackageSummary {
  name: string;
  version: string;
  description: string;
  weeklyDownloads: number;
  maintainerCount: number;
  dependencyCount: number;
  dependentCount: number;
  vulnerabilityCount: number;
}

export interface PackageDetail extends PackageSummary {
  createdAt: string;
  license: string | null;
  maintainers: { username: string; name: string; since: string }[];
  dependencies: { name: string; versionRange: string; type: string }[];
  dependents: { name: string; versionRange: string; type: string }[];
  vulnerabilities: {
    id: string;
    severity: Severity;
    description: string;
    fixedInVersion: string | null;
  }[];
}

export interface BlastRadiusNode {
  name: string;
  hops: number;
  weeklyDownloads: number;
}

export interface BlastRadiusResult {
  root: string;
  rootVulnerabilities: { id: string; severity: Severity }[];
  affectedCount: number;
  totalWeeklyDownloadsAffected: number;
  nodesByHop: BlastRadiusNode[];
}

export interface DependencyTreeNode {
  name: string;
  hops: number;
}

export interface RiskEntry {
  username: string;
  name: string;
  soloPackageCount: number;
  soloPackages: string[];
  transitiveBlastRadius: number;
}

export interface PathResult {
  found: boolean;
  from: string;
  to: string;
  length: number;
  nodes: { name: string }[];
  relationships: { type: string; versionRange: string | null }[];
}

export interface CycleResult {
  packages: string[];
}

export interface GraphStats {
  packageCount: number;
  maintainerCount: number;
  dependencyEdgeCount: number;
  vulnerabilityCount: number;
  cycleCount: number;
}
