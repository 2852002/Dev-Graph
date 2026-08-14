import { withErrorHandling } from "@/lib/api-helpers";
import { getMaintainerRisk } from "@/lib/queries";

export const GET = withErrorHandling(() => getMaintainerRisk());
