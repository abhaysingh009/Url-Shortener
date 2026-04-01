import { getLinkStats } from "@/lib/link-service";
import { ApiError } from "@/lib/errors";
import { jsonError } from "@/lib/response";

type Params = {
  params: { code: string };
};

export async function GET(request: Request, { params }: Params) {
  try {
    const url = new URL(request.url);
    const token = url.searchParams.get("token");
    if (!token) {
      throw new ApiError("UNAUTHORIZED", "Management token is required.", 401);
    }

    const stats = await getLinkStats(params.code, token);
    return Response.json(stats);
  } catch (error) {
    return jsonError(error);
  }
}

