/**
 * Synthetic-but-realistic seed data for SupplyLens.
 *
 * Every package/maintainer name here is fictional (styled after real npm
 * conventions, not copied from real packages) so nothing in this demo could
 * be misread as a factual claim about a real project's security posture.
 *
 * The generator is deterministic (fixed PRNG seed) so `npm run db:seed`
 * produces the same graph every time, which makes the README screenshots
 * and query walkthroughs reproducible.
 */

// --- deterministic PRNG (mulberry32) ---------------------------------------
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20260812);
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;
const int = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const chance = (p: number) => rng() < p;

// --- types -------------------------------------------------------------

export interface SeedPackage {
  name: string;
  version: string;
  description: string;
  weeklyDownloads: number;
  createdAt: string;
}
export interface SeedMaintainer {
  username: string;
  name: string;
}
export interface SeedLicense {
  spdxId: string;
  name: string;
}
export interface SeedVulnerability {
  id: string;
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  description: string;
  publishedAt: string;
}
export interface DependsOnEdge {
  from: string;
  to: string;
  versionRange: string;
  type: "direct" | "dev" | "peer";
}
export interface MaintainsEdge {
  username: string;
  package: string;
  since: string;
}
export interface AffectedByEdge {
  package: string;
  vulnerability: string;
  fixedInVersion: string | null;
}
export interface LicensedUnderEdge {
  package: string;
  license: string;
}

export interface SeedData {
  packages: SeedPackage[];
  maintainers: SeedMaintainer[];
  licenses: SeedLicense[];
  vulnerabilities: SeedVulnerability[];
  dependsOn: DependsOnEdge[];
  maintains: MaintainsEdge[];
  affectedBy: AffectedByEdge[];
  licensedUnder: LicensedUnderEdge[];
}

// --- fixed hub packages (high fan-in, like lodash/react/express IRL) ----
const HUBS: { name: string; description: string }[] = [
  { name: "lodasher", description: "A modern utility library delivering modularity, performance and extras." },
  { name: "reactive-core", description: "A declarative UI library for building component-based interfaces." },
  { name: "expresso-http", description: "Fast, unopinionated, minimalist web framework for Node.js." },
  { name: "axioma-http", description: "Promise based HTTP client for the browser and Node.js." },
  { name: "webpack-forge", description: "A static module bundler for modern JavaScript applications." },
  { name: "baborate", description: "A toolchain that transforms next-gen JavaScript into backwards-compatible code." },
  { name: "typesafe-ts", description: "A typed superset of JavaScript that compiles to plain JavaScript." },
  { name: "eslintify", description: "Pluggable linting utility for JavaScript and TypeScript." },
  { name: "chalkline", description: "Terminal string styling done right." },
  { name: "commando-cli", description: "The complete solution for building command-line interfaces." },
  { name: "momentum-dates", description: "Parse, validate, manipulate and display dates and times." },
  { name: "uuid-forge", description: "RFC-compliant unique identifier generation." },
  { name: "dotenvify", description: "Loads environment variables from a .env file into process.env." },
  { name: "jestful", description: "Delightful JavaScript testing with a focus on simplicity." },
  { name: "prettify-code", description: "An opinionated code formatter supporting many languages." },
  { name: "core-utils-js", description: "Low-level shared utilities used across the ecosystem." },
  { name: "streamline-io", description: "Utilities for working with Node.js streams." },
  { name: "schema-guard", description: "Runtime schema validation with static type inference." },
  { name: "logforge", description: "A fast, structured logger for Node.js services." },
  { name: "cryptolite", description: "Lightweight cryptography helpers built on native primitives." },
];

// --- name generator for the long tail -----------------------------------
const ADJ = [
  "swift", "tiny", "bright", "quiet", "solid", "clever", "brisk", "nimble",
  "steady", "sharp", "clean", "eager", "lucid", "vivid", "prime", "agile",
];
const NOUN = [
  "router", "parser", "cache", "queue", "socket", "widget", "forms", "grid",
  "auth", "session", "search", "upload", "editor", "charts", "table", "modal",
  "toast", "theme", "icons", "layout", "markdown", "pdf", "csv", "graphql",
  "state", "hooks", "store", "test-utils", "mock", "fixtures",
];
const SUFFIX = ["-js", "-cli", "-kit", "-lib", "-core", "-utils", "", "", ""];

function generateLongTailNames(count: number): string[] {
  const names = new Set<string>();
  while (names.size < count) {
    const name = `${pick(ADJ)}-${pick(NOUN)}${pick(SUFFIX)}`;
    names.add(name);
  }
  return [...names];
}

const FIRST_NAMES = [
  "Elena", "Marcus", "Priya", "Diego", "Fatima", "Ivan", "Noor", "Kenji",
  "Aisha", "Lucas", "Mei", "Omar", "Sofia", "Tariq", "Yuki", "Zara",
  "Nadia", "Felix", "Grace", "Hassan", "Ingrid", "Jamal", "Kira", "Leo",
];
const LAST_NAMES = [
  "Cross", "Reyes", "Kapoor", "Silva", "Novak", "Petrov", "Haddad", "Sato",
  "Khan", "Moreau", "Chen", "Osei", "Rossi", "Farah", "Tanaka", "Adler",
];

