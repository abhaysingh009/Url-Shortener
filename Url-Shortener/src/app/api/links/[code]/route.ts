import { z } from "zod";
import { ApiError } from "@/lib/errors";
import { jsonError } from "@/lib/response";
import { updateManagedLink } from "@/lib/link-service";

type Params = {
  params: { code: string };
};

const patchSchema = z.object({
  token: z.string().min(1),
  isActive: z.boolean().optional(),
  expiresAt: z.string().nullable().optional()
});

export async function PATCH(request: Request, { params }: Params) {
  try {
    const payload = patchSchema.parse(await request.json());
    const updated = await updateManagedLink(params.code, payload.token, {
      isActive: payload.isActive,
      expiresAt: payload.expiresAt
    });
    return Response.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(new ApiError("BAD_REQUEST", "Invalid update payload.", 400));
    }
    return jsonError(error);
  }
}

