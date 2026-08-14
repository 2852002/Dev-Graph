import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import neo4j, { type Driver } from "neo4j-driver";

// Standalone scripts run outside Next.js, so they load .env.local themselves
// (Next.js only auto-loads it for the app/dev-server).
const localEnvPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath, override: true });
}

export function getScriptDriver(): { driver: Driver; database: string } {
  const uri = process.env.NEO4J_URI;
  const username = process.env.NEO4J_USERNAME;
  const password = process.env.NEO4J_PASSWORD;
  const database = process.env.NEO4J_DATABASE || "neo4j";

  if (!uri || !username || !password) {
    console.error(
      "\nMissing CognoDB connection details.\n" +
        "Copy .env.example to .env.local and fill in NEO4J_URI / NEO4J_USERNAME / NEO4J_PASSWORD\n" +
        "from your instance at https://console.cognodb.com before running this script.\n"
    );
    process.exit(1);
  }

  const driver = neo4j.driver(uri, neo4j.auth.basic(username, password), {
    disableLosslessIntegers: true,
  });
  return { driver, database };
}
