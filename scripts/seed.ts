import { getScriptDriver } from "./db";
import { generateSeedData } from "./data/generate";

async function main() {
  const { driver, database } = getScriptDriver();
  const session = driver.session({ database });

  try {
    console.log("Checking connectivity to CognoDB...");
    await session.run("RETURN 1");
    console.log("Connected.\n");

    console.log("Ensuring uniqueness constraints...");
    await session.run("CREATE CONSTRAINT package_name IF NOT EXISTS FOR (p:Package) REQUIRE p.name IS UNIQUE");
    await session.run("CREATE CONSTRAINT maintainer_username IF NOT EXISTS FOR (m:Maintainer) REQUIRE m.username IS UNIQUE");
    await session.run("CREATE CONSTRAINT vulnerability_id IF NOT EXISTS FOR (v:Vulnerability) REQUIRE v.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT license_spdx_id IF NOT EXISTS FOR (l:License) REQUIRE l.spdxId IS UNIQUE");

    const data = generateSeedData();
    console.log(
      `Generated ${data.packages.length} packages, ${data.maintainers.length} maintainers, ` +
        `${data.dependsOn.length} DEPENDS_ON edges, ${data.vulnerabilities.length} vulnerabilities.\n`
    );

    console.log("Loading nodes...");
    await session.run(
      `UNWIND $rows AS row
       CREATE (p:Package {name: row.name, version: row.version, description: row.description,
                           weeklyDownloads: row.weeklyDownloads, createdAt: row.createdAt})`,
      { rows: data.packages }
    );
    await session.run(
      `UNWIND $rows AS row CREATE (:Maintainer {username: row.username, name: row.name})`,
      { rows: data.maintainers }
    );
    await session.run(
      `UNWIND $rows AS row CREATE (:License {spdxId: row.spdxId, name: row.name})`,
      { rows: data.licenses }
    );
    await session.run(
      `UNWIND $rows AS row
       CREATE (:Vulnerability {id: row.id, severity: row.severity, description: row.description, publishedAt: row.publishedAt})`,
      { rows: data.vulnerabilities }
    );

    console.log("Loading relationships...");
    await session.run(
      `UNWIND $rows AS row
       MATCH (from:Package {name: row.from}), (to:Package {name: row.to})
       CREATE (from)-[:DEPENDS_ON {versionRange: row.versionRange, type: row.type}]->(to)`,
      { rows: data.dependsOn }
    );
    await session.run(
      `UNWIND $rows AS row
       MATCH (m:Maintainer {username: row.username}), (p:Package {name: row.package})
       CREATE (m)-[:MAINTAINS {since: row.since}]->(p)`,
      { rows: data.maintains }
    );
    await session.run(
      `UNWIND $rows AS row
       MATCH (p:Package {name: row.package}), (v:Vulnerability {id: row.vulnerability})
       CREATE (p)-[:AFFECTED_BY {fixedInVersion: row.fixedInVersion}]->(v)`,
      { rows: data.affectedBy }
    );
    await session.run(
      `UNWIND $rows AS row
       MATCH (p:Package {name: row.package}), (l:License {spdxId: row.license})
       CREATE (p)-[:LICENSED_UNDER]->(l)`,
      { rows: data.licensedUnder }
    );

    console.log("\nSeed complete. Run `npm run dev` and open http://localhost:3000");
  } finally {
    await session.close();
    await driver.close();
  }
}

main().catch((err) => {
  console.error("\nSeed failed:", err.message ?? err);
  process.exit(1);
});
