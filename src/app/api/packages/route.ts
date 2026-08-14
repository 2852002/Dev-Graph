import { NextRequest } from "next/server";
import { withErrorHandling } from "@/lib/api-helpers";
import { searchPackages } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  return withErrorHandling(() => searchPackages(query))();
}
