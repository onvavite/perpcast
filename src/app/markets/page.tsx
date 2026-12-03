"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { seedMarkets, PredictionMarket, AssetSymbol, isExpired, formatPct } from "@/lib/markets";
import { useAppState } from "@/lib/useAppState";
import { usePrices } from "@/lib/usePrices";
import { priceOf, priceStatus } from "@/lib/usePrices";
import { marketPrices } from "@/lib/trading";
import MarketDetail from "@/components/MarketDetail";
import { ProbabilityBar } from "@/components/ui";
import { IconClock } from "@/components/icons";

function MarketList() {
  const params = useSearchParams();
  const { state } = useAppState();
  const { quotes, stale, loading, lastUpdatedAt } = usePrices();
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

  const openCount = markets.filter((m) => !isExpired(m)).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Prediction markets</h1>
          <p className="mt-1 text-sm text-muted">
            {openCount} open · {markets.length} total — LMSR pricing, every trade moves the implied probability.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {["all", "open", "expired", "SOL", "BTC", "ETH"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs transition duration-150 ${
                filter === f
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border text-muted hover:text-slate-200"
              }`}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Market list */}
        <div className="space-y-2">
          {filtered.map((m) => {
            const probs = marketPrices(m, state.predictionPositions);
            const active = selected?.id === m.id;
            const expired = isExpired(m);
            const held = state.predictionPositions.some((p) => p.marketId === m.id);
            return (
              <a
                key={m.id}
                href={`?m=${m.id}`}
                className={`block rounded-xl border p-3.5 transition duration-150 hover:-translate-y-0.5 ${
                  active
                    ? "border-accent bg-panel shadow-card-accent"
                    : "border-border bg-panel hover:border-accent/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-accent">{m.asset}</span>
                  <span className="flex items-center gap-2">
                    {held && (
                      <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                        HELD
                      </span>
                    )}
                    <span className={`font-mono text-[11px] ${expired ? "text-muted" : "text-up"}`}>
                      {expired ? "EXPIRED" : "OPEN"}
                    </span>
                  </span>
                </div>
                <div className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-slate-100">
                  {m.title}
                </div>
                <div className="mt-2.5">
                  <ProbabilityBar yes={probs.yes} showLabels={false} />
                  <div className="mt-1.5 flex items-center justify-between font-mono text-xs">
                    <span className="text-up">YES {formatPct(probs.yes)}</span>
                    <span className="flex items-center gap-1 text-muted">
                      <IconClock size={11} />
                      {new Date(m.expiry).toUTCString().slice(5, 16)}
                    </span>
                    <span className="text-down">NO {formatPct(probs.no)}</span>
                  </div>
                </div>
              </a>
            );
          })}
          {filtered.length === 0 && (
            <p className="rounded-xl border border-border bg-panel p-4 text-sm text-muted">
              No markets match this filter.
            </p>
          )}
        </div>

        {/* Detail */}
        <div className="lg:col-span-2">
          {selected ? (
            <MarketDetail
              key={selected.id}
              market={selected}
              markPrice={priceOf(quotes, selected.asset)}
              markStatus={priceStatus({ quotes, stale, loading }, selected.asset)}
              lastUpdatedAt={lastUpdatedAt}
            />
          ) : (
            <div className="rounded-xl border border-border bg-panel p-8 text-center text-muted">
              Select a market to see prices, depth and trade.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MarketsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border bg-panel p-8 text-center text-muted">
          <span className="skeleton h-5 w-48" />
        </div>
      }
    >
      <MarketList />
    </Suspense>
  );
}
