export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  const realIp = request.headers.get("x-real-ip");
  return realIp?.trim() ?? "unknown";
}

export function getRequestOrigin(request: Request) {
  const envOrigin = process.env.NEXT_PUBLIC_BASE_URL;
  if (envOrigin) {
    return envOrigin.replace(/\/$/, "");
  }

  const origin = request.headers.get("origin");
  if (origin) {
    return origin.replace(/\/$/, "");
  }

  const host = request.headers.get("host");
  return host ? `https://${host}` : "http://localhost:3000";
}

