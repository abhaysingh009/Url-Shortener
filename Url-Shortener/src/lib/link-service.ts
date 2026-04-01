import { Prisma, SafetyStatus } from "@prisma/client";
import { ALIAS_REGEX, MAX_ALIAS_LENGTH, MIN_ALIAS_LENGTH, RESERVED_ALIASES } from "@/lib/constants";
import { generateCode } from "@/lib/code";
import { ApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { runSafetyPipeline } from "@/lib/safety/service";
import { deleteCachedLink, getCachedLink, setCachedLink } from "@/lib/cache";
import { generateManageToken, hashToken } from "@/lib/token";
import { validateAndNormalizeUrl } from "@/lib/url-validation";
import type { SafetyScanLogInput } from "@/lib/safety/types";

type CreateLinkInput = {
  originalUrl: string;
  customAlias?: string | null;
  expiresAt?: string | null;
  clientIp: string;
  requestOrigin: string;
};

type LinkSummary = {
  id: string;
  code: string;
  normalizedUrl: string;
  isActive: boolean;
  expiresAt: Date | null;
};

function mapShortUrl(base: string, code: string) {
  return `${base}/${code}`;
}

function validateAlias(alias: string) {
  if (alias.length < MIN_ALIAS_LENGTH || alias.length > MAX_ALIAS_LENGTH || !ALIAS_REGEX.test(alias)) {
    throw new ApiError("INVALID_ALIAS", "Alias must be 4-32 chars: letters, numbers, _ or -.", 400);
  }

  if (RESERVED_ALIASES.has(alias.toLowerCase())) {
    throw new ApiError("INVALID_ALIAS", "Alias is reserved.", 400);
  }
}

function parseExpiry(input?: string | null) {
  if (!input) {
    return null;
  }

  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError("BAD_REQUEST", "Invalid expiresAt date.", 400);
  }
  if (parsed.getTime() <= Date.now()) {
    throw new ApiError("BAD_REQUEST", "Expiry must be a future date.", 400);
  }
  return parsed;
}

function isExpired(expiresAt: Date | null) {
  return expiresAt !== null && expiresAt.getTime() <= Date.now();
}

async function persistSafetyLogs(linkId: string, logs: SafetyScanLogInput[]) {
  if (logs.length === 0) {
    return;
  }

  await prisma.safetyScanLog.createMany({
    data: logs.map((log) => ({
      linkId,
      source: log.source,
      result: log.result,
      reasonCode: log.reasonCode,
      rawScore: log.rawScore
    }))
  });
}

async function createWithCode(input: {
  code: string;
  originalUrl: string;
  normalizedUrl: string;
  isCustomAlias: boolean;
  expiresAt: Date | null;
  manageTokenHash: string;
  safetyStatus: SafetyStatus;
  riskScore: number;
  blockedReason: string | null;
}) {
  return prisma.link.create({
    data: {
      code: input.code,
      originalUrl: input.originalUrl,
      normalizedUrl: input.normalizedUrl,
      isCustomAlias: input.isCustomAlias,
      expiresAt: input.expiresAt,
      manageTokenHash: input.manageTokenHash,
      safetyStatus: input.safetyStatus,
      riskScore: input.riskScore,
      blockedReason: input.blockedReason,
      lastScannedAt: new Date(),
      isActive: input.safetyStatus !== "BLOCKED"
    }
  });
}

export async function createShortLink(input: CreateLinkInput) {
  const rate = await checkRateLimit(`create:${input.clientIp}`);
  if (!rate.success) {
    throw new ApiError("RATE_LIMITED", "Too many requests. Please retry shortly.", 429, {
      resetAt: new Date(rate.reset).toISOString()
    });
  }

  const urlResult = validateAndNormalizeUrl(input.originalUrl);
  const expiresAt = parseExpiry(input.expiresAt);

  const requestedAlias = input.customAlias?.trim() ?? "";
  const hasCustomAlias = requestedAlias.length > 0;
  if (hasCustomAlias) {
    validateAlias(requestedAlias);
  }

  const safety = await runSafetyPipeline(urlResult.normalizedUrl);
  if (!safety.allow) {
    const code = safety.logs.some((log) => log.reasonCode === "DOMAIN_BLOCKED") ? "DOMAIN_BLOCKED" : "PHISHING_RISK_HIGH";
    throw new ApiError(code, safety.blockedReason ?? "This destination URL is blocked.", 400);
  }

  const manageToken = generateManageToken();
  const manageTokenHash = hashToken(manageToken);
  let link: Awaited<ReturnType<typeof createWithCode>> | null = null;

  if (hasCustomAlias) {
    try {
      link = await createWithCode({
        code: requestedAlias,
        originalUrl: input.originalUrl,
        normalizedUrl: urlResult.normalizedUrl,
        isCustomAlias: true,
        expiresAt,
        manageTokenHash,
        safetyStatus: safety.status,
        riskScore: safety.riskScore,
        blockedReason: safety.blockedReason
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ApiError("ALIAS_TAKEN", "This alias is already in use.", 409);
      }
      throw error;
    }
  } else {
    for (let attempts = 0; attempts < 8; attempts += 1) {
      const candidate = generateCode();
      try {
        link = await createWithCode({
          code: candidate,
          originalUrl: input.originalUrl,
          normalizedUrl: urlResult.normalizedUrl,
          isCustomAlias: false,
          expiresAt,
          manageTokenHash,
          safetyStatus: safety.status,
          riskScore: safety.riskScore,
          blockedReason: safety.blockedReason
        });
        break;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          continue;
        }
        throw error;
      }
    }
  }

  if (!link) {
    throw new ApiError("BAD_REQUEST", "Could not generate a unique short code. Retry.", 503);
  }

  await persistSafetyLogs(link.id, safety.logs);
  await setCachedLink({
    id: link.id,
    code: link.code,
    normalizedUrl: link.normalizedUrl,
    isActive: link.isActive,
    expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null
  });

  return {
    shortUrl: mapShortUrl(input.requestOrigin, link.code),
    code: link.code,
    expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
    manageToken,
    safetyStatus: link.safetyStatus
  };
}

