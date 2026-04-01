import { z } from "zod";
import { createShortLink } from "@/lib/link-service";
import { ApiError } from "@/lib/errors";
import { jsonError } from "@/lib/response";
import { getClientIp, getRequestOrigin } from "@/lib/request";

const createSchema = z.object({
  originalUrl: z.string().min(1),
  customAlias: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable()
});

export async function POST(request: Request) {
  try {
    const payload = createSchema.parse(await request.json());
    const result = await createShortLink({
      originalUrl: payload.originalUrl,
      customAlias: payload.customAlias,
      expiresAt: payload.expiresAt,
      clientIp: getClientIp(request),
      requestOrigin: getRequestOrigin(request)
    });

    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(new ApiError("BAD_REQUEST", "Request payload is invalid.", 400));
    }
    return jsonError(error);
  }
}

