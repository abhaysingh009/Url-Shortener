import { NextResponse } from "next/server";
import { recordClick } from "@/lib/analytics-service";
import { assertLinkAvailable, resolveLink } from "@/lib/link-service";
import { getClientIp } from "@/lib/request";

type Params = {
  params: { code: string };
};

export async function GET(request: Request, { params }: Params) {
  const link = await resolveLink(params.code);

  try {
    assertLinkAvailable(link);
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "NOT_FOUND",
          message: "Short link is missing, inactive, or expired."
        }
      },
      { status: 404 }
    );
  }

  recordClick(link.id, {
    ip: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
    referrer: request.headers.get("referer")
  }).catch((error) => {
    console.error("Click logging failed", error);
  });

  return NextResponse.redirect(link.normalizedUrl, 302);
}