export async function resolveLink(code: string): Promise<LinkSummary | null> {
  const cached = await getCachedLink(code);
  if (cached) {
    const expiresAt = cached.expiresAt ? new Date(cached.expiresAt) : null;
    if (cached.isActive && !isExpired(expiresAt)) {
      return {
        id: cached.id,
        code: cached.code,
        normalizedUrl: cached.normalizedUrl,
        isActive: true,
        expiresAt
      };
    }
  }

  const link = await prisma.link.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      normalizedUrl: true,
      isActive: true,
      expiresAt: true
    }
  });

  if (!link) {
    return null;
  }

  await setCachedLink({
    id: link.id,
    code: link.code,
    normalizedUrl: link.normalizedUrl,
    isActive: link.isActive,
    expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null
  });

  return link;
}

export function assertLinkAvailable(link: LinkSummary | null): asserts link is LinkSummary {
  if (!link) {
    throw new ApiError("NOT_FOUND", "Short URL not found.", 404);
  }
  if (!link.isActive) {
    throw new ApiError("NOT_FOUND", "Short URL is inactive.", 404);
  }
  if (isExpired(link.expiresAt)) {
    throw new ApiError("NOT_FOUND", "Short URL has expired.", 404);
  }
}

export async function getLinkStats(code: string, manageToken: string) {
  const tokenHash = hashToken(manageToken);
  const link = await prisma.link.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      totalClicks: true,
      isActive: true,
      expiresAt: true,
      safetyStatus: true,
      blockedReason: true,
      manageTokenHash: true,
      dailyStats: {
        orderBy: {
          day: "desc"
        },
        take: 30
      }
    }
  });

  if (!link) {
    throw new ApiError("NOT_FOUND", "Link not found.", 404);
  }
  if (link.manageTokenHash !== tokenHash) {
    throw new ApiError("UNAUTHORIZED", "Invalid management token.", 401);
  }

  return {
    code: link.code,
    totalClicks: Number(link.totalClicks),
    isActive: link.isActive,
    expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
    safetyStatus: link.safetyStatus,
    blockedReason: link.blockedReason,
    daily: link.dailyStats
      .map((entry) => ({
        date: entry.day.toISOString().slice(0, 10),
        clicks: entry.clicks
      }))
      .reverse()
  };
}

export async function updateManagedLink(
  code: string,
  manageToken: string,
  patch: {
    isActive?: boolean;
    expiresAt?: string | null;
  }
) {
  const link = await prisma.link.findUnique({
    where: { code },
    select: {
      id: true,
      manageTokenHash: true
    }
  });

  if (!link) {
    throw new ApiError("NOT_FOUND", "Link not found.", 404);
  }
  if (link.manageTokenHash !== hashToken(manageToken)) {
    throw new ApiError("UNAUTHORIZED", "Invalid management token.", 401);
  }

  const data: {
    isActive?: boolean;
    expiresAt?: Date | null;
  } = {};

  if (typeof patch.isActive === "boolean") {
    data.isActive = patch.isActive;
  }
  if (patch.expiresAt !== undefined) {
    data.expiresAt = patch.expiresAt === null ? null : parseExpiry(patch.expiresAt);
  }

  const updated = await prisma.link.update({
    where: { code },
    data
  });

  await deleteCachedLink(code);

  return {
    code: updated.code,
    isActive: updated.isActive,
    expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null
  };
}

export async function recheckPendingLinks(limit = 100) {
  const links = await prisma.link.findMany({
    where: {
      safetyStatus: SafetyStatus.PENDING_RECHECK
    },
    take: limit,
    orderBy: {
      updatedAt: "asc"
    }
  });

  let blocked = 0;
  let safe = 0;

  for (const link of links) {
    const safety = await runSafetyPipeline(link.normalizedUrl);
    await prisma.$transaction(async (tx) => {
      if (!safety.allow) {
        blocked += 1;
        await tx.link.update({
          where: { id: link.id },
          data: {
            safetyStatus: SafetyStatus.BLOCKED,
            blockedReason: safety.blockedReason,
            riskScore: safety.riskScore,
            isActive: false,
            lastScannedAt: new Date()
          }
        });
      } else {
        safe += 1;
        await tx.link.update({
          where: { id: link.id },
          data: {
            safetyStatus: safety.status,
            blockedReason: null,
            riskScore: safety.riskScore,
            lastScannedAt: new Date()
          }
        });
      }

      await tx.safetyScanLog.createMany({
        data: safety.logs.map((log) => ({
          linkId: link.id,
          source: log.source,
          result: log.result,
          reasonCode: log.reasonCode,
          rawScore: log.rawScore
        }))
      });
    });

    await deleteCachedLink(link.code);
  }

  return {
    processed: links.length,
    blocked,
    safe
  };
}
