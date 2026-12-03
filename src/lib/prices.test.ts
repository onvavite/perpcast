import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  fetchPrices,
  readPriceCache,
  FALLBACK_PRICES,
  type PriceQuote,
} from "./prices";
import type { AssetSymbol } from "./markets";

const CACHE_KEY = "perpcast:price-cache";

function makeStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
}

type StorageMock = ReturnType<typeof makeStorage>;

let storage: StorageMock;

function installStorage(s: StorageMock) {
  // prices.ts reads bare `localStorage` (browser global == window.localStorage);
  // in the node test env both globals must be stubbed.
  (globalThis as unknown as { window: unknown }).window = { localStorage: s };
  (globalThis as unknown as { localStorage: unknown }).localStorage = s;
}

function uninstallStorage() {
  delete (globalThis as unknown as { window?: unknown }).window;
  delete (globalThis as unknown as { localStorage?: unknown }).localStorage;
}

function cgResponse(prices: Record<string, number>) {
  return {
    ok: true,
    json: async () => {
      const out: Record<string, { usd: number }> = {};
      if (prices.SOL !== undefined) out.solana = { usd: prices.SOL };
      if (prices.BTC !== undefined) out.bitcoin = { usd: prices.BTC };
      if (prices.ETH !== undefined) out.ethereum = { usd: prices.ETH };
      return out;
    },
  };
}

function binanceResponse(prices: Record<string, number>) {
  const rows = [
    { symbol: "SOLUSDT", price: String(prices.SOL ?? 0) },
    { symbol: "BTCUSDT", price: String(prices.BTC ?? 0) },
    { symbol: "ETHUSDT", price: String(prices.ETH ?? 0) },
  ].filter((r) => parseFloat(r.price) > 0);
  return { ok: true, json: async () => rows };
}

function cacheQuotes(
  prices: Partial<Record<AssetSymbol, number>>,
  updatedAt: number
): Partial<Record<AssetSymbol, PriceQuote>> {
  const out: Partial<Record<AssetSymbol, PriceQuote>> = {};
  for (const [sym, price] of Object.entries(prices)) {
    out[sym as AssetSymbol] = { price: price!, source: "cache", updatedAt };
  }
  return out;
}

beforeEach(() => {
  storage = makeStorage();
  installStorage(storage);
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  uninstallStorage();
  vi.restoreAllMocks();
});

describe("fetchPrices — CoinGecko → Binance → cache → static fallbacks", () => {
  it("uses CoinGecko when it answers: source live, stale false, cache written", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      cgResponse({ SOL: 65.03, BTC: 52556, ETH: 1546.53 })
    );
    const s = await fetchPrices();
    expect(s.source).toBe("live");
    expect(s.stale).toBe(false);
    expect(s.loading).toBe(false);
    expect(s.quotes.SOL?.price).toBe(65.03);
    expect(s.quotes.BTC?.price).toBe(52556);
    expect(s.quotes.ETH?.price).toBe(1546.53);
    expect(s.quotes.SOL?.source).toBe("coingecko");
    expect(s.lastUpdatedAt).toBeGreaterThan(0);
    const cached = JSON.parse(storage.getItem(CACHE_KEY)!);
    expect(cached.SOL.price).toBe(65.03);
  });

  it("falls back to Binance when CoinGecko throws", async () => {
    const f = fetch as unknown as ReturnType<typeof vi.fn>;
    f.mockImplementation(async (url: string) => {
      if (String(url).includes("coingecko")) throw new Error("CG down");
      return binanceResponse({ SOL: 66, BTC: 53000, ETH: 1550 });
    });
    const s = await fetchPrices();
    expect(s.source).toBe("live");
    expect(s.quotes.SOL?.price).toBe(66);
    expect(s.quotes.SOL?.source).toBe("binance");
  });

  it("falls back to Binance when CoinGecko answers non-OK (e.g. 429)", async () => {
    const f = fetch as unknown as ReturnType<typeof vi.fn>;
    f.mockImplementation(async (url: string) => {
      if (String(url).includes("coingecko")) return { ok: false, status: 429, json: async () => ({}) };
      return binanceResponse({ SOL: 67, BTC: 53100, ETH: 1560 });
    });
    const s = await fetchPrices();
    expect(s.quotes.SOL?.price).toBe(67);
    expect(s.quotes.SOL?.source).toBe("binance");
  });

  it("uses fresh cache when both APIs fail", async () => {
    storage.setItem(
      CACHE_KEY,
      JSON.stringify(cacheQuotes({ SOL: 64, BTC: 52000, ETH: 1500 }, Date.now()))
    );
    (fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("net down"));
    const s = await fetchPrices();
    expect(s.quotes.SOL?.price).toBe(64);
    expect(s.quotes.SOL?.source).toBe("cache");
    expect(s.stale).toBe(false);
  });

  it("marks stale cache as degraded with last-known prices", async () => {
    storage.setItem(
      CACHE_KEY,
      JSON.stringify(cacheQuotes({ SOL: 64, BTC: 52000, ETH: 1500 }, Date.now() - 180_000))
    );
    (fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("net down"));
    const s = await fetchPrices();
    expect(s.source).toBe("degraded");
    expect(s.stale).toBe(true);
    expect(s.quotes.SOL?.price).toBe(64);
    expect(s.quotes.SOL?.source).toBe("cache");
    expect(s.lastUpdatedAt).toBeGreaterThan(0);
  });

  it("uses static fallbacks with source offline when everything fails and no cache exists", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("net down"));
    const s = await fetchPrices();
    expect(s.source).toBe("offline");
    expect(s.stale).toBe(true);
    expect(s.lastUpdatedAt).toBe(0);
    expect(s.quotes.SOL?.price).toBe(FALLBACK_PRICES.SOL);
    expect(s.quotes.BTC?.price).toBe(FALLBACK_PRICES.BTC);
    expect(s.quotes.ETH?.price).toBe(FALLBACK_PRICES.ETH);
    expect(s.quotes.SOL?.source).toBe("fallback");
    // Fallbacks are never persisted as if they were real prices: the cache
    // written here is an empty object, never a fallback quote.
    expect(JSON.parse(storage.getItem(CACHE_KEY) ?? "{}")).toEqual({});
  });

  it("fills missing assets from fallbacks while live assets stay live (global-source quirk)", async () => {
    (fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      cgResponse({ SOL: 65.03 })
    );
    const s = await fetchPrices();
    expect(s.quotes.SOL?.source).toBe("coingecko");
    expect(s.quotes.BTC?.source).toBe("fallback");
    expect(s.quotes.ETH?.source).toBe("fallback");
    // Documented current behaviour: a single fresh quote marks the whole
    // feed "live" (global stale flag) — the UI still treats each fallback
    // quote as offline via priceStatus().
    expect(s.source).toBe("live");
  });

  it("exposes the frozen static fallback values", () => {
    expect(FALLBACK_PRICES).toEqual({ SOL: 180, BTC: 95000, ETH: 3600 });
  });
});

describe("readPriceCache", () => {
  it("returns {} on corrupted JSON", () => {
    storage.setItem(CACHE_KEY, "{not json");
    expect(readPriceCache()).toEqual({});
  });

  it("returns {} on the server (no window)", () => {
    uninstallStorage();
    expect(readPriceCache()).toEqual({});
  });

  it("returns the parsed cache when valid", () => {
    const q = cacheQuotes({ SOL: 64 }, Date.now());
    storage.setItem(CACHE_KEY, JSON.stringify(q));
    expect(readPriceCache().SOL?.price).toBe(64);
  });
});
