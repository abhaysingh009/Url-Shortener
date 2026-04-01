import { SafetyResult, SafetySource, SafetyStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { lookupExternalThreat } from "@/lib/safety/google-safe-browsing";
import { scoreUrlHeuristics } from "@/lib/safety/heuristics";
import type { SafetyVerdict } from "@/lib/safety/types";

function getRiskLevel(score: number) {
  if (score >= 70) {
    return "HIGH" as const;
  }
  if (score >= 35) {
    return "MEDIUM" as const;
  }
  return "LOW" as const;
}

export async function runSafetyPipeline(normalizedUrl: string): Promise<SafetyVerdict> {
  const parsedUrl = new URL(normalizedUrl);
  const hostname = parsedUrl.hostname.toLowerCase();
  const logs: SafetyVerdict["logs"] = [];
  const hostCandidates = hostname
    .split(".")
    .map((_, index, parts) => parts.slice(index).join("."))
    .filter((candidate) => candidate.includes("."));

  const blockedDomain = await prisma.blockedDomain.findFirst({
    where: {
      domain: {
        in: hostCandidates
      },
      isActive: true
    }
  });

  if (blockedDomain) {
    logs.push({
      source: SafetySource.BLOCKLIST,
      result: SafetyResult.BLOCK,
      reasonCode: "DOMAIN_BLOCKED",
      rawScore: 100
    });

    return {
      allow: false,
      status: SafetyStatus.BLOCKED,
      riskLevel: "HIGH",
      riskScore: 100,
      blockedReason: blockedDomain.reason ?? "Domain is blocked by policy.",
      needsRecheck: false,
      logs
    };
  }

  logs.push({
    source: SafetySource.BLOCKLIST,
    result: SafetyResult.PASS,
    reasonCode: "DOMAIN_NOT_BLOCKED",
    rawScore: 0
  });

  const heuristic = scoreUrlHeuristics(parsedUrl);
  logs.push({
    source: SafetySource.HEURISTIC,
    result: heuristic.riskLevel === "HIGH" ? SafetyResult.BLOCK : heuristic.riskLevel === "MEDIUM" ? SafetyResult.WARN : SafetyResult.PASS,
    reasonCode: heuristic.reasons[0] ?? "HEURISTIC_CLEAN",
    rawScore: heuristic.score
  });

  const external = await lookupExternalThreat(normalizedUrl);
  logs.push({
    source: SafetySource.EXTERNAL,
    result: external.state === "BLOCK" ? SafetyResult.BLOCK : external.state === "UNKNOWN" ? SafetyResult.WARN : SafetyResult.PASS,
    reasonCode: external.reasonCode,
    rawScore: external.score
  });

  if (external.state === "BLOCK") {
    return {
      allow: false,
      status: SafetyStatus.BLOCKED,
      riskLevel: "HIGH",
      riskScore: Math.max(heuristic.score, external.score),
      blockedReason: "URL matched an external phishing or malware signal.",
      needsRecheck: false,
      logs
    };
  }

  if (heuristic.riskLevel === "HIGH") {
    return {
      allow: false,
      status: SafetyStatus.BLOCKED,
      riskLevel: "HIGH",
      riskScore: heuristic.score,
      blockedReason: "URL failed anti-phishing heuristics.",
      needsRecheck: false,
      logs
    };
  }

  const riskScore = Math.max(heuristic.score, external.score);
  const riskLevel = getRiskLevel(riskScore);
  const externalUnavailable = external.state === "UNKNOWN";
  const needsRecheck = externalUnavailable || riskLevel === "MEDIUM";

  return {
    allow: true,
    status: needsRecheck ? SafetyStatus.PENDING_RECHECK : SafetyStatus.SAFE,
    riskLevel,
    riskScore,
    blockedReason: null,
    needsRecheck,
    logs
  };
}
