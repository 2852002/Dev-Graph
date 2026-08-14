import type { Session } from "neo4j-driver";
import { withSession } from "./neo4j";
import type {
  PackageSummary,
  PackageDetail,
  BlastRadiusResult,
  DependencyTreeNode,
  RiskEntry,
  PathResult,
  CycleResult,
  GraphStats,
  Severity,
} from "./types";

/**
 * Every function below issues parameterised Cypher (never string
 * concatenation) through the shared driver in ../neo4j.ts. Read queries use
 * an explicit READ session; the seed/clear scripts use WRITE sessions.
 *
 * Max traversal depth is capped at a literal (not a parameter — Cypher does
 * not allow parameters inside variable-length range bounds) so a pathological
 * query can't run away on the free-tier instance.
 */
const MAX_HOPS = 8;

// ---------------------------------------------------------------------------
// Dashboard stats
// ---------------------------------------------------------------------------

export async function getStats(): Promise<GraphStats> {
  const counts = await withSession(async (session) => {
    // A neo4j-driver Session processes one auto-commit query at a time —
    // overlapping session.run() calls without awaiting each in turn throws
    // "session has ongoing work", so these run sequentially rather than
    // via Promise.all.
    const packages = await session.run("MATCH (p:Package) RETURN count(p) AS c");
    const maintainers = await session.run("MATCH (m:Maintainer) RETURN count(m) AS c");
    const deps = await session.run("MATCH ()-[r:DEPENDS_ON]->() RETURN count(r) AS c");
    const vulns = await session.run("MATCH (v:Vulnerability) RETURN count(v) AS c");
    return {
      packageCount: packages.records[0]?.get("c") ?? 0,
      maintainerCount: maintainers.records[0]?.get("c") ?? 0,
      dependencyEdgeCount: deps.records[0]?.get("c") ?? 0,
      vulnerabilityCount: vulns.records[0]?.get("c") ?? 0,
    };
  });
  const cycles = await getCycles(50);
  return { ...counts, cycleCount: cycles.length };
}

// ---------------------------------------------------------------------------
// Search / list packages
// ---------------------------------------------------------------------------

