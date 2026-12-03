"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { seedMarkets, PredictionMarket, AssetSymbol, isExpired, formatUsd, formatPct } from "@/lib/markets";
import { useAppState } from "@/lib/useAppState";
import { usePrices } from "@/lib/usePrices";
import { priceOf } from "@/lib/usePrices";
import { marketPrices } from "@/lib/trading";
import MarketDetail from "@/components/MarketDetail";

function MarketList() {
  const params = useSearchParams();
  const { state } = useAppState();
  const { quotes } = usePrices();
  const [filter, setFilter] = useState<string>("all");

  const markets = useMemo(
    () => [...seedMarkets(), ...state.customMarkets],
    [state.customMarkets]
  );

  const selectedId = params.get("m");
  const selected = markets.find((m) => m.id === selectedId) ?? markets[0];

  const filtered = markets.filter((m) => {
    if (filter === "all") return true;
    if (filter === "expired") return isExpired(m);
    if (filter === "open") return !isExpired(m);
    return m.asset === filter;
  });

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Market list */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {["all", "open", "expired", "SOL", "BTC", "ETH"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded border px-2.5 py-1 text-xs font-mono transition ${
                filter === f
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted hover:text-slate-200"
              }`}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {filtered.map((m) => {
            const probs = marketPrices(m, state.predictionPositions);
            const active = selected?.id === m.id;
            const expired = isExpired(m);
            return (
              <a
                key={m.id}
                href={`?m=${m.id}`}
                className={`block rounded-lg border p-3 transition ${
                  active ? "border-accent bg-accent/5" : "border-border bg-panel hover:border-accent/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-accent">{m.asset}</span>
                  <span className={`font-mono text-[11px] ${expired ? "text-muted" : "text-up"}`}>
                    {expired ? "EXPIRED" : "OPEN"}
                  </span>
                </div>
                <div className="mt-1 line-clamp-2 text-sm font-medium text-slate-100">
                  {m.title}
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-xs">
                  <span className="text-up">YES {formatPct(probs.yes)}</span>
                  <span className="text-down">NO {formatPct(probs.no)}</span>
                </div>
              </a>
            );
          })}
          {filtered.length === 0 && (
            <p className="rounded-lg border border-border bg-panel p-4 text-sm text-muted">
              No markets match this filter.
            </p>
          )}
        </div>
      </div>

      {/* Detail */}
      <div className="lg:col-span-2">
        {selected ? (
          <MarketDetail
            key={selected.id}
            market={selected}
            markPrice={priceOf(quotes, selected.asset)}
          />
        ) : (
          <div className="rounded-xl border border-border bg-panel p-8 text-center text-muted">
            Select a market to see prices, depth and trade.
          </div>
        )}
      </div>
    </div>
  );
}

export default function MarketsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border bg-panel p-8 text-center text-muted">
          Loading markets…
        </div>
      }
    >
      <MarketList />
    </Suspense>
  );
}