function randomPastDate(daysBack: number): string {
  const d = new Date();
  d.setDate(d.getDate() - int(1, daysBack));
  return d.toISOString().slice(0, 10);
}

const LICENSES: SeedLicense[] = [
  { spdxId: "MIT", name: "MIT License" },
  { spdxId: "Apache-2.0", name: "Apache License 2.0" },
  { spdxId: "ISC", name: "ISC License" },
  { spdxId: "BSD-3-Clause", name: "BSD 3-Clause License" },
  { spdxId: "GPL-3.0", name: "GNU General Public License v3.0" },
  { spdxId: "MPL-2.0", name: "Mozilla Public License 2.0" },
];
const LICENSE_WEIGHTS: readonly string[] = [
  ...Array(40).fill("MIT"),
  ...Array(20).fill("ISC"),
  ...Array(15).fill("Apache-2.0"),
  ...Array(10).fill("BSD-3-Clause"),
  ...Array(8).fill("MPL-2.0"),
  ...Array(7).fill("GPL-3.0"),
];

const LONG_TAIL_COUNT = 175;

export function generateSeedData(): SeedData {
  const packages: SeedPackage[] = [];
  const dependsOn: DependsOnEdge[] = [];
  const maintainers: SeedMaintainer[] = [];
  const maintains: MaintainsEdge[] = [];
  const licensedUnder: LicensedUnderEdge[] = [];

  // --- maintainers -------------------------------------------------------
  const usedUsernames = new Set<string>();
  const maintainerCount = 42;
  for (let i = 0; i < maintainerCount; i++) {
    const first = pick(FIRST_NAMES);
    const last = pick(LAST_NAMES);
    let username = `${first.toLowerCase()}-${last.toLowerCase()}`;
    let n = 1;
    while (usedUsernames.has(username)) username = `${first.toLowerCase()}-${last.toLowerCase()}${++n}`;
    usedUsernames.add(username);
    maintainers.push({ username, name: `${first} ${last}` });
  }

  // A handful of maintainers who we'll deliberately make "solo owners" of
  // high-impact packages, to populate the bus-factor / risk view.
  const riskyMaintainers = maintainers.slice(0, 5);
  const regularMaintainerPool = maintainers.slice(5);

  // --- packages: hubs first, then long tail (dependencies only ever
  // point at already-created packages, guaranteeing a DAG before we
  // splice in a couple of intentional cycles below). ---------------------
  const order: { name: string; description: string; isHub: boolean }[] = [
    ...HUBS.map((h) => ({ ...h, isHub: true })),
    ...generateLongTailNames(LONG_TAIL_COUNT).map((name) => ({
      name,
      description: `${pick(["A", "Yet another", "The", "A minimal", "A batteries-included"])} ${name.replace(/-/g, " ")} package for JavaScript projects.`,
      isHub: false,
    })),
  ];

  for (const [i, entry] of order.entries()) {
    const weeklyDownloads = entry.isHub
      ? int(800_000, 22_000_000)
      : Math.round(Math.exp(rng() * 8 + 3)); // log-normal-ish long tail, ~20 to ~500k
    packages.push({
      name: entry.name,
      version: `${int(0, 6)}.${int(0, 20)}.${int(0, 12)}`,
      description: entry.description,
      weeklyDownloads,
      createdAt: randomPastDate(3000),
    });

    // license
    licensedUnder.push({ package: entry.name, license: pick(LICENSE_WEIGHTS) });

    // maintainers: hubs get 2-4, long tail gets 1-2
    const maintainerN = entry.isHub ? int(2, 4) : int(1, 2);
    const isRiskySolo = !entry.isHub && chance(0.05) && maintainerN === 1;
    const chosen = isRiskySolo
      ? [pick(riskyMaintainers)]
      : Array.from({ length: maintainerN }, () => pick(regularMaintainerPool));
    const uniqueUsernames = [...new Set(chosen.map((m) => m.username))];
    for (const username of uniqueUsernames) {
      maintains.push({ username, package: entry.name, since: randomPastDate(2500) });
    }

    // dependencies: only look backwards at already-created packages,
    // weighted toward earlier (= more popular / hub) packages.
    if (i === 0) continue;
    const depCount = entry.isHub ? int(0, 3) : int(0, 6);
    const candidates = order.slice(0, i);
    const seenDeps = new Set<string>();
    for (let d = 0; d < depCount; d++) {
      // preferential attachment: bias toward the front of the list (hubs
      // and earlier, already-popular packages), like real-world npm graphs.
      const biasedIndex = Math.floor(Math.pow(rng(), 2.2) * candidates.length);
      const target = candidates[Math.min(biasedIndex, candidates.length - 1)]!;
      if (target.name === entry.name || seenDeps.has(target.name)) continue;
      seenDeps.add(target.name);
      dependsOn.push({
        from: entry.name,
        to: target.name,
        versionRange: `^${int(0, 6)}.${int(0, 20)}.0`,
        type: chance(0.75) ? "direct" : chance(0.5) ? "dev" : "peer",
      });
    }
  }

  // --- deliberate cycles, for the circular-dependency demo ---------------
  // A 3-node cycle and a 2-node cycle, each lightly wired into the main
  // graph via one extra inbound edge so they're reachable from search.
  const cycleNodes: SeedPackage[] = [
    { name: "legacy-plugin-alpha", version: "1.2.0", description: "Legacy plugin bridge (alpha).", weeklyDownloads: 4200, createdAt: randomPastDate(2900) },
    { name: "legacy-plugin-beta", version: "0.9.4", description: "Legacy plugin bridge (beta).", weeklyDownloads: 3100, createdAt: randomPastDate(2900) },
    { name: "legacy-plugin-gamma", version: "2.0.1", description: "Legacy plugin bridge (gamma).", weeklyDownloads: 2600, createdAt: randomPastDate(2900) },
    { name: "legacy-adapter-x", version: "0.3.0", description: "Legacy adapter shim (x).", weeklyDownloads: 1800, createdAt: randomPastDate(2900) },
    { name: "legacy-adapter-y", version: "0.4.2", description: "Legacy adapter shim (y).", weeklyDownloads: 1500, createdAt: randomPastDate(2900) },
  ];
  packages.push(...cycleNodes);
  for (const p of cycleNodes) {
    licensedUnder.push({ package: p.name, license: pick(LICENSE_WEIGHTS) });
    maintains.push({ username: pick(regularMaintainerPool).username, package: p.name, since: randomPastDate(2000) });
  }
  dependsOn.push(
    { from: "legacy-plugin-alpha", to: "legacy-plugin-beta", versionRange: "^1.0.0", type: "direct" },
    { from: "legacy-plugin-beta", to: "legacy-plugin-gamma", versionRange: "^0.9.0", type: "direct" },
    { from: "legacy-plugin-gamma", to: "legacy-plugin-alpha", versionRange: "^1.2.0", type: "direct" },
    { from: "legacy-adapter-x", to: "legacy-adapter-y", versionRange: "^0.4.0", type: "direct" },
    { from: "legacy-adapter-y", to: "legacy-adapter-x", versionRange: "^0.3.0", type: "direct" }
  );
  // wire the cycle cluster into the main graph so it shows up in normal traversals
  dependsOn.push(
    { from: pick(order.slice(HUBS.length)).name, to: "legacy-plugin-alpha", versionRange: "^1.2.0", type: "direct" },
    { from: pick(order.slice(HUBS.length)).name, to: "legacy-adapter-x", versionRange: "^0.3.0", type: "direct" }
  );

  // --- vulnerabilities -----------------------------------------------------
  const severities: SeedVulnerability["severity"][] = ["LOW", "MODERATE", "HIGH", "CRITICAL"];
  const vulnDescriptions: Record<SeedVulnerability["severity"], string[]> = {
    LOW: ["Denial of service via malformed input under rare conditions.", "Minor information disclosure in verbose error output."],
    MODERATE: ["Regular expression denial of service (ReDoS) in a parsing helper.", "Improper input sanitisation in a query-string parser."],
    HIGH: ["Prototype pollution allowing property injection on shared objects.", "Path traversal in a file-serving helper."],
    CRITICAL: ["Arbitrary code execution via unsafe deserialization.", "Remote code execution through an unvalidated template string."],
  };
  const vulnerabilities: SeedVulnerability[] = [];
  const affectedBy: AffectedByEdge[] = [];
  const vulnTargets = [
    ...HUBS.slice(0, 4).map((h) => h.name), // make sure a couple of hubs are affected, for a compelling blast-radius demo
    ...order.slice(HUBS.length, HUBS.length + 200).filter(() => chance(0.06)).map((p) => p.name),
  ];
  const uniqueTargets = [...new Set(vulnTargets)].slice(0, 18);
  uniqueTargets.forEach((pkgName, idx) => {
    const severity = idx < 2 ? "CRITICAL" : pick(severities);
    const id = `CVE-2025-${(4100 + idx).toString().padStart(5, "0")}`;
    vulnerabilities.push({
      id,
      severity,
      description: pick(vulnDescriptions[severity]),
      publishedAt: randomPastDate(600),
    });
    affectedBy.push({
      package: pkgName,
      vulnerability: id,
      fixedInVersion: chance(0.6) ? `${int(1, 9)}.${int(0, 20)}.0` : null,
    });
  });

  return {
    packages,
    maintainers,
    licenses: LICENSES,
    vulnerabilities,
    dependsOn,
    maintains,
    affectedBy,
    licensedUnder,
  };
}
