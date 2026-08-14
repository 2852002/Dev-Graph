import neo4j, { type Driver, type Session, type SessionMode } from "neo4j-driver";

/**
 * Single shared driver instance for the whole process (Next.js reuses the
 * Node.js process across requests in dev/serverless-warm-start, so we cache
 * it on `globalThis` to avoid opening a new connection pool per request).
 */
declare global {
  // eslint-disable-next-line no-var
  var __supplylensDriver: Driver | undefined;
}

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export class DatabaseUnavailableError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

function readConfig() {
  const uri = process.env.NEO4J_URI;
  const username = process.env.NEO4J_USERNAME;
  const password = process.env.NEO4J_PASSWORD;
  const database = process.env.NEO4J_DATABASE || "neo4j";

  if (!uri || !username || !password) {
    throw new DatabaseConfigError(
      "Missing CognoDB connection details. Set NEO4J_URI, NEO4J_USERNAME and " +
        "NEO4J_PASSWORD (see .env.example) in your environment before starting the app."
    );
  }

  return { uri, username, password, database };
}

function getDriver(): Driver {
  if (global.__supplylensDriver) return global.__supplylensDriver;

  const { uri, username, password } = readConfig();

  const driver = neo4j.driver(uri, neo4j.auth.basic(username, password), {
    maxConnectionPoolSize: 20,
    connectionAcquisitionTimeout: 10_000,
    connectionTimeout: 10_000,
    // Our counts/downloads/hops comfortably fit in a JS number, so skip
    // Neo4j's lossless Integer wrapper type and get plain numbers back.
    disableLosslessIntegers: true,
  });

  global.__supplylensDriver = driver;
  return driver;
}

/**
 * Runs `work` with a managed session and always closes it, translating any
 * connectivity failure into a DatabaseUnavailableError so callers (API
 * routes) can render a graceful "database unreachable" response instead of
 * a raw 500 / stack trace.
 */
export async function withSession<T>(
  work: (session: Session) => Promise<T>,
  mode: SessionMode = neo4j.session.READ
): Promise<T> {
  const { database } = readConfig();
  const driver = getDriver();
  const session = driver.session({ database, defaultAccessMode: mode });

  try {
    return await work(session);
  } catch (err) {
    if (isConnectivityError(err)) {
      throw new DatabaseUnavailableError(
        "Could not reach the CognoDB instance. Check that NEO4J_URI/NEO4J_USERNAME/" +
          "NEO4J_PASSWORD are correct and that the instance is running.",
        err
      );
    }
    throw err;
  } finally {
    await session.close();
  }
}

function isConnectivityError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code ?? "";
  const message = (err as { message?: string }).message ?? "";
  return (
    code.startsWith("ServiceUnavailable") ||
    code.startsWith("Neo.ClientError.Security") ||
    /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|WebSocket|Failed to connect|Unable to connect/i.test(
      message
    )
  );
}

/** Lightweight connectivity probe used by /api/health. */
export async function checkConnectivity(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await withSession(async (session) => {
      await session.run("RETURN 1");
    });
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    return { ok: false, message };
  }
}
