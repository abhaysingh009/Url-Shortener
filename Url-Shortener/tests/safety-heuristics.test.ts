import { describe, expect, it } from "vitest";
import { scoreUrlHeuristics } from "../src/lib/safety/heuristics";

describe("scoreUrlHeuristics", () => {
  it("scores clean URL as low risk", () => {
    const result = scoreUrlHeuristics(new URL("https://example.com/products"));
    expect(result.riskLevel).toBe("LOW");
    expect(result.score).toBeLessThan(35);
  });

  it("scores suspicious URL as medium or high", () => {
    const result = scoreUrlHeuristics(new URL("https://verify.account-update.security.example.com/login"));
    expect(["MEDIUM", "HIGH"]).toContain(result.riskLevel);
    expect(result.score).toBeGreaterThanOrEqual(35);
  });

  it("scores punycode host as elevated", () => {
    const result = scoreUrlHeuristics(new URL("https://xn--googl-fsa.com/signin"));
    expect(result.score).toBeGreaterThanOrEqual(40);
  });

  it("blocks brand-impersonation clone on free hosting", () => {
    const result = scoreUrlHeuristics(new URL("https://amazon-clone-gray-psi.vercel.app/"));
    expect(result.riskLevel).toBe("HIGH");
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.reasons).toContain("BRAND_ON_FREE_HOST");
  });
});
