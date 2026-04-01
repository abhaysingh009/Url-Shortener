import { SHORTENER_HOST_CHAIN } from "@/lib/constants";
import type { RiskLevel } from "@/lib/safety/types";

const SUSPICIOUS_KEYWORDS = [
  "login",
  "verify",
  "secure",
  "account",
  "update",
  "wallet",
  "bank",
  "signin"
];

const IMPERSONATION_KEYWORDS = ["clone", "fake", "replica", "support", "billing", "payment", "helpdesk", "alert"];

const WELL_KNOWN_BRANDS = [
  "amazon",
  "paypal",
  "apple",
  "google",
  "microsoft",
  "facebook",
  "instagram",
  "whatsapp",
  "netflix",
  "coinbase",
  "binance"
];

const FREE_HOSTING_SUFFIXES = [
  "vercel.app",
  "netlify.app",
  "github.io",
  "pages.dev",
  "web.app",
  "firebaseapp.com"
];

function getRiskLevel(score: number): RiskLevel {
  if (score >= 70) {
    return "HIGH";
  }
  if (score >= 35) {
    return "MEDIUM";
  }
  return "LOW";
}

export function scoreUrlHeuristics(url: URL) {
  let score = 0;
  const reasons: string[] = [];
  const hostname = url.hostname.toLowerCase();
  const pathname = url.pathname.toLowerCase();

  if (hostname.includes("xn--")) {
    score += 40;
    reasons.push("PUNYCODE_HOSTNAME");
  }

  const subdomainCount = hostname.split(".").length - 2;
  if (subdomainCount >= 3) {
    score += 20;
    reasons.push("DEEP_SUBDOMAIN_CHAIN");
  }

  if (SHORTENER_HOST_CHAIN.has(hostname)) {
    score += 30;
    reasons.push("SHORTENER_CHAIN_TARGET");
  }

  const joined = `${hostname}${pathname}`;
  if (SUSPICIOUS_KEYWORDS.some((keyword) => joined.includes(keyword))) {
    score += 25;
    reasons.push("SUSPICIOUS_KEYWORD");
  }

  const hostedOnFreeDomain = FREE_HOSTING_SUFFIXES.some(
    (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`)
  );
  const hasBrandKeyword = WELL_KNOWN_BRANDS.some((brand) => hostname.includes(brand));
  const hasImpersonationKeyword = IMPERSONATION_KEYWORDS.some((keyword) => joined.includes(keyword));

  if (hasBrandKeyword && hostedOnFreeDomain) {
    score += 80;
    reasons.push("BRAND_ON_FREE_HOST");
  } else if (hasBrandKeyword && hasImpersonationKeyword) {
    score += 65;
    reasons.push("BRAND_IMPERSONATION_PATTERN");
  }

  if (joined.includes("clone") || joined.includes("fake")) {
    score += 35;
    reasons.push("CLONE_OR_FAKE_KEYWORD");
  }

  if (/[^\u0000-\u007F]/.test(hostname)) {
    score += 20;
    reasons.push("NON_ASCII_HOST");
  }

  return {
    score,
    reasons,
    riskLevel: getRiskLevel(score)
  };
}
