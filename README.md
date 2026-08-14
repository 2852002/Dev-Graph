# SupplyLens

**An open-source software supply-chain risk explorer, backed by [CognoDB](https://console.cognodb.com), a managed graph database.**

SupplyLens models a package ecosystem (think npm) as a graph — packages, the maintainers behind them, the dependencies between them, and the vulnerabilities that ride along — and lets a non-technical user answer questions that matter when you're deciding whether to trust a piece of open-source code:

- *"If this package were compromised, what else breaks?"* — **blast radius**
- *"Is this project one person's laptop away from disappearing?"* — **maintainer bus-factor risk**
- *"Why is this random package even in my dependency tree?"* — **shortest path finder**
- *"Do any of my dependencies depend on each other in a loop?"* — **circular dependency detection**

All package/maintainer names in the seed data are fictional (styled after real npm conventions, not copied from real projects), so nothing in the demo could be misread as a factual claim about a real project's security posture.

---

## Table of contents

1. [Why a graph database?](#why-a-graph-database)
2. [Data model](#data-model)
3. [Screenshots](#screenshots)
4. [Setup](#setup)
5. [Running it](#running-it)
6. [The queries, explained](#the-queries-explained)
7. [Project structure](#project-structure)
8. [Engineering notes](#engineering-notes)
9. [Deployment](#deployment)

---

## Why a graph database?

The core questions this app answers are all about **variable-depth relationships**, not rows:

| Question | Relational (SQL) | Graph (Cypher) |
|---|---|---|
| "What packages transitively depend on X, at any depth?" | Recursive CTE, re-joining the same edge table at every level, with a manual visited-set to avoid infinite loops on a cyclic graph | `MATCH (affected)-[:DEPENDS_ON*1..8]->(root)` — one traversal, engine handles cycles/visited-tracking internally |
| "Which maintainers are a single point of failure, weighted by *how much* depends on their packages?" | Recursive CTE for the transitive closure **plus** a correlated aggregate over a per-maintainer, dynamically-sized set of packages — two hard problems stacked on each other | One `MATCH` + `WITH` pipeline: group solely-maintained packages, traverse each one's transitive closure, sum per maintainer |
| "Is there a dependency cycle anywhere in the graph?" | Recursive CTE with an explicit cycle guard, or a separate graph-algorithms extension | A path pattern that returns to its own start node |
| "What's the shortest chain of dependencies from A to B?" | Recursive CTE with early-exit logic to approximate BFS | `shortestPath()` — a built-in primitive |

None of this is *impossible* in SQL — it's that the natural unit of the problem is "a path of unknown length through a relationship," and a relational engine has to simulate that with recursion and joins, while a graph engine walks the relationships directly. As the dataset grows, every extra hop in a SQL recursive CTE means another self-join; in Cypher it's the same one-line pattern regardless of depth.

The schema itself also has no natural "home" table — a `Package` is equally about its dependencies, its maintainers, its vulnerabilities and its license, and the interesting queries all *cross* those relationships at once. That's the case for a graph earning its place here, rather than being bolted onto a problem that a normal join would have handled fine.

---

## Data model

```mermaid
graph LR
  M[Maintainer<br/><i>username, name</i>] -->|MAINTAINS<br/>since| P

  P[Package<br/><i>name, version, description,<br/>weeklyDownloads, createdAt</i>]
  P -->|DEPENDS_ON<br/>versionRange, type| P2[Package]
  P -->|AFFECTED_BY<br/>fixedInVersion| V[Vulnerability<br/><i>id, severity,<br/>description, publishedAt</i>]
  P -->|LICENSED_UNDER| L[License<br/><i>spdxId, name</i>]
```

**Nodes**

| Label | Key properties |
|---|---|
| `Package` | `name` *(unique)*, `version`, `description`, `weeklyDownloads`, `createdAt` |
| `Maintainer` | `username` *(unique)*, `name` |
| `Vulnerability` | `id` *(unique, CVE-style)*, `severity`, `description`, `publishedAt` |
| `License` | `spdxId` *(unique)*, `name` |

**Relationships**

| Type | Direction | Properties | Meaning |
|---|---|---|---|
| `DEPENDS_ON` | `Package → Package` | `versionRange`, `type` (`direct`/`dev`/`peer`) | A package requires another package |
| `MAINTAINS` | `Maintainer → Package` | `since` | A person maintains a package |
| `AFFECTED_BY` | `Package → Vulnerability` | `fixedInVersion` | A package has a known CVE |
| `LICENSED_UNDER` | `Package → License` | — | A package's declared license |

The seed data (`scripts/data/generate.ts`) generates ~200 packages with a power-law-ish dependency structure (a handful of "hub" packages with hundreds of transitive dependents, like `lodash`/`react` in the real npm graph), 42 maintainers (some deliberately sole-maintaining high-impact packages, to populate the risk view), 10 vulnerabilities of varying severity, and two deliberately-planted circular dependency clusters.

---

## Screenshots

> Run the app locally (see [Running it](#running-it)) and drop your own screenshots into a `screenshots/` folder at the repo root, then this section will render them. Suggested shots, in this order:

| View | File |
|---|---|
| Dashboard — stats + package search | `screenshots/01-dashboard.png` |
| Package detail page | `screenshots/02-package-detail.png` |
| Blast radius tab (multi-hop) | `screenshots/03-blast-radius.png` |
| Maintainer risk / bus factor | `screenshots/04-risk.png` |
| Circular dependencies | `screenshots/05-cycles.png` |
| Path finder result | `screenshots/06-path-finder.png` |

```markdown
![Dashboard](screenshots/01-dashboard.png)
![Package detail](screenshots/02-package-detail.png)
![Blast radius](screenshots/03-blast-radius.png)
![Maintainer risk](screenshots/04-risk.png)
![Circular dependencies](screenshots/05-cycles.png)
![Path finder](screenshots/06-path-finder.png)
```

---

## Setup

### 1. Create a CognoDB instance

1. Sign up at [console.cognodb.com/signup](https://console.cognodb.com/signup) (no credit card needed for the free tier).
2. Create a free **c0** instance and pick a region — it provisions in under a minute.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`) and the generated password for user `cognodb`. **The password is shown once** — save it now.

### 2. Configure the app

```bash
git clone <this-repo-url>
cd dev-graph
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```bash
NEO4J_URI=bolt+s://<your-instance-id>.databases.cognodb.cloud
NEO4J_USERNAME=cognodb
NEO4J_PASSWORD=<your-generated-password>
NEO4J_DATABASE=neo4j
```

`.env.local` is git-ignored — connection details never get committed. Every place that reads them (`src/lib/neo4j.ts`, `scripts/db.ts`) throws a clear, caught error if they're missing, rather than crashing with a raw stack trace.

### 3. Seed the database

```bash
npm run db:seed
```

This creates uniqueness constraints, then loads the generated packages/maintainers/licenses/vulnerabilities and their relationships via batched, parameterised `UNWIND` queries. Re-running it is safe to do after `npm run db:clear`, which wipes the database (`MATCH (n) DETACH DELETE n`) and drops the constraints.

---

## Running it

```bash
npm run dev      # http://localhost:3000
```

```bash
npm run build && npm run start   # production build
```

If the database is unreachable — wrong credentials, instance paused, network down — every page and API route catches it and renders a explicit "Can't reach the database" panel (see `src/lib/neo4j.ts`'s `DatabaseUnavailableError` / `DatabaseConfigError` and `src/lib/api-helpers.ts`) instead of a blank screen or an unhandled 500.

---

## The queries, explained

All queries live in `src/lib/queries.ts` and are called exclusively through parameterised Cypher via the official `neo4j-driver` — no string concatenation anywhere in the codebase.

### Blast radius (multi-hop, reverse traversal) — the flagship query

> "If this package were compromised, which packages would transitively pull that code in?"

```cypher
MATCH (root:Package {name: $name})
MATCH path = (affected:Package)-[:DEPENDS_ON*1..8]->(root)
WITH affected, min(length(path)) AS hops
RETURN affected.name AS name, affected.weeklyDownloads AS weeklyDownloads, hops
ORDER BY hops ASC, weeklyDownloads DESC
```

A variable-length reverse traversal (1 to 8 hops) grouped down to each affected package's *shortest* distance from the root. Against the live seed data, this genuinely surfaces a compelling result: one of the hub packages carries a `CRITICAL` CVE and transitively reaches **165 packages** representing **~199M** combined weekly downloads.

### Maintainer bus-factor risk — the "relational would find this awkward" query

> "Which maintainers are a single point of failure, weighted by how much depends on their packages?"

```cypher
MATCH (m:Maintainer)-[:MAINTAINS]->(p:Package)
WITH p, collect(m) AS maintainers
WHERE size(maintainers) = 1
WITH maintainers[0] AS soleMaintainer, p AS soloPackage
OPTIONAL MATCH (affected:Package)-[:DEPENDS_ON*1..8]->(soloPackage)
WITH soleMaintainer, soloPackage, count(DISTINCT affected) AS blastRadius
WITH soleMaintainer,
     collect(soloPackage.name) AS soloPackages,
     sum(blastRadius) AS transitiveBlastRadius
RETURN soleMaintainer.username AS username, soleMaintainer.name AS name,
       size(soloPackages) AS soloPackageCount, soloPackages, transitiveBlastRadius
ORDER BY transitiveBlastRadius DESC
LIMIT 25
```

This stacks two hard problems: finding packages with exactly one maintainer (a `GROUP BY ... HAVING COUNT = 1`), then for *each* of those packages computing a transitive closure and summing it back up per maintainer. In SQL that's a recursive CTE for the closure, wrapped in a correlated subquery per maintainer — doable, but painful. In Cypher it's one linear pipeline.

### Shortest dependency path

> "Why is this package even in my install?"

```cypher
MATCH (a:Package {name: $from}), (b:Package {name: $to})
OPTIONAL MATCH p = shortestPath((a)-[:DEPENDS_ON*1..15]->(b))
RETURN p
```

Uses Cypher's built-in `shortestPath()` — a BFS a relational engine would have to hand-roll.

### Circular dependency detection — and a real CognoDB quirk

> "Does any package transitively depend on itself?"

The textbook Cypher idiom for this is a self-referencing variable-length pattern:

```cypher
MATCH (p:Package)-[:DEPENDS_ON*2..8]->(p) RETURN p
```

**This returns zero rows on CognoDB even when a real cycle exists.** While building this project I confirmed (via a manual fixed-length chain match, which *did* find the seeded cycles) that CognoDB's traversal engine enforces **node uniqueness** inside a variable-length pattern — standard Cypher/openCypher only enforces *relationship* uniqueness within a path, which is exactly what makes the self-join idiom work elsewhere. CognoDB's stricter traversal prunes a path the moment it would revisit its own start node, so it can never close the loop.

The workaround in `getCycles()` (`src/lib/queries.ts`) issues one query per candidate cycle length (2 through 6), each an explicit fixed-length chain instead of `*n..m`:

```cypher
MATCH (n0:Package)-[:DEPENDS_ON]->(n1:Package)-[:DEPENDS_ON]->(n2:Package)
WHERE n0.name = n2.name AND n0.name <> n1.name
RETURN [n0.name, n1.name] AS packages
LIMIT 50
```

— still a single, parameterisable, index-backed Cypher query per length; it just doesn't lean on the variable-length operator. Verified against the live instance, it correctly finds both cycles planted in the seed data (`legacy-adapter-x ⇄ legacy-adapter-y` and the 3-cycle `legacy-plugin-alpha → beta → gamma → alpha`).

### Search / package detail

Straightforward parameterised lookups (`WHERE toLower(p.name) CONTAINS toLower($query)`, `MATCH (p:Package {name: $name})`), each function in `src/lib/queries.ts` scoped to one relationship type so the code reads top-to-bottom without a five-way `OPTIONAL MATCH` cartesian product.

---

## Project structure

```
src/
  app/
    page.tsx                     dashboard (server component, live stats + search)
    package/[name]/page.tsx      package detail (client component, tabbed)
    risk/page.tsx                maintainer bus-factor risk table
    path/page.tsx                shortest-path finder
    cycles/page.tsx              circular dependency list
    api/                         route handlers — the only place Cypher results become JSON
  components/                    presentational + interactive React components
  lib/
    neo4j.ts                     driver singleton, env var validation, connectivity errors
    queries.ts                   every Cypher query, parameterised
    api-helpers.ts               shared error → HTTP status mapping
    types.ts, format.ts
scripts/
  db.ts                          standalone driver setup for CLI scripts
  seed.ts / clear.ts             npm run db:seed / db:clear
  data/generate.ts               deterministic synthetic dataset generator
```

Server Components (`page.tsx`, `cycles/page.tsx`) call `lib/queries.ts` directly for the initial render; interactive views (search-as-you-type, package detail tabs, path finder) are Client Components that call the `/api/*` Route Handlers, which call the same query layer. Same Cypher, two entry points depending on whether the data needs to be live-interactive.

---

## Engineering notes

- **Secrets**: `NEO4J_URI` / `NEO4J_USERNAME` / `NEO4J_PASSWORD` are read from environment variables only (`.env.local`, git-ignored). `.env.example` is a placeholder template, safe to commit.
- **Parameterised everywhere**: every `session.run()` call in the codebase passes a `$param` object; there is no string-built Cypher.
- **Error handling**: a missing/wrong config throws `DatabaseConfigError`; a connectivity failure throws `DatabaseUnavailableError`. Both are caught centrally (`api-helpers.ts` for routes, inline `try/catch` for server components) and rendered as a readable panel, never a raw exception.
- **Session concurrency**: a `neo4j-driver` `Session` can only have one auto-commit query in flight at a time — queries that need several lookups (e.g. a package's maintainers, dependencies, dependents and vulnerabilities) run them sequentially on one session rather than firing them via `Promise.all`, which the driver rejects with "session has ongoing work."
- **Dynamic rendering**: DB-backed Server Component pages set `export const dynamic = "force-dynamic"` so they reflect live graph state on every request instead of being frozen into the build-time static output.

---

## Deployment

Any Node-friendly free host works (Vercel, Render, Railway, Fly.io). For Vercel:

```bash
npm i -g vercel
vercel
```

Set `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`, `NEO4J_DATABASE` as environment variables in the Vercel project settings (same values as `.env.local` — never commit them). Redeploy after adding them.

