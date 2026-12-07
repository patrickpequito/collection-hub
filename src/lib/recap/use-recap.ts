"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { computeRecap } from "@/lib/recap/compute";
import type { RecapBase, RecapReport, RecapResult } from "@/lib/recap/types";
import { RECAP_REPORT_BATCH } from "@/lib/recap/years";

/** Parallel report requests (each one reads up to 25 carnage reports on the server). */
const PARALLEL_BATCHES = 2;

export type RecapState = {
  status: "loading" | "reports" | "ready" | "signed-out" | "error";
  /** Carnage reports read / needed (the progress bar while status is "reports"). */
  progress: { done: number; total: number };
  result: RecapResult | null;
  /** Emblem hash → nameplate path, for the fireteam list. */
  nameplates: Record<string, string>;
  player: { displayName: string; emblemPath: string | null; title: string | null; guardianRank: number | null } | null;
  error: string | null;
};

type Cache = { base: RecapBase; reports: Record<string, RecapReport> };

const cacheKey = (year: number) => `recap:${year}`;

function readCache(year: number): Cache | null {
  try {
    const raw = window.localStorage.getItem(cacheKey(year));
    return raw ? (JSON.parse(raw) as Cache) : null;
  } catch {
    return null;
  }
}

function writeCache(year: number, cache: Cache) {
  try {
    window.localStorage.setItem(cacheKey(year), JSON.stringify(cache));
  } catch {
    // Storage full or blocked: the recap still works, it just reloads next time.
  }
}

/**
 * Loads the signed-in player's recap: history and daily totals first, then the carnage reports
 * in batches (with progress). Everything is kept in the browser, so a second visit shows the
 * recap at once and only reads the activities played since.
 */
export function useRecap(year: number): RecapState {
  const [base, setBase] = useState<RecapBase | null>(null);
  const [reports, setReports] = useState<Record<string, RecapReport>>({});
  const [status, setStatus] = useState<RecapState["status"]>("loading");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [nameplates, setNameplates] = useState<Record<string, string>>({});
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;

    const cached = readCache(year);

    (async () => {
      // Show the saved recap straight away while the new activities load.
      if (cached) {
        setBase(cached.base);
        setReports(cached.reports);
        setStatus("ready");
      }
      const response = await fetch(`/api/recap?year=${year}`, { cache: "no-store" });
      if (response.status === 401) {
        if (!cancelled) setStatus(cached ? "ready" : "signed-out");
        return;
      }
      const data = (await response.json()) as RecapBase & { error?: string };
      if (!response.ok || data.error) throw new Error(data.error ?? "Failed to load");
      // Another account signed in on this browser: start over.
      const known = cached && cached.base.membershipId === data.membershipId ? cached.reports : {};
      if (cancelled) return;
      setBase(data);
      setReports(known);

      const missing = data.reportIds.filter((id) => !known[id]);
      const all = { ...known };
      if (missing.length) {
        if (!cached) setStatus("reports");
        setProgress({ done: 0, total: missing.length });
        const batches: string[][] = [];
        for (let i = 0; i < missing.length; i += RECAP_REPORT_BATCH) batches.push(missing.slice(i, i + RECAP_REPORT_BATCH));
        let done = 0;
        let next = 0;
        await Promise.all(
          Array.from({ length: PARALLEL_BATCHES }, async () => {
            while (next < batches.length && !cancelled) {
              const batch = batches[next++];
              const res = await fetch("/api/recap/reports", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: batch }),
              });
              if (res.ok) {
                const { reports: read } = (await res.json()) as { reports: RecapReport[] };
                for (const report of read) all[report.id] = report;
              }
              done += batch.length;
              if (!cancelled) setProgress({ done, total: missing.length });
            }
          }),
        );
      }
      if (cancelled) return;
      setReports({ ...all });
      writeCache(year, { base: data, reports: all });
      setStatus("ready");
    })().catch((reason: unknown) => {
      if (cancelled) return;
      setError(reason instanceof Error ? reason.message : "Failed to load");
      if (!cached) setStatus("error");
    });

    return () => {
      cancelled = true;
      started.current = false;
    };
  }, [year]);

  const result = useMemo(() => (base && status === "ready" ? computeRecap(base, reports) : null), [base, reports, status]);

  // Fireteam nameplates (emblem art), once the list is known.
  const emblemKey = result?.fireteam.map((mate) => mate.emblemHash).filter(Boolean).join(",") ?? "";
  useEffect(() => {
    if (!emblemKey) return;
    let cancelled = false;
    fetch(`/api/recap/emblems?h=${emblemKey}`)
      .then((res) => (res.ok ? (res.json() as Promise<Record<string, string>>) : {}))
      .then((map) => {
        if (!cancelled) setNameplates(map);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [emblemKey]);

  const player = base ? { displayName: base.displayName, emblemPath: base.emblemPath ?? null, title: base.title ?? null, guardianRank: base.guardianRank ?? null } : null;
  return { status, progress, result, nameplates, player, error };
}
