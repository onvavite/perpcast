"use client";

import { useMemo } from "react";
import Link from "next/link";
import { AssetSymbol, seedMarkets, isExpired, formatUsd, formatPct } from "@/lib/markets";
import { useAppState } from "@/lib/useAppState";
import { usePrices, priceOf, priceStatus } from "@/lib/usePrices";
import { unrealizedPnl } from "@/lib/perps";
import { marketPrices } from "@/lib/trading";
import { HistoryEntry } from "@/lib/storage";
import { PriceValue } from "@/components/ui";

function HistoryRow({ h }: { h: HistoryEntry }) {
  const ts = new Date(h.ts).toLocaleString();
  switch (h.kind) {
    case "pred-buy":
    case "pred-sell":
      return (
        <tr className="border-b border-border/60">
          <td className="px-4 py-2 text-muted">{ts}</td>
          <td className="px-4 py-2">
            <span className={h.kind === "pred-buy" ? "text-up" : "text-down"}>
              {h.kind === "pred-buy" ? "BUY" : "SELL"}
            </span>{" "}
            <span className="text-slate-200">
              {h.shares.toFixed(2)} {h.side.toUpperCase()}
            </span>
          </td>
          <td className="px-4 py-2 text-muted">{h.marketTitle}</td>
          <td className={`px-4 py-2 text-right font-mono ${h.kind === "pred-buy" ? "text-down" : "text-up"}`}>
            {h.kind === "pred-buy" ? "−" : "+"}
            {formatUsd(h.total)}
          </td>
        </tr>
      );
    case "perp-open":
      return (
        <tr className="border-b border-border/60">
          <td className="px-4 py-2 text-muted">{ts}</td>
          <td className="px-4 py-2">
            <span className="text-accent">OPEN</span>{" "}
            <span className="text-slate-200">
              {h.side.toUpperCase()} {h.size} {h.symbol} @{h.leverage}x
            </span>
          </td>
          <td className="px-4 py-2 text-muted">Perpetual</td>
          <td className="px-4 py-2 text-right font-mono text-muted">−{formatUsd(h.margin)}</td>
        </tr>
      );
    case "perp-close":
    case "perp-liquidate":
      return (
        <tr className="border-b border-border/60">
          <td className="px-4 py-2 text-muted">{ts}</td>
          <td className="px-4 py-2">
            <span className={h.kind === "perp-liquidate" ? "text-down" : "text-slate-200"}>
              {h.kind === "perp-liquidate" ? "LIQUIDATED" : "CLOSE"}
            </span>{" "}
            <span className="text-slate-200">
              {h.side.toUpperCase()} {h.size} {h.symbol}
            </span>
          </td>
          <td className="px-4 py-2 text-muted">Perpetual @{formatUsd(h.exitPrice)}</td>
          <td className={`px-4 py-2 text-right font-mono ${h.pnl >= 0 ? "text-up" : "text-down"}`}>
            {h.pnl >= 0 ? "+" : ""}
            {formatUsd(h.pnl)}
          </td>
        </tr>
      );
    case "pred-resolve":
      return (
        <tr className="border-b border-border/60">
          <td className="px-4 py-2 text-muted">{ts}</td>
          <td className="px-4 py-2">
            <span className="text-accent">RESOLVE</span>{" "}
            <span className="text-slate-200">
              {h.shares.toFixed(2)} {h.outcome.toUpperCase()} · {h.marketTitle}
            </span>
          </td>
          <td className="px-4 py-2 text-muted">Prediction market</td>
          <td className={`px-4 py-2 text-right font-mono ${h.payout > 0 ? "text-up" : "text-muted"}`}>
            {h.payout > 0 ? `+${formatUsd(h.payout)}` : formatUsd(0)}
          </td>
        </tr>
      );
  }
}

