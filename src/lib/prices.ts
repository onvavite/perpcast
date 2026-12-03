/**
 * Live prices with graceful degradation:
 *  1. CoinGecko public /simple/price (no API key)
 *  2. Binance public REST fallback
 *  3. Last-known values from localStorage, flagged stale
 */

import { AssetSymbol } from "./markets";

export interface PriceQuote {
  price: number;
  source: "coingecko" | "binance" | "cache" | "fallback";
  updatedAt: number;
}

const CG_IDS: Record<AssetSymbol, string> = {
  SOL: "solana",
  BTC: "bitcoin",
  ETH: "ethereum",
};

const BINANCE_SYMBOLS: Record<AssetSymbol, string> = {
  SOL: "SOLUSDT",
  BTC: "BTCUSDT",
  ETH: "ETHUSDT",
};

const CACHE_KEY = "perpcast:price-cache";
const REFRESH_MS = 30_000;

// Last-resort static prices used only if both APIs fail AND no cache exists.
// They are NEVER displayed as live prices: fetchPrices flags them
// source "fallback" and the UI renders "—" (offline) instead (DESIGN.md §5).
export const FALLBACK_PRICES: Record<AssetSymbol, number> = {
  SOL: 180,
  BTC: 95000,
  ETH: 3600,
};

export function readPriceCache(): Partial<Record<AssetSymbol, PriceQuote>> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}") as Partial<
      Record<AssetSymbol, PriceQuote>
    >;
  } catch {
    return {};
  }
}

function writePriceCache(cache: Partial<Record<AssetSymbol, PriceQuote>>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* storage full — ignore */
  }
}

async function fetchCoinGecko(): Promise<Partial<Record<AssetSymbol, number>>> {
  const ids = Object.values(CG_IDS).join(",");
  const res = await fetch(
    `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`,
    { signal: AbortSignal.timeout(8000) }
  );
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const data = (await res.json()) as Record<string, { usd?: number }>;
  const out: Partial<Record<AssetSymbol, number>> = {};
  for (const sym of Object.keys(CG_IDS) as AssetSymbol[]) {
    const v = data[CG_IDS[sym]]?.usd;
    if (typeof v === "number" && v > 0) out[sym] = v;
  }
  return out;
}

async function fetchBinance(): Promise<Partial<Record<AssetSymbol, number>>> {
  const symbols = `["${Object.values(BINANCE_SYMBOLS).join('","')}"]`;
  const res = await fetch(
    `https://api.binance.com/api/v3/ticker/price?symbols=${encodeURIComponent(symbols)}`,
    { signal: AbortSignal.timeout(8000) }
  );
  if (!res.ok) throw new Error(`Binance ${res.status}`);
  const data = (await res.json()) as { symbol: string; price: string }[];
  const out: Partial<Record<AssetSymbol, number>> = {};
  for (const row of data) {
    for (const sym of Object.keys(BINANCE_SYMBOLS) as AssetSymbol[]) {
      if (row.symbol === BINANCE_SYMBOLS[sym]) {
        const v = parseFloat(row.price);
        if (v > 0) out[sym] = v;
      }
    }
  }
  return out;
}

export interface PriceState {
  quotes: Partial<Record<AssetSymbol, PriceQuote>>;
  /** true when the freshest quote is older than 2 refresh cycles. */
  stale: boolean;
  source: "live" | "degraded" | "offline";
  /** ms epoch of the freshest non-fallback quote (0 when none was ever seen). */
  lastUpdatedAt: number;
  /** true until the first fetch attempt has resolved (loading skeleton state). */
  loading: boolean;
}

/**
 * Fetch all prices once. Tries CoinGecko, falls back per-asset to Binance,
 * then to cache, then to static fallbacks.
 */
export async function fetchPrices(): Promise<PriceState> {
  const cache = readPriceCache();
  let live: Partial<Record<AssetSymbol, number>> = {};
  let liveSource: PriceQuote["source"] = "coingecko";

  try {
    live = await fetchCoinGecko();
  } catch {
    try {
      live = await fetchBinance();
      liveSource = "binance";
    } catch {
      live = {};
    }
  }

  const now = Date.now();
  const quotes: Partial<Record<AssetSymbol, PriceQuote>> = {};
  const syms = Object.keys(CG_IDS) as AssetSymbol[];

  for (const sym of syms) {
    if (live[sym] !== undefined) {
      quotes[sym] = { price: live[sym]!, source: liveSource, updatedAt: now };
    } else if (cache[sym]) {
      quotes[sym] = { ...cache[sym]!, source: "cache", updatedAt: cache[sym]!.updatedAt };
    } else {
      quotes[sym] = {
        price: FALLBACK_PRICES[sym],
        source: "fallback",
        updatedAt: 0,
      };
    }
  }

  const freshQuotes = Object.values(quotes).filter((q) => q.source !== "fallback");
  const newest = freshQuotes.length
    ? Math.max(...freshQuotes.map((q) => q.updatedAt))
    : 0;
  const stale = now - newest > REFRESH_MS * 2 || newest === 0;
  const source =
    freshQuotes.length === 0 ? "offline" : stale ? "degraded" : "live";

  // Persist only live/cache quotes so fallbacks never masquerade as real prices.
  const toCache: Partial<Record<AssetSymbol, PriceQuote>> = {};
  for (const sym of syms) {
    const q = quotes[sym]!;
    if (q.source === "coingecko" || q.source === "binance" || q.source === "cache") {
      toCache[sym] = q;
    }
  }
  writePriceCache(toCache);

  return { quotes, stale, source, lastUpdatedAt: newest, loading: false };
}
