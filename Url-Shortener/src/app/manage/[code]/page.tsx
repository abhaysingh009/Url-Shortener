"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";

type StatsPayload = {
  code: string;
  totalClicks: number;
  isActive: boolean;
  expiresAt: string | null;
  safetyStatus: "SAFE" | "PENDING_RECHECK" | "BLOCKED";
  blockedReason: string | null;
  daily: Array<{ date: string; clicks: number }>;
};

export default function ManagePage() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") ?? "";
  const code = params.code;

  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [expiryInput, setExpiryInput] = useState("");

  async function fetchStats() {
    if (!token) {
      setError("Missing management token in URL.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/links/${code}/stats?token=${encodeURIComponent(token)}`);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Unable to load link stats.");
      }
      setStats(payload);
      setExpiryInput(payload.expiresAt ? payload.expiresAt.slice(0, 16) : "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, token]);

  async function patchLink(data: { isActive?: boolean; expiresAt?: string | null }) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/links/${code}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          token,
          ...data
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Update failed.");
      }
      await fetchStats();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Update failed.");
      setLoading(false);
    }
  }

  const maxClicks = useMemo(() => {
    return Math.max(1, ...(stats?.daily.map((entry) => entry.clicks) ?? [1]));
  }, [stats]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-10 sm:px-6">
      <section className="glass-card p-6 sm:p-8">
        <h1 className="text-2xl text-sand-900 sm:text-4xl">Manage Link</h1>
        <p className="mt-2 font-[var(--font-mono)] text-sm text-sand-700">/{code}</p>

        {error ? <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
        {loading && !stats ? <p className="mt-4 text-sm text-sand-700">Loading link data...</p> : null}

        {stats ? (
          <div className="mt-6 space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <article className="rounded-xl border border-sand-200 bg-white p-4">
                <p className="text-xs uppercase tracking-[0.15em] text-sand-700">Total Clicks</p>
                <p className="mt-2 text-3xl text-sand-900">{stats.totalClicks}</p>
              </article>
              <article className="rounded-xl border border-sand-200 bg-white p-4">
                <p className="text-xs uppercase tracking-[0.15em] text-sand-700">Status</p>
                <p className="mt-2 text-lg text-sand-900">{stats.isActive ? "Active" : "Inactive"}</p>
              </article>
              <article className="rounded-xl border border-sand-200 bg-white p-4">
                <p className="text-xs uppercase tracking-[0.15em] text-sand-700">Safety</p>
                <p className="mt-2 text-lg text-sand-900">{stats.safetyStatus}</p>
              </article>
            </div>

            {stats.blockedReason ? (
              <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Blocked reason: {stats.blockedReason}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                className="rounded-lg bg-sand-900 px-4 py-2 text-sm text-white"
                disabled={loading}
                onClick={() => patchLink({ isActive: !stats.isActive })}
              >
                {stats.isActive ? "Deactivate link" : "Activate link"}
              </button>

              <button
                type="button"
                className="rounded-lg border border-sand-300 px-4 py-2 text-sm text-sand-900"
                disabled={loading}
                onClick={() => patchLink({ expiresAt: null })}
              >
                Clear expiry
              </button>
            </div>

            <div className="rounded-xl border border-sand-200 bg-white p-4">
              <label className="text-sm text-sand-900">
                Set new expiry
                <input
                  type="datetime-local"
                  className="mt-2 w-full rounded-lg border border-sand-300 px-3 py-2 text-sm"
                  value={expiryInput}
                  onChange={(event) => setExpiryInput(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="mt-3 rounded-lg bg-tide-400 px-4 py-2 text-sm text-white"
                disabled={loading || !expiryInput}
                onClick={() => patchLink({ expiresAt: new Date(expiryInput).toISOString() })}
              >
                Save expiry
              </button>
            </div>

            <div className="rounded-xl border border-sand-200 bg-white p-4">
              <p className="text-sm font-semibold text-sand-900">Daily Clicks (30d)</p>
              <div className="mt-4 grid gap-2">
                {stats.daily.length === 0 ? (
                  <p className="text-sm text-sand-700">No click data yet.</p>
                ) : (
                  stats.daily.map((entry) => (
                    <div key={entry.date} className="flex items-center gap-3">
                      <p className="w-24 font-[var(--font-mono)] text-xs text-sand-700">{entry.date}</p>
                      <div className="h-3 flex-1 rounded-full bg-sand-100">
                        <div
                          className="h-3 rounded-full bg-tide-400 transition-all"
                          style={{ width: `${Math.max(6, (entry.clicks / maxClicks) * 100)}%` }}
                        />
                      </div>
                      <p className="w-10 text-right text-sm text-sand-900">{entry.clicks}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}