export async function searchPackages(query: string, limit = 30): Promise<PackageSummary[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (p:Package)
       WHERE $query = '' OR toLower(p.name) CONTAINS toLower($query)
       OPTIONAL MATCH (p)-[:DEPENDS_ON]->(dep:Package)
       OPTIONAL MATCH (dependent:Package)-[:DEPENDS_ON]->(p)
       OPTIONAL MATCH (m:Maintainer)-[:MAINTAINS]->(p)
       OPTIONAL MATCH (p)-[:AFFECTED_BY]->(v:Vulnerability)
       RETURN p.name AS name,
              p.version AS version,
              p.description AS description,
              p.weeklyDownloads AS weeklyDownloads,
              count(DISTINCT dep) AS dependencyCount,
              count(DISTINCT dependent) AS dependentCount,
              count(DISTINCT m) AS maintainerCount,
              count(DISTINCT v) AS vulnerabilityCount
       ORDER BY p.weeklyDownloads DESC
       LIMIT $limit`,
      { query, limit }
    );
    return result.records.map((r) => ({
      name: r.get("name"),
      version: r.get("version"),
      description: r.get("description"),
      weeklyDownloads: r.get("weeklyDownloads"),
      dependencyCount: r.get("dependencyCount"),
      dependentCount: r.get("dependentCount"),
      maintainerCount: r.get("maintainerCount"),
      vulnerabilityCount: r.get("vulnerabilityCount"),
    }));
  });
}

// ---------------------------------------------------------------------------
// Package detail
// ---------------------------------------------------------------------------

export async function getPackageDetail(name: string): Promise<PackageDetail | null> {
  return withSession(async (session) => {
    const base = await session.run(
      `MATCH (p:Package {name: $name})
       OPTIONAL MATCH (p)-[:LICENSED_UNDER]->(lic:License)
       RETURN p.name AS name, p.version AS version, p.description AS description,
              p.weeklyDownloads AS weeklyDownloads, p.createdAt AS createdAt,
              lic.spdxId AS license`,
      { name }
    );
    if (base.records.length === 0) return null;
    const row = base.records[0]!;

    // Sequential, not Promise.all: a single Session can't have more than
    // one auto-commit query in flight at a time.
    const maintainers = await fetchMaintainers(session, name);
    const dependencies = await fetchDependencies(session, name);
    const dependents = await fetchDependents(session, name);
    const vulnerabilities = await fetchVulnerabilities(session, name);

    return {
      name: row.get("name"),
      version: row.get("version"),
      description: row.get("description"),
      weeklyDownloads: row.get("weeklyDownloads"),
      createdAt: row.get("createdAt"),
      license: row.get("license"),
      maintainers,
      dependencies,
      dependents,
      vulnerabilities,
      maintainerCount: maintainers.length,
      dependencyCount: dependencies.length,
      dependentCount: dependents.length,
      vulnerabilityCount: vulnerabilities.length,
    };
  });
}

async function fetchMaintainers(session: Session, name: string) {
  const result = await session.run(
    `MATCH (m:Maintainer)-[r:MAINTAINS]->(:Package {name: $name})
     RETURN m.username AS username, m.name AS name, r.since AS since
     ORDER BY r.since ASC`,
    { name }
  );
  return result.records.map((r) => ({
    username: r.get("username"),
    name: r.get("name"),
    since: r.get("since"),
  }));
}

async function fetchDependencies(session: Session, name: string) {
  const result = await session.run(
    `MATCH (:Package {name: $name})-[r:DEPENDS_ON]->(dep:Package)
     RETURN dep.name AS name, r.versionRange AS versionRange, r.type AS type
     ORDER BY dep.name ASC`,
    { name }
  );
  return result.records.map((r) => ({
    name: r.get("name"),
    versionRange: r.get("versionRange"),
    type: r.get("type"),
  }));
}

async function fetchDependents(session: Session, name: string) {
  const result = await session.run(
    `MATCH (dependent:Package)-[r:DEPENDS_ON]->(:Package {name: $name})
     RETURN dependent.name AS name, r.versionRange AS versionRange, r.type AS type
     ORDER BY dependent.name ASC`,
    { name }
  );
  return result.records.map((r) => ({
    name: r.get("name"),
    versionRange: r.get("versionRange"),
    type: r.get("type"),
  }));
}

async function fetchVulnerabilities(session: Session, name: string) {
  const result = await session.run(
    `MATCH (:Package {name: $name})-[r:AFFECTED_BY]->(v:Vulnerability)
     RETURN v.id AS id, v.severity AS severity, v.description AS description,
            r.fixedInVersion AS fixedInVersion
     ORDER BY v.severity DESC`,
    { name }
  );
  return result.records.map((r) => ({
    id: r.get("id"),
    severity: r.get("severity") as Severity,
    description: r.get("description"),
    fixedInVersion: r.get("fixedInVersion"),
  }));
}

// ---------------------------------------------------------------------------
// Blast radius — multi-hop REVERSE traversal.
// "If this package were compromised (malicious code, hijacked account),
// which packages would transitively pull that code into their own tree?"
// ---------------------------------------------------------------------------

export async function getBlastRadius(name: string): Promise<BlastRadiusResult | null> {
  return withSession(async (session) => {
    const rootCheck = await session.run(`MATCH (p:Package {name: $name}) RETURN p`, { name });
    if (rootCheck.records.length === 0) return null;

    const vulns = await fetchVulnerabilities(session, name);
    const affected = await session.run(
      `MATCH (root:Package {name: $name})
       MATCH path = (affected:Package)-[:DEPENDS_ON*1..${MAX_HOPS}]->(root)
       WITH affected, min(length(path)) AS hops
       RETURN affected.name AS name, affected.weeklyDownloads AS weeklyDownloads, hops
       ORDER BY hops ASC, weeklyDownloads DESC`,
      { name }
    );

    const nodesByHop = affected.records.map((r) => ({
      name: r.get("name") as string,
      hops: r.get("hops") as number,
      weeklyDownloads: r.get("weeklyDownloads") as number,
    }));

    return {
      root: name,
      rootVulnerabilities: vulns.map((v) => ({ id: v.id, severity: v.severity })),
      affectedCount: nodesByHop.length,
      totalWeeklyDownloadsAffected: nodesByHop.reduce((sum, n) => sum + n.weeklyDownloads, 0),
      nodesByHop,
    };
  });
}

// ---------------------------------------------------------------------------
// Dependency tree — multi-hop FORWARD traversal.
// "What does this package transitively pull into a consumer's install?"
// ---------------------------------------------------------------------------

export async function getDependencyTree(name: string): Promise<DependencyTreeNode[] | null> {
  return withSession(async (session) => {
    const rootCheck = await session.run(`MATCH (p:Package {name: $name}) RETURN p`, { name });
    if (rootCheck.records.length === 0) return null;

    const result = await session.run(
      `MATCH (root:Package {name: $name})
       MATCH path = (root)-[:DEPENDS_ON*1..${MAX_HOPS}]->(dep:Package)
       WITH dep, min(length(path)) AS hops
       RETURN dep.name AS name, hops
       ORDER BY hops ASC, dep.name ASC`,
      { name }
    );
    return result.records.map((r) => ({ name: r.get("name"), hops: r.get("hops") }));
  });
}

// ---------------------------------------------------------------------------
// Maintainer risk / "bus factor" — an aggregation over a multi-hop
// transitive closure per maintainer. This is the query a relational schema
// handles worst: it needs a recursive CTE for the transitive closure *and*
// a correlated aggregate across a dynamic set of packages per maintainer.
// ---------------------------------------------------------------------------

export async function getMaintainerRisk(limit = 25): Promise<RiskEntry[]> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (m:Maintainer)-[:MAINTAINS]->(p:Package)
       WITH p, collect(m) AS maintainers
       WHERE size(maintainers) = 1
       WITH maintainers[0] AS soleMaintainer, p AS soloPackage
       OPTIONAL MATCH (affected:Package)-[:DEPENDS_ON*1..${MAX_HOPS}]->(soloPackage)
       WITH soleMaintainer, soloPackage, count(DISTINCT affected) AS blastRadius
       WITH soleMaintainer,
            collect(soloPackage.name) AS soloPackages,
            sum(blastRadius) AS transitiveBlastRadius
       RETURN soleMaintainer.username AS username, soleMaintainer.name AS name,
              size(soloPackages) AS soloPackageCount, soloPackages, transitiveBlastRadius
       ORDER BY transitiveBlastRadius DESC, soloPackageCount DESC
       LIMIT $limit`,
      { limit }
    );
    return result.records.map((r) => ({
      username: r.get("username"),
      name: r.get("name"),
      soloPackageCount: r.get("soloPackageCount"),
      soloPackages: r.get("soloPackages"),
      transitiveBlastRadius: r.get("transitiveBlastRadius"),
    }));
  });
}

