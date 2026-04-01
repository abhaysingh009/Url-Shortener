import type { ExternalThreatLookupResult } from "@/lib/safety/types";

const SAFE_BROWSING_ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find";

export async function lookupExternalThreat(url: string): Promise<ExternalThreatLookupResult> {
  const apiKey = process.env.SAFE_BROWSING_API_KEY;
  if (!apiKey) {
    return {
      state: "UNKNOWN",
      score: 35,
      reasonCode: "EXTERNAL_UNAVAILABLE",
      detail: "SAFE_BROWSING_API_KEY missing"
    };
  }

  try {
    const response = await fetch(`${SAFE_BROWSING_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        client: {
          clientId: "safe-shortener",
          clientVersion: "1.0.0"
        },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }]
        }
      }),
      cache: "no-store"
    });

    if (!response.ok) {
      return {
        state: "UNKNOWN",
        score: 35,
        reasonCode: "EXTERNAL_UNAVAILABLE",
        detail: `Safe Browsing returned ${response.status}`
      };
    }

    const data = (await response.json()) as { matches?: unknown[] };

    if (Array.isArray(data.matches) && data.matches.length > 0) {
      return {
        state: "BLOCK",
        score: 95,
        reasonCode: "EXTERNAL_PHISHING_MATCH"
      };
    }

    return {
      state: "SAFE",
      score: 0,
      reasonCode: "EXTERNAL_SAFE"
    };
  } catch (error) {
    return {
      state: "UNKNOWN",
      score: 35,
      reasonCode: "EXTERNAL_UNAVAILABLE",
      detail: error instanceof Error ? error.message : "Unknown external error"
    };
  }
}

