import { NextResponse } from "next/server";
import { DatabaseConfigError, DatabaseUnavailableError } from "./neo4j";

/**
 * Wraps a route handler so any database connectivity/config problem comes
 * back as a clean JSON error with an appropriate status code instead of a
 * raw 500 + stack trace. Every API route in app/api/** goes through this.
 */
export function withErrorHandling<T>(fn: () => Promise<T>) {
  return async (): Promise<NextResponse> => {
    try {
      const data = await fn();
      return NextResponse.json(data);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof DatabaseConfigError) {
    return NextResponse.json({ error: "config", message: err.message }, { status: 500 });
  }
  if (err instanceof DatabaseUnavailableError) {
    return NextResponse.json({ error: "unavailable", message: err.message }, { status: 503 });
  }
  const message = err instanceof Error ? err.message : "Unexpected server error";
  console.error(err);
  return NextResponse.json({ error: "internal", message }, { status: 500 });
}
