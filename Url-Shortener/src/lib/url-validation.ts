import net from "node:net";
import { ApiError } from "@/lib/errors";

type ValidatedUrl = {
  originalUrl: string;
  normalizedUrl: string;
  hostname: string;
};

function hasInvalidPercentEncoding(value: string) {
  return /%(?![0-9A-Fa-f]{2})/.test(value);
}

function hasControlCharacters(value: string) {
  return /[\u0000-\u001F\u007F]/.test(value);
}

function isLocalOrPrivateIPv4(value: string) {
  const [a, b] = value.split(".").map((segment) => Number(segment));

  if (a === 10 || a === 127 || (a === 169 && b === 254)) {
    return true;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }
  if (a === 192 && b === 168) {
    return true;
  }
  if (a === 0) {
    return true;
  }
  return a === 100 && b >= 64 && b <= 127;
}

function isLocalOrPrivateIPv6(value: string) {
  const normalized = value.toLowerCase();
  return (
    normalized === "::1" ||
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb") ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd")
  );
}

function isValidHostname(hostname: string) {
  if (!hostname || hostname.length > 253) {
    return false;
  }

  const parts = hostname.split(".");
  return parts.every((part) => /^[a-zA-Z0-9-]{1,63}$/.test(part) && !part.startsWith("-") && !part.endsWith("-"));
}

export function validateAndNormalizeUrl(input: string): ValidatedUrl {
  if (!input || typeof input !== "string") {
    throw new ApiError("INVALID_URL", "URL is required.", 400);
  }

  if (hasControlCharacters(input) || /\s/.test(input)) {
    throw new ApiError("INVALID_URL", "URL contains whitespace or control characters.", 400);
  }

  if (hasInvalidPercentEncoding(input)) {
    throw new ApiError("INVALID_URL", "URL contains invalid percent encoding.", 400);
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new ApiError("INVALID_URL", "URL is malformed.", 400);
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new ApiError("UNSUPPORTED_SCHEME", "Only HTTP and HTTPS URLs are supported.", 400);
  }

  if (parsed.username || parsed.password) {
    throw new ApiError("INVALID_URL", "URLs with credentials are not allowed.", 400);
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".local")) {
    throw new ApiError("PRIVATE_HOST_BLOCKED", "Local hostnames are not allowed.", 400);
  }

  const ipVersion = net.isIP(hostname);
  if (ipVersion === 4 && isLocalOrPrivateIPv4(hostname)) {
    throw new ApiError("PRIVATE_HOST_BLOCKED", "Private IPv4 addresses are not allowed.", 400);
  }
  if (ipVersion === 6 && isLocalOrPrivateIPv6(hostname)) {
    throw new ApiError("PRIVATE_HOST_BLOCKED", "Private IPv6 addresses are not allowed.", 400);
  }

  if (ipVersion === 0 && !isValidHostname(hostname)) {
    throw new ApiError("INVALID_URL", "Hostname is invalid.", 400);
  }

  parsed.hash = "";
  if ((parsed.protocol === "http:" && parsed.port === "80") || (parsed.protocol === "https:" && parsed.port === "443")) {
    parsed.port = "";
  }

  return {
    originalUrl: input,
    normalizedUrl: parsed.toString(),
    hostname
  };
}
