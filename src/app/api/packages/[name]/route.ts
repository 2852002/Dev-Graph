import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/api-helpers";
import { getPackageDetail } from "@/lib/queries";

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await context.params;
    const pkg = await getPackageDetail(decodeURIComponent(name));
    if (!pkg) {
      return NextResponse.json({ error: "not_found", message: `Package "${name}" not found.` }, { status: 404 });
    }
    return NextResponse.json(pkg);
  } catch (err) {
    return toErrorResponse(err);
  }
}
