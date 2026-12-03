"use client";

import { useMemo, useState } from "react";
import { AssetSymbol, formatUsd } from "@/lib/markets";
import { useAppState } from "@/lib/useAppState";
import { usePrices, priceOf } from "@/lib/usePrices";
import {
  unrealizedPnl,
  liquidationPrice,
  isLiquidated,
  requiredMargin,
  MAX_LEVERAGE,
  Side,
  PerpPosition,
} from "@/lib/perps";
import { openPerp, closePerp } from "@/lib/trading";

const SYMBOLS: AssetSymbol[] = ["SOL", "BTC", "ETH"];

export default function PerpsPage() {
  const { state, update } = useAppState();
  const { quotes } = usePrices();

  const [symbol, setSymbol] = useState<AssetSymbol>("SOL");
  const [side, setSide] = useState<Side>("long");
  const [size, setSize] = useState("1");
  const [leverage, setLeverage] = useState("5");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const mark = priceOf(quotes, symbol);
  const nSize = parseFloat(size) || 0;
  const lev = Math.min(MAX_LEVERAGE, Math.max(1, parseInt(leverage) || 1));
  const margin = nSize > 0 ? requiredMargin(nSize, mark, lev) : 0;
  const notional = nSize * mark;

  const totalUPnl = state.perpPositions.reduce((a, p) => {
    const m = priceOf(quotes, p.symbol as AssetSymbol);
    return a + unrealizedPnl(p, m);
  }, 0);
  const totalMargin = state.perpPositions.reduce((a, p) => a + p.margin, 0);

  function open() {
    setMsg(null);
    let res: { ok: boolean; error?: string } = { ok: false };
    update((prev) => {
      const out = openPerp(prev, symbol, side, nSize, lev, mark);
      res = out.result;
      return out.state;
    });
    setMsg(res.ok ? { ok: true, text: `Opened ${side} ${nSize} ${symbol} @ ${lev}x` } : { ok: false, text: res.error ?? "Failed" });
  }

  function close(p: PerpPosition) {
    const m = priceOf(quotes, p.symbol as AssetSymbol);
    update((prev) => closePerp(prev, p.id, m).state);
  }

  const liqPreview = useMemo(() => {
    if (nSize <= 0) return null;
    return side === "long"
      ? mark * (1 - 1 / lev + 0.005)
      : mark * (1 + 1 / lev - 0.005);
  }, [mark, nSize, side, lev]);

  return (
    <div className="space-y-5">
      {/* Ticker strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        {SYMBOLS.map((s) => {
          const p = priceOf(quotes, s);
          const positions = state.perpPositions.filter((x) => x.symbol === s);
          const upnl = positions.reduce((a, x) => a + unrealizedPnl(x, p), 0);
          return (
            <button
              key={s}
              onClick={() => setSymbol(s)}
              className={`rounded-xl border p-4 text-left transition ${
                symbol === s ? "border-accent bg-accent/5" : "border-border bg-panel hover:border-accent/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-white">{s}/USDT</span>
                <span className="font-mono text-sm text-slate-100">{formatUsd(p)}</span>
              </div>
              <div className="mt-1 text-xs text-muted">
                {positions.length} open · uPnL{" "}
                <span className={upnl >= 0 ? "text-up" : "text-down"}>
                  {upnl >= 0 ? "+" : ""}
                  {formatUsd(upnl)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Order ticket */}
        <div className="rounded-xl border border-border bg-panel p-5">
          <div className="flex rounded-lg border border-border p-1">
            {(["long", "short"] as Side[]).map((s) => (
              <button
                key={s}
                onClick={() => setSide(s)}
                className={`flex-1 rounded-md py-1.5 text-sm font-semibold transition ${
                  side === s
                    ? s === "long"
                      ? "bg-up/90 text-black"
                      : "bg-down/90 text-black"
                    : "text-muted hover:text-slate-200"
                }`}
              >
                {s === "long" ? "Long" : "Short"} {symbol}
              </button>
            ))}
          </div>

          <label className="mt-4 block text-xs text-muted">
            Size ({symbol})
            <input
              type="number"
              min="0"
              step="any"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="mt-1 w-full rounded border border-border bg-panel2 px-3 py-2 font-mono text-sm text-white focus:border-accent focus:outline-none"
            />
          </label>
          <label className="mt-3 block text-xs text-muted">
            Leverage: <span className="font-mono text-accent">{lev}x</span>
            <input
              type="range"
              min="1"
              max={MAX_LEVERAGE}
              value={lev}
              onChange={(e) => setLeverage(e.target.value)}
              className="mt-1 w-full accent-accent"
            />
            <div className="flex justify-between font-mono text-[10px] text-muted">
              <span>1x</span>
              <span>20x</span>
            </div>
          </label>

          <div className="mt-4 space-y-1 rounded-lg border border-border bg-panel2 p-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Mark price</span>
              <span>{formatUsd(mark)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Notional</span>
              <span>{formatUsd(notional)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Margin required</span>
              <span className="text-accent">{formatUsd(margin)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Est. liq price</span>
              <span className="text-down">{liqPreview ? formatUsd(liqPreview) : "—"}</span>
            </div>
          </div>

          <button
            onClick={open}
            disabled={nSize <= 0 || margin > state.balance}
            className={`mt-4 w-full rounded-lg py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
              side === "long"
                ? "bg-up text-black hover:brightness-110"
                : "bg-down text-black hover:brightness-110"
            }`}
          >
            {side === "long" ? "Open Long" : "Open Short"} {symbol} · {lev}x
          </button>
          {msg && (
            <p className={`mt-2 text-xs ${msg.ok ? "text-up" : "text-down"}`}>{msg.text}</p>
          )}
          {margin > state.balance && nSize > 0 && (
            <p className="mt-2 text-xs text-down">Insufficient balance for margin</p>
          )}
        </div>

        {/* Positions */}
        <div className="rounded-xl border border-border bg-panel lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <h2 className="font-semibold text-white">Open positions</h2>
            <div className="font-mono text-xs text-muted">
              Margin in use {formatUsd(totalMargin)} · uPnL{" "}
              <span className={totalUPnl >= 0 ? "text-up" : "text-down"}>
                {totalUPnl >= 0 ? "+" : ""}
                {formatUsd(totalUPnl)}
              </span>
            </div>
          </div>
          {state.perpPositions.length === 0 ? (
            <p className="p-6 text-sm text-muted">
              No open positions. Pick a market above and open a long or short.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted">
                    <th className="px-5 py-2">Market</th>
                    <th className="px-3 py-2">Side</th>
                    <th className="px-3 py-2 text-right">Size</th>
                    <th className="px-3 py-2 text-right">Entry</th>
                    <th className="px-3 py-2 text-right">Mark</th>
                    <th className="px-3 py-2 text-right">Lev</th>
                    <th className="px-3 py-2 text-right">Margin</th>
                    <th className="px-3 py-2 text-right">Liq. price</th>
                    <th className="px-3 py-2 text-right">uPnL</th>
                    <th className="px-3 py-2 text-right">To liq.</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {state.perpPositions.map((p) => {
                    const m = priceOf(quotes, p.symbol as AssetSymbol);
                    const upnl = unrealizedPnl(p, m);
                    const liq = liquidationPrice(p);
                    const liqHit = isLiquidated(p, m);
                    const liqDist =
                      p.side === "long"
                        ? ((m - liq) / m) * 100
                        : ((liq - m) / m) * 100;
                    return (
                      <tr key={p.id} className="border-b border-border/60">
                        <td className="px-5 py-2.5 font-mono font-semibold text-white">{p.symbol}</td>
                        <td className={`px-3 py-2.5 font-mono ${p.side === "long" ? "text-up" : "text-down"}`}>
                          {p.side.toUpperCase()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">{p.size}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{formatUsd(p.entryPrice)}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{formatUsd(m)}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{p.leverage}x</td>
                        <td className="px-3 py-2.5 text-right font-mono">{formatUsd(p.margin)}</td>
                        <td className={`px-3 py-2.5 text-right font-mono ${liqHit ? "text-down font-bold" : "text-muted"}`}>
                          {formatUsd(liq)}
                        </td>
                        <td className={`px-3 py-2.5 text-right font-mono ${upnl >= 0 ? "text-up" : "text-down"}`}>
                          {upnl >= 0 ? "+" : ""}
                          {formatUsd(upnl)}
                        </td>
                        <td className={`px-3 py-2.5 text-right font-mono ${liqHit ? "text-down" : "text-muted"}`}>
                          {liqHit ? "LIQUIDATED" : `${liqDist.toFixed(1)}%`}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            onClick={() => close(p)}
                            className="rounded border border-border px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-accent hover:text-accent"
                          >
                            Close
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
