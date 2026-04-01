import { z } from "zod";
import { ApiError } from "@/lib/errors";
import { jsonError } from "@/lib/response";
import { recheckPendingLinks } from "@/lib/link-service";

const bodySchema = z.object({
  limit: z.number().int().min(1).max(500).optional()
});

export async function POST(request: Request) {
  try {
    const incoming = request.headers.get("x-internal-token");
    const expected = process.env.INTERNAL_API_TOKEN;

    if (!expected || incoming !== expected) {
      throw new ApiError("UNAUTHORIZED", "Internal token mismatch.", 401);
    }

    const payload = bodySchema.parse(await request.json().catch(() => ({})));
    const result = await recheckPendingLinks(payload.limit ?? 100);
    return Response.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(new ApiError("BAD_REQUEST", "Invalid recheck payload.", 400));
    }
    return jsonError(error);
  }
}

