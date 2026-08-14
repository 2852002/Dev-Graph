import { withErrorHandling } from "@/lib/api-helpers";
import { getStats } from "@/lib/queries";

export const GET = withErrorHandling(() => getStats());
