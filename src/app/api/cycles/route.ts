import { withErrorHandling } from "@/lib/api-helpers";
import { getCycles } from "@/lib/queries";

export const GET = withErrorHandling(() => getCycles());
