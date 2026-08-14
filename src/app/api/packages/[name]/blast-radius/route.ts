import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/api-helpers";
import { getBlastRadius } from "@/lib/queries";

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await context.params;
    const result = await getBlastRadius(decodeURIComponent(name));
    if (!result) {
      return NextResponse.json({ error: "not_found", message: `Package "${name}" not found.` }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
