"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AssetSymbol } from "./markets";
import { fetchPrices, PriceState, PriceQuote } from "./prices";
import { setMarks } from "./useAppState";

const REFRESH_MS = 30_000;

/**
 * Shared price feed: one fetch loop for the whole app. Components subscribe
 * via useSyncExternalStore; mark prices are pushed into the app store so
 * liquidations are checked on every tick.
 *
 * Price display states (DESIGN.md §5) — a price is NEVER "$0.00":
 *  - loading: no quote yet, first fetch in flight → shimmer skeleton, no number
 *  - live: fresh quote → price + LIVE badge
 *  - stale: last-known quote, feed cut → dimmed price + LAST KNOWN + timestamp
 *  - offline: no usable quote after a failed fetch → "—", trade disabled
 * Fallback static prices exist only inside fetchPrices for the offline
 * computation path; they are never shown and never pushed to mark prices.
 */

let snapshot: PriceState = {
  quotes: {},
  stale: true,
  source: "offline",
  lastUpdatedAt: 0,
  loading: true,
};
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot(): PriceState {
  return snapshot;
}

function getServerSnapshot(): PriceState {
  return { quotes: {}, stale: true, source: "offline", lastUpdatedAt: 0, loading: true };
}

async function load() {
  try {
    const next = await fetchPrices();
    snapshot = next;
    const marks: Partial<Record<AssetSymbol, number>> = {};
    for (const [k, v] of Object.entries(next.quotes)) {
      // Never push fallback (static) prices as marks — liquidations must
      // only ever run on real or cached quotes.
      if (v && v.source !== "fallback") marks[k as AssetSymbol] = v.price;
    }
    setMarks(marks);
    emit();
  } catch {
    snapshot = { ...snapshot, source: "offline", stale: true, loading: false };
    emit();
  }
}

function ensurePolling() {
  if (typeof window === "undefined" || timer) return;
  load();
  timer = setInterval(load, REFRESH_MS);
}

export interface UsePricesResult extends PriceState {
  refetch: () => void;
}

export function usePrices(): UsePricesResult {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // Start polling in an effect, NOT during render/subscribe: the first
  // fetch resolving mid-hydration changed the ticker text (skeleton →
  // price) while React was still hydrating and threw hydration error #418.
  // Effects run after hydration commits, so the first tick can only update
  // the UI post-hydration.
  useEffect(() => {
    ensurePolling();
  }, []);
  return { ...s, refetch: load };
}

export type PriceStatus = "loading" | "live" | "stale" | "offline";

/** Display state of one symbol's price (DESIGN.md §5). */
export function priceStatus(
  state: Pick<PriceState, "quotes" | "stale" | "loading">,
  sym: AssetSymbol
): PriceStatus {
  const q = state.quotes[sym];
  if (!q || q.source === "fallback") {
    return state.loading ? "loading" : "offline";
  }
  if (state.stale) return "stale";
  return "live";
}

/**
 * The price of a symbol, or null when no usable quote exists.
 * Never returns 0: callers render a skeleton (loading) or "—" (offline)
 * and must guard arithmetic with `?? 0` — the 0 is computation-only and
 * is never displayed.
 */
export function priceOf(
  quotes: Partial<Record<AssetSymbol, PriceQuote>>,
  sym: AssetSymbol
): number | null {
  const q = quotes[sym];
  if (!q || q.source === "fallback") return null;
  return q.price;
}

export function formatClock(ts: number): string {
  if (!ts) return "—";
  return new Date(ts).toLocaleTimeString("en-GB", { hour12: false });
}
