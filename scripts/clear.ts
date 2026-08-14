import { getScriptDriver } from "./db";

async function main() {
  const { driver, database } = getScriptDriver();
  const session = driver.session({ database });

  try {
    console.log("Connecting to CognoDB...");
    await session.run("RETURN 1");

    console.log("Deleting all nodes and relationships...");
    await session.run("MATCH (n) DETACH DELETE n");

    console.log("Dropping constraints...");
    const constraints = await session.run("SHOW CONSTRAINTS YIELD name RETURN name");
    for (const record of constraints.records) {
      const name = record.get("name");
      await session.run(`DROP CONSTRAINT ${name}`);
    }

    console.log("Database cleared.");
  } finally {
    await session.close();
    await driver.close();
  }
}

main().catch((err) => {
  console.error("\nClear failed:", err.message ?? err);
  process.exit(1);
});