// ---------------------------------------------------------------------------
// Shortest dependency path between two packages — "why does X depend on Y?"
// ---------------------------------------------------------------------------

export async function getShortestPath(from: string, to: string): Promise<PathResult> {
  return withSession(async (session) => {
    const result = await session.run(
      `MATCH (a:Package {name: $from}), (b:Package {name: $to})
       OPTIONAL MATCH p = shortestPath((a)-[:DEPENDS_ON*1..15]->(b))
       RETURN p`,
      { from, to }
    );
    const path = result.records[0]?.get("p");
    if (!path) {
      return { found: false, from, to, length: 0, nodes: [], relationships: [] };
    }
    return {
      found: true,
      from,
      to,
      length: path.length,
      nodes: path.segments
        .map((s: { start: { properties: { name: string } } }) => ({ name: s.start.properties.name }))
        .concat([{ name: path.end.properties.name }]),
      relationships: path.segments.map(
        (s: { relationship: { properties: { versionRange?: string } } }) => ({
          type: "DEPENDS_ON",
          versionRange: s.relationship.properties.versionRange ?? null,
        })
      ),
    };
  });
}

// ---------------------------------------------------------------------------
// Circular dependency detection — a package that transitively depends on
// itself. In standard Cypher this is a one-line variable-length self-join,
// `MATCH (p)-[:DEPENDS_ON*2..N]->(p)`; in SQL it needs a recursive CTE with
// an explicit visited-set guard to avoid infinite recursion.
//
// CognoDB's traversal engine, however, enforces *node* uniqueness inside a
// variable-length pattern (standard Cypher only enforces relationship
// uniqueness), so a path is pruned before it can ever return to its own
// start node — `*n..m` self-joins silently return zero rows even when a
// real cycle exists. We work around it with one query per candidate cycle
// length (2..6) using an explicit chain of fixed hops instead of `*n..m`;
// each is still a single parameterised, index-backed Cypher query.
// ---------------------------------------------------------------------------

const CYCLE_LENGTHS = [2, 3, 4, 5, 6];

export async function getCycles(limit = 20): Promise<CycleResult[]> {
  return withSession(async (session) => {
    const seen = new Set<string>();
    const cycles: CycleResult[] = [];

    for (const length of CYCLE_LENGTHS) {
      if (cycles.length >= limit) break;

      const vars = Array.from({ length: length + 1 }, (_, i) => `n${i}`);
      const chain = vars.map((v) => `(${v}:Package)`).join("-[:DEPENDS_ON]->");
      const distinctPairs = vars
        .slice(0, -1)
        .flatMap((a, i) => vars.slice(0, -1).slice(i + 1).map((b) => `${a}.name <> ${b}.name`));

      const result = await session.run(
        `MATCH ${chain}
         WHERE n0.name = n${length}.name${distinctPairs.length ? " AND " + distinctPairs.join(" AND ") : ""}
         RETURN [${vars.slice(0, -1).map((v) => `${v}.name`).join(", ")}] AS packages
         LIMIT 50`
      );

      for (const record of result.records) {
        const packages = record.get("packages") as string[];
        const key = [...packages].sort().join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        cycles.push({ packages });
        if (cycles.length >= limit) break;
      }
    }

    return cycles;
  });
}