export default function PortfolioPage() {
  const { state, update } = useAppState();
  const { quotes, stale, loading } = usePrices();

  const markets = useMemo(
    () => [...seedMarkets(), ...state.customMarkets],
    [state.customMarkets]
  );

  const predPositions = state.predictionPositions.map((p) => {
    const m = markets.find((x) => x.id === p.marketId);
    if (!m) return null;
    const probs = marketPrices(m, state.predictionPositions);
    const price = p.side === "yes" ? probs.yes : probs.no;
    const mtm = p.shares * price;
    return { p, market: m, price, mtm, pnl: mtm - p.costBasis };
  }).filter(Boolean) as {
    p: (typeof state.predictionPositions)[number];
    market: (typeof markets)[number];
    price: number;
    mtm: number;
    pnl: number;
  }[];

  const perpPositions = state.perpPositions.map((p) => {
    const markRaw = priceOf(quotes, p.symbol as AssetSymbol);
    return {
      p,
      mark: markRaw,
      markStatus: priceStatus({ quotes, stale, loading }, p.symbol as AssetSymbol),
      upnl: unrealizedPnl(p, markRaw ?? 0),
    };
  });

  const predPnl = predPositions.reduce((a, x) => a + x.pnl, 0);
  const perpUPnl = perpPositions.reduce((a, x) => a + x.upnl, 0);
  const realizedPnlTotal = state.history
    .filter((h) => h.kind === "perp-close" || h.kind === "perp-liquidate")
    .reduce((a, h) => a + (h.kind === "perp-close" || h.kind === "perp-liquidate" ? h.pnl : 0), 0);

  return (
    <div className="space-y-5">
      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Paper balance</div>
          <div className="mt-1 font-display text-[32px] font-bold leading-none text-white">{formatUsd(state.balance)}</div>
          <div className="mt-1 text-[11px] text-muted">10,000 USDC start</div>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="text-xs text-muted">Prediction MTM PnL</div>
          <div className={`mt-1 font-mono text-2xl font-bold ${predPnl >= 0 ? "text-up" : "text-down"}`}>
            {predPnl >= 0 ? "+" : ""}
            {formatUsd(predPnl)}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="text-xs text-muted">Perps unrealized PnL</div>
          <div className={`mt-1 font-mono text-2xl font-bold ${perpUPnl >= 0 ? "text-up" : "text-down"}`}>
            {perpUPnl >= 0 ? "+" : ""}
            {formatUsd(perpUPnl)}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="text-xs text-muted">Realized perp PnL</div>
          <div className={`mt-1 font-mono text-2xl font-bold ${realizedPnlTotal >= 0 ? "text-up" : "text-down"}`}>
            {realizedPnlTotal >= 0 ? "+" : ""}
            {formatUsd(realizedPnlTotal)}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Prediction positions */}
        <div className="rounded-xl border border-border bg-panel">
          <div className="border-b border-border px-5 py-3">
            <h2 className="font-semibold text-white">Prediction positions</h2>
          </div>
          {predPositions.length === 0 ? (
            <p className="p-5 text-sm text-muted">
              No open prediction positions.{" "}
              <Link href="/markets/" className="text-accent hover:underline">Browse markets</Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted">
                    <th className="px-4 py-2">Market</th>
                    <th className="px-3 py-2">Side</th>
                    <th className="px-3 py-2 text-right">Shares</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-right">MTM</th>
                    <th className="px-3 py-2 text-right">PnL</th>
                  </tr>
                </thead>
                <tbody>
                  {predPositions.map(({ p, market, price, mtm, pnl }) => (
                    <tr key={p.id} className="border-b border-border/60">
                      <td className="px-4 py-2">
                        <Link href={`/markets/?m=${market.id}`} className="text-slate-200 hover:text-accent">
                          {market.title}
                        </Link>
                        {isExpired(market) && (
                          <span className="ml-2 rounded bg-panel2 px-1.5 py-0.5 text-[10px] text-muted">expired</span>
                        )}
                      </td>
                      <td className={`px-3 py-2 font-mono ${p.side === "yes" ? "text-up" : "text-down"}`}>
                        {p.side.toUpperCase()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{p.shares.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatPct(price)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatUsd(mtm)}</td>
                      <td className={`px-3 py-2 text-right font-mono ${pnl >= 0 ? "text-up" : "text-down"}`}>
                        {pnl >= 0 ? "+" : ""}
                        {formatUsd(pnl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Perp positions */}
        <div className="rounded-xl border border-border bg-panel">
          <div className="border-b border-border px-5 py-3">
            <h2 className="font-semibold text-white">Perpetual positions</h2>
          </div>
          {perpPositions.length === 0 ? (
            <p className="p-5 text-sm text-muted">
              No open perp positions.{" "}
              <Link href="/perps/" className="text-accent hover:underline">Open the perp terminal</Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted">
                    <th className="px-4 py-2">Market</th>
                    <th className="px-3 py-2">Side</th>
                    <th className="px-3 py-2 text-right">Size</th>
                    <th className="px-3 py-2 text-right">Entry</th>
                    <th className="px-3 py-2 text-right">Mark</th>
                    <th className="px-3 py-2 text-right">uPnL</th>
                  </tr>
                </thead>
                <tbody>
                  {perpPositions.map(({ p, mark, markStatus, upnl }) => (
                    <tr key={p.id} className="border-b border-border/60">
                      <td className="px-4 py-2 font-mono font-semibold text-white">{p.symbol}</td>
                      <td className={`px-3 py-2 font-mono ${p.side === "long" ? "text-up" : "text-down"}`}>
                        {p.side.toUpperCase()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{p.size}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatUsd(p.entryPrice)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        <PriceValue value={mark} status={markStatus} />
                      </td>
                      <td className={`px-3 py-2 text-right font-mono ${upnl >= 0 ? "text-up" : "text-down"}`}>
                        {upnl >= 0 ? "+" : ""}
                        {formatUsd(upnl)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      <div className="rounded-xl border border-border bg-panel">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="font-semibold text-white">Trade history</h2>
          {state.history.length > 0 && (
            <button
              onClick={() => update((s) => ({ ...s, history: [] }))}
              className="text-xs text-muted hover:text-down"
            >
              Clear
            </button>
          )}
        </div>
        {state.history.length === 0 ? (
          <p className="p-5 text-sm text-muted">No trades yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="px-4 py-2">Time</th>
                  <th className="px-4 py-2">Trade</th>
                  <th className="px-4 py-2">Market</th>
                  <th className="px-4 py-2 text-right">USDC</th>
                </tr>
              </thead>
              <tbody>
                {state.history.map((h) => (
                  <HistoryRow key={h.id} h={h} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
