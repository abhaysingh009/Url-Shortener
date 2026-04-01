"use client";

import { FormEvent, useEffect, useState } from "react";

type CreateLinkResponse = {
  shortUrl: string;
  code: string;
  expiresAt: string | null;
  manageToken: string;
  safetyStatus: "SAFE" | "PENDING_RECHECK" | "BLOCKED";
};

type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

const PLACEHOLDERS = [
  "https://example.com/page",
  "https://my-store.com/product/launch-offer",
  "https://news.site.com/articles/security-update",
  "https://docs.product.io/getting-started"
];

const ERROR_COPY: Record<string, string> = {
  INVALID_URL: "This URL is malformed or has unsafe characters.",
  UNSUPPORTED_SCHEME: "Only http/https URLs can be shortened.",
  PRIVATE_HOST_BLOCKED: "Local/private URLs are blocked for security reasons.",
  PHISHING_RISK_HIGH: "This URL was blocked as high-risk phishing/malware.",
  DOMAIN_BLOCKED: "This domain is blocked by our safety policy.",
  ALIAS_TAKEN: "That custom alias is already taken.",
  RATE_LIMITED: "Too many requests right now. Please retry in a minute.",
  INVALID_ALIAS: "Alias must be 4-32 chars using letters, numbers, _ or -."
};

export default function HomePage() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateLinkResponse | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const hasPendingSafety = result?.safetyStatus === "PENDING_RECHECK";

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 2200);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/links", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          originalUrl,
          customAlias: customAlias || undefined,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined
        })
      });

      const payload = (await response.json()) as CreateLinkResponse | ApiErrorResponse;
      if (!response.ok) {
        const apiError = payload as ApiErrorResponse;
        const copy = ERROR_COPY[apiError.error.code] ?? apiError.error.message;
        setError(copy);
        return;
      }

      setResult(payload as CreateLinkResponse);
    } catch {
      setError("Unable to create short URL right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyLink(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 sm:px-6">
      <section className="glass-card relative overflow-hidden p-6 sm:p-10 enter-up">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-30" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl float-orb" />
        <div className="pointer-events-none absolute -bottom-28 -left-24 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl float-orb-delay" />
        <div className="pointer-events-none absolute right-10 top-24 h-2 w-2 rounded-full bg-emerald-400/70 pulse-dot" />

        <p className="mb-2 inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-emerald-200">
          Safe URL Shortener
        </p>
        <h1 className="text-3xl leading-tight text-zinc-100 sm:text-5xl">
          Share links fast.
        </h1>

        <form className="mt-8 grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-zinc-200">Destination URL</span>
            <input
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-0 transition focus:border-emerald-400 focus:bg-black/55"
              placeholder={PLACEHOLDERS[placeholderIndex]}
              value={originalUrl}
              onChange={(event) => setOriginalUrl(event.target.value)}
              required
            />
          </label>

          <label>
            <span className="mb-1 block text-sm font-medium text-zinc-200">Custom alias (optional)</span>
            <input
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-emerald-400 focus:bg-black/55"
              placeholder="my-launch-link"
              value={customAlias}
              onChange={(event) => setCustomAlias(event.target.value)}
            />
          </label>

          <label>
            <span className="mb-1 block text-sm font-medium text-zinc-200">Expiry (optional)</span>
            <input
              type="datetime-local"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-emerald-400 focus:bg-black/55"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-emerald-700/60 btn-shimmer"
          >
            {loading ? "Checking safety and creating..." : "Shorten URL"}
          </button>
        </form>

        {error ? (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 enter-up">{error}</div>
        ) : null}

        {result ? (
          <div className="mt-6 rounded-xl border border-white/15 bg-black/40 p-4 enter-up">
            <p className="text-xs uppercase tracking-[0.15em] text-zinc-300">Created short URL</p>
            <a className="mt-1 block break-all font-[var(--font-mono)] text-lg text-emerald-300" href={result.shortUrl}>
              {result.shortUrl}
            </a>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                className="rounded-lg border border-white/20 px-3 py-2 text-sm text-zinc-100 transition hover:bg-white/5"
                onClick={() => copyLink(result.shortUrl)}
                type="button"
              >
                {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy link"}
              </button>
              <a
                href={`/manage/${result.code}?token=${encodeURIComponent(result.manageToken)}`}
                className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-900 transition hover:bg-white"
              >
                Open manage page
              </a>
            </div>
            {hasPendingSafety ? (
              <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
                Pending safety recheck: external threat service was unavailable, so this link is queued for background
                verification.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
    </main>
  );
}
