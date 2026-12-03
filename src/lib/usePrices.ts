"use client";

import { useSyncExternalStore } from "react";
import { AssetSymbol } from "./markets";
import { fetchPrices, PriceState, PriceQuote } from "./prices";
import { setMarks } from "./useAppState";

const REFRESH_MS = 30_000;

/**
 * Shared price feed: one fetch loop for the whole app. Components subscribe
 * via useSyncExternalStore; mark prices are pushed into the app store so
 * liquidations are checked on every tick.
 */

let snapshot: PriceState = { quotes: {}, stale: true, source: "offline" };
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  ensurePolling();
  return () => listeners.delete(cb);
}

function getSnapshot(): PriceState {
  return snapshot;
}

function getServerSnapshot(): PriceState {
  return { quotes: {}, stale: true, source: "offline" };
}

async function load() {
  try {
    const next = await fetchPrices();
    snapshot = next;
    const marks: Partial<Record<AssetSymbol, number>> = {};
    for (const [k, v] of Object.entries(next.quotes)) {
      if (v) marks[k as AssetSymbol] = v.price;
    }
    setMarks(marks);
    emit();
  } catch {
    snapshot = { ...snapshot, source: "offline", stale: true };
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
  return { ...s, refetch: load };
}

export function priceOf(
  quotes: Partial<Record<AssetSymbol, PriceQuote>>,
  sym: AssetSymbol
): number {
  return quotes[sym]?.price ?? 0;
}
