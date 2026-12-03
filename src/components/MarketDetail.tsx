"use client";

import { useMemo, useState } from "react";
import {
  PredictionMarket,
  formatUsd,
  formatPct,
  isExpired,
} from "@/lib/markets";
import { depthCurve, costToBuyYes, costToBuyNo, payoutForSellingYes, payoutForSellingNo } from "@/lib/lmsr";
import {
  buyPrediction,
  sellPrediction,
  resolveExpiredMarket,
  poolState,
  marketPrices,
} from "@/lib/trading";
import { useAppState } from "@/lib/useAppState";
import { suggestHedge, notional } from "@/lib/perps";
import { PredictionPosition } from "@/lib/storage";
import DepthChart from "./DepthChart";
import Link from "next/link";

function timeLeft(expiry: string): string {
  const ms = new Date(expiry).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const d = Math.floor(ms / 86400_000);
  const h = Math.floor((ms % 86400_000) / 3600_000);
  return d > 0 ? `${d}d ${h}h left` : `${h}h left`;
}

interface Props {
  market: PredictionMarket;
  markPrice: number; // current underlying price
  onClose?: () => void;
}

export default function MarketDetail({ market, markPrice, onClose }: Props) {
  const { state, update } = useAppState();
  const [shares, setShares] = useState("10");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const positions = state.predictionPositions.filter((p) => p.marketId === market.id);
  const pool = useMemo(() => poolState(market, state.predictionPositions), [market, state.predictionPositions]);
  const probs = useMemo(() => marketPrices(market, state.predictionPositions), [market, state.predictionPositions]);
  const curve = useMemo(() => depthCurve(pool, 60, 300), [pool.qYes, pool.qNo, pool.b]); // eslint-disable-line react-hooks/exhaustive-deps

  const expired = isExpired(market);
  const numShares = parseFloat(shares) || 0;
  const buyYesCost = numShares > 0 ? costToBuyYes(pool, numShares) : 0;
  const buyNoCost = numShares > 0 ? costToBuyNo(pool, numShares) : 0;

  const posFor = (side: "yes" | "no") =>
    positions.find((p) => p.side === side) as PredictionPosition | undefined;

  const mtmValue = (p: PredictionPosition) =>
    p.shares * (p.side === "yes" ? probs.yes : probs.no);

  function trade(side: "yes" | "no", action: "buy" | "sell") {
    setMsg(null);
    const n = parseFloat(shares);
    if (!Number.isFinite(n) || n <= 0) {
      setMsg({ ok: false, text: "Enter a positive number of shares" });
      return;
    }
    const fn = action === "buy" ? buyPrediction : sellPrediction;
    let res: { ok: boolean; error?: string } = { ok: false };
    update((prev) => {
      const out = fn(prev, market, side, n);
      res = out.result;
      return out.state;
    });
    // update() is synchronous in our store; res is set before return.
    setMsg(
      res.ok
        ? { ok: true, text: `${action === "buy" ? "Bought" : "Sold"} ${n} ${side.toUpperCase()} shares` }
        : { ok: false, text: res.error ?? "Trade failed" }
    );
  }

  function resolve() {
    setMsg(null);
    let res: { ok: boolean; error?: string } = { ok: false };
    update((prev) => {
      const out = resolveExpiredMarket(prev, market, markPrice);
      res = out.result;
      return out.state;
    });
    setMsg(
      res.ok
        ? { ok: true, text: "Market resolved against live price" }
        : { ok: false, text: res.error ?? "Nothing to resolve" }
    );
  }

  const pctToStrike = markPrice > 0 ? ((markPrice - market.strike) / market.strike) * 100 : 0;

  return (
    <div className="rounded-xl border border-border bg-panel">
      <div className="flex items-start justify-between gap-4 border-b border-border p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-panel2 px-2 py-0.5 font-mono text-xs text-accent">
              {market.asset}
            </span>
            {market.custom && (
              <span className="rounded bg-panel2 px-2 py-0.5 font-mono text-xs text-muted">
                custom
              </span>
            )}
            <span className="font-mono text-xs text-muted">{timeLeft(market.expiry)}</span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-white">{market.title}</h2>
          <p className="mt-1 text-sm text-muted">
            Resolves YES if {market.asset} closes strictly above{" "}
            <span className="font-mono text-slate-200">{formatUsd(market.strike, market.strike < 100 ? 2 : 0)}</span>{" "}
            at expiry · expires {new Date(market.expiry).toUTCString().slice(0, 22)}
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded border border-border px-2 py-1 text-xs text-muted hover:text-white"
          >
            ✕
          </button>
        )}
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-5">
        {/* Left: prices + chart */}
        <div className="space-y-4 lg:col-span-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-border bg-panel2 p-3">
              <div className="text-xs text-muted">YES price</div>
              <div className="font-mono text-xl text-up">{formatPct(probs.yes)}</div>
              <div className="text-[11px] text-muted">implied probability</div>
            </div>
            <div className="rounded-lg border border-border bg-panel2 p-3">
              <div className="text-xs text-muted">NO price</div>
              <div className="font-mono text-xl text-down">{formatPct(probs.no)}</div>
              <div className="text-[11px] text-muted">implied probability</div>
            </div>
            <div className="rounded-lg border border-border bg-panel2 p-3">
              <div className="text-xs text-muted">{market.asset} spot</div>
              <div className="font-mono text-xl text-white">{formatUsd(markPrice)}</div>
              <div className={`text-[11px] ${pctToStrike >= 0 ? "text-up" : "text-down"}`}>
                {pctToStrike >= 0 ? "+" : ""}
                {pctToStrike.toFixed(2)}% vs strike
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-panel2 p-3">
            <div className="mb-1 text-xs text-muted">
              Depth — YES price vs net outstanding YES shares (LMSR, b={pool.b})
            </div>
            <DepthChart
              points={curve}
              currentPrice={probs.yes}
              currentQYes={pool.qYes}
            />
          </div>

          {/* Positions */}
          {positions.length > 0 && (
            <div className="rounded-lg border border-border">
              <div className="border-b border-border px-3 py-2 text-xs font-semibold uppercase text-muted">
                Your positions
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="px-3 py-1.5">Side</th>
                    <th className="px-3 py-1.5 text-right">Shares</th>
                    <th className="px-3 py-1.5 text-right">Avg cost</th>
                    <th className="px-3 py-1.5 text-right">MTM value</th>
                    <th className="px-3 py-1.5 text-right">Unreal. PnL</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((p) => {
                    const mtm = mtmValue(p);
                    const pnl = mtm - p.costBasis;
                    return (
                      <tr key={p.id} className="border-t border-border">
                        <td className={`px-3 py-1.5 font-mono ${p.side === "yes" ? "text-up" : "text-down"}`}>
                          {p.side.toUpperCase()}
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono">{p.shares.toFixed(2)}</td>
                        <td className="px-3 py-1.5 text-right font-mono">{formatUsd(p.costBasis / p.shares)}</td>
                        <td className="px-3 py-1.5 text-right font-mono">{formatUsd(mtm)}</td>
                        <td className={`px-3 py-1.5 text-right font-mono ${pnl >= 0 ? "text-up" : "text-down"}`}>
                          {pnl >= 0 ? "+" : ""}
                          {formatUsd(pnl)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Hedge panel */}
          {positions.map((p) => {
            const h = suggestHedge(p.side, p.shares, markPrice);
            if (!h) return null;
            return (
              <div
                key={`hedge-${p.id}`}
                className="rounded-lg border border-accent/30 bg-accent/5 p-3 text-sm"
              >
                <div className="text-xs font-semibold uppercase text-accent">
                  Hedge suggestion — {p.side.toUpperCase()} {p.shares.toFixed(1)} shares
                </div>
                <p className="mt-1 text-muted">
                  Short the delta with a{" "}
                  <Link href="/perps/" className="text-accent hover:underline">
                    {h.side} {h.size.toFixed(1)} {market.asset}
                  </Link>{" "}
                  perp at ~{h.leverage}x (notional {formatUsd(h.notionalUsd)}).
                  A {p.side === "yes" ? "YES" : "NO"} share is a binary claim on {market.asset};
                  the perp offsets directional moves while keeping event convexity.
                </p>
              </div>
            );
          })}
        </div>

        {/* Right: trade box */}
        <div className="space-y-3 lg:col-span-2">
          <div className="rounded-lg border border-border bg-panel2 p-4">
            <div className="text-xs font-semibold uppercase text-muted">Trade</div>
            <label className="mt-3 block text-xs text-muted">
              Shares
              <input
                type="number"
                min="0"
                step="any"
                value={shares}
                onChange={(e) => setShares(e.target.value)}
                className="mt-1 w-full rounded border border-border bg-panel px-3 py-2 font-mono text-sm text-white focus:border-accent focus:outline-none"
              />
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                disabled={expired || buyYesCost > state.balance}
                onClick={() => trade("yes", "buy")}
                className="rounded bg-up/90 py-2 text-sm font-semibold text-black transition hover:bg-up disabled:cursor-not-allowed disabled:opacity-40"
              >
                Buy YES · {formatUsd(buyYesCost)}
              </button>
              <button
                disabled={expired || buyNoCost > state.balance}
                onClick={() => trade("no", "buy")}
                className="rounded bg-down/90 py-2 text-sm font-semibold text-black transition hover:bg-down disabled:cursor-not-allowed disabled:opacity-40"
              >
                Buy NO · {formatUsd(buyNoCost)}
              </button>
              <button
                disabled={expired || !posFor("yes") || numShares > (posFor("yes")?.shares ?? 0)}
                onClick={() => trade("yes", "sell")}
                className="rounded border border-up/50 py-2 text-sm font-semibold text-up transition hover:bg-up/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sell YES
              </button>
              <button
                disabled={expired || !posFor("no") || numShares > (posFor("no")?.shares ?? 0)}
                onClick={() => trade("no", "sell")}
                className="rounded border border-down/50 py-2 text-sm font-semibold text-down transition hover:bg-down/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sell NO
              </button>
            </div>
            {expired && (
              <button
                onClick={resolve}
                className="mt-3 w-full rounded border border-accent bg-accent/10 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20"
              >
                Resolve market ({market.asset} = {formatUsd(markPrice)})
              </button>
            )}
            {msg && (
              <p className={`mt-3 text-xs ${msg.ok ? "text-up" : "text-down"}`}>{msg.text}</p>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              LMSR pricing: cost is exact (cost-function difference), shown before
              you trade. Selling returns the market&apos;s bid for your shares.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-panel2 p-4 text-xs text-muted">
            <div className="font-semibold uppercase text-slate-300">Pool state</div>
            <div className="mt-2 grid grid-cols-2 gap-2 font-mono">
              <div>qYES = {pool.qYes.toFixed(2)}</div>
              <div>qNO = {pool.qNo.toFixed(2)}</div>
              <div>b = {pool.b}</div>
              <div>
                Sell YES now ≈ {formatUsd(numShares > 0 ? payoutForSellingYes(pool, Math.min(numShares, pool.qYes)) : 0)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
