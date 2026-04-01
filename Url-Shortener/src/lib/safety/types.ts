import type { SafetyResult, SafetySource, SafetyStatus } from "@prisma/client";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type SafetyScanLogInput = {
  source: SafetySource;
  result: SafetyResult;
  reasonCode: string;
  rawScore?: number;
};

export type SafetyVerdict = {
  allow: boolean;
  status: SafetyStatus;
  riskLevel: RiskLevel;
  riskScore: number;
  blockedReason: string | null;
  needsRecheck: boolean;
  logs: SafetyScanLogInput[];
};

export type ExternalThreatLookupResult =
  | {
      state: "SAFE";
      score: number;
      reasonCode: "EXTERNAL_SAFE";
    }
  | {
      state: "BLOCK";
      score: number;
      reasonCode: "EXTERNAL_PHISHING_MATCH";
    }
  | {
      state: "UNKNOWN";
      score: number;
      reasonCode: "EXTERNAL_UNAVAILABLE";
      detail?: string;
    };

