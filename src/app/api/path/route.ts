import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/api-helpers";
import { getShortestPath } from "@/lib/queries";

export async function GET(request: NextRequest) {
  try {
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");
    if (!from || !to) {
      return NextResponse.json(
        { error: "bad_request", message: "Both `from` and `to` query params are required." },
        { status: 400 }
      );
    }
    const result = await getShortestPath(from, to);
    return NextResponse.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
