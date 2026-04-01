import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

function startOfUtcDay(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function hashIp(ip: string | null) {
  if (!ip || ip === "unknown") {
    return null;
  }

  const salt = process.env.IP_HASH_SALT ?? "dev-salt";
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export async function recordClick(
  linkId: string,
  params: {
    ip: string | null;
    userAgent: string | null;
    referrer: string | null;
  }
) {
  const now = new Date();
  const day = startOfUtcDay(now);

  await prisma.$transaction([
    prisma.link.update({
      where: { id: linkId },
      data: {
        totalClicks: {
          increment: BigInt(1)
        }
      }
    }),
    prisma.clickEvent.create({
      data: {
        linkId,
        clickedAt: now,
        ipHash: hashIp(params.ip),
        userAgent: params.userAgent,
        referrer: params.referrer
      }
    }),
    prisma.linkDailyStat.upsert({
      where: {
        linkId_day: {
          linkId,
          day
        }
      },
      update: {
        clicks: {
          increment: 1
        }
      },
      create: {
        linkId,
        day,
        clicks: 1
      }
    })
  ]);
}

