import { assertLinkAvailable, resolveLink } from "@/lib/link-service";
import { jsonError } from "@/lib/response";

type Params = {
  params: { code: string };
};

export async function GET(_request: Request, { params }: Params) {
  try {
    const link = await resolveLink(params.code);
    assertLinkAvailable(link);

    return Response.json({
      code: link.code,
      normalizedUrl: link.normalizedUrl,
      expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null
    });
  } catch (error) {
    return jsonError(error);
  }
}

