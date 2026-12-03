"use client";

import { useMemo, useState } from "react";
import { AssetSymbol, formatUsd } from "@/lib/markets";
import { useAppState } from "@/lib/useAppState";
import { usePrices, priceOf, priceStatus } from "@/lib/usePrices";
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
import { PriceValue, FeedBadge, Badge } from "@/components/ui";
import { IconLong, IconShort } from "@/components/icons";

const SYMBOLS: AssetSymbol[] = ["SOL", "BTC", "ETH"];

export default function PerpsPage() {
  const { state, update } = useAppState();
  const { quotes, stale, loading, lastUpdatedAt } = usePrices();

  const [symbol, setSymbol] = useState<AssetSymbol>("SOL");
  const [side, setSide] = useState<Side>("long");
  const [size, setSize] = useState("1");
  const [leverage, setLeverage] = useState("5");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const markRaw = priceOf(quotes, symbol);
  const mark = markRaw ?? 0; // computation-only fallback; display always uses markRaw
  const markStatus = priceStatus({ quotes, stale, loading }, symbol);
  const feedDown = markRaw === null;
  const nSize = parseFloat(size) || 0;
  const lev = Math.min(MAX_LEVERAGE, Math.max(1, parseInt(leverage) || 1));
  const margin = nSize > 0 ? requiredMargin(nSize, mark, lev) : 0;
  const notional = nSize * mark;

  const totalUPnl = state.perpPositions.reduce((a, p) => {
    const m = priceOf(quotes, p.symbol as AssetSymbol) ?? 0;
    return a + unrealizedPnl(p, m);
  }, 0);
  const totalMargin = state.perpPositions.reduce((a, p) => a + p.margin, 0);

  function open() {
    if (feedDown) return;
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
    const m = priceOf(quotes, p.symbol as AssetSymbol) ?? 0;
    update((prev) => closePerp(prev, p.id, m).state);
  }

  const liqPreview = useMemo(() => {
    if (nSize <= 0 || feedDown) return null;
    return side === "long"
      ? mark * (1 - 1 / lev + 0.005)
      : mark * (1 + 1 / lev - 0.005);
  }, [mark, nSize, side, lev, feedDown]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Perps terminal</h1>
          <p className="mt-1 text-sm text-muted">
            Long or short SOL, BTC and ETH with up to 20x isolated margin. Paper only.
          </p>
        </div>
        <FeedBadge
          status={loading ? "loading" : markStatus === "live" ? "live" : markStatus}
          lastUpdatedAt={lastUpdatedAt}
        />
      </div>

      <img
        src="/perpcast/depth-illustration.svg"
        alt=""
        aria-hidden="true"
        width={800}
        height={360}
        className="h-36 w-full rounded-xl border border-border object-cover object-center"
      />

      {/* Ticker strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        {SYMBOLS.map((s) => {
          const p = priceOf(quotes, s);
          const pStatus = priceStatus({ quotes, stale, loading }, s);
          const positions = state.perpPositions.filter((x) => x.symbol === s);
          const upnl = positions.reduce((a, x) => a + unrealizedPnl(x, p ?? 0), 0);
          return (
            <button
              key={s}
              onClick={() => setSymbol(s)}
              className={`rounded-xl border p-4 text-left transition duration-150 ${
                symbol === s ? "border-accent bg-panel shadow-card-accent" : "border-border bg-panel hover:border-accent/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-white">{s}/USDT</span>
                <span className="font-mono text-sm">
                  <PriceValue value={p} status={pStatus} />
                </span>
              </div>
              <div className="mt-1 text-xs text-muted">
                {positions.length} open · uPnL{" "}
                <span className={`font-mono tabular-nums ${upnl >= 0 ? "text-up" : "text-down"}`}>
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
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-semibold transition duration-150 ${
                  side === s
                    ? s === "long"
                      ? "bg-up/15 text-up shadow-[0_0_0_1px_rgba(22,199,132,0.4)]"
                      : "bg-down/15 text-down shadow-[0_0_0_1px_rgba(234,57,67,0.4)]"
                    : "text-muted hover:text-slate-200"
                }`}
              >
                {s === "long" ? <IconLong size={15} /> : <IconShort size={15} />}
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
              className="input mt-1 font-mono"
            />
          </label>
          <label className="mt-3 block text-xs text-muted">
            Leverage: <span className="font-mono font-semibold text-accent">{lev}x</span>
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

          <div className="mt-4 space-y-1.5 rounded-lg border border-border bg-panel2 p-3 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Mark price</span>
              <PriceValue value={markRaw} status={markStatus} />
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Notional</span>
              <span className="tabular-nums">{feedDown ? "—" : formatUsd(notional)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Margin required</span>
              <span className="tabular-nums text-accent">{feedDown ? "—" : formatUsd(margin)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Est. liq price</span>
              <span className="tabular-nums text-down">{liqPreview ? formatUsd(liqPreview) : "—"}</span>
            </div>
          </div>

          <button
            onClick={open}
            disabled={feedDown || nSize <= 0 || margin > state.balance}
            className={`mt-4 w-full rounded-lg py-2.5 text-sm font-bold transition duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
              side === "long"
                ? "bg-up text-black hover:brightness-110"
                : "bg-down text-black hover:brightness-110"
            }`}
          >
            {feedDown
              ? "Price feed offline"
              : `${side === "long" ? "Open Long" : "Open Short"} ${symbol} · ${lev}x`}
          </button>
          {msg && (
            <p className={`mt-2 text-xs ${msg.ok ? "text-up" : "text-down"}`}>{msg.text}</p>
          )}
          {margin > state.balance && nSize > 0 && !feedDown && (
            <p className="mt-2 text-xs text-down">Insufficient balance for margin</p>
          )}
        </div>

        {/* Positions */}
        <div className="rounded-xl border border-border bg-panel lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <h2 className="font-display font-semibold text-white">Open positions</h2>
            <div className="font-mono text-xs text-muted">
              Margin in use {formatUsd(totalMargin)} · uPnL{" "}
              <span className={`tabular-nums ${totalUPnl >= 0 ? "text-up" : "text-down"}`}>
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
                  <tr className="border-b border-border text-left font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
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
                    const mRaw = priceOf(quotes, p.symbol as AssetSymbol);
                    const m = mRaw ?? 0;
                    const mStatus = priceStatus({ quotes, stale, loading }, p.symbol as AssetSymbol);
                    const upnl = unrealizedPnl(p, m);
                    const liq = liquidationPrice(p);
                    const liqHit = mRaw !== null && isLiquidated(p, m);
                    const liqDist =
                      mRaw === null
                        ? null
                        : p.side === "long"
                          ? ((m - liq) / m) * 100
                          : ((liq - m) / m) * 100;
                    const liqRisk = liqDist !== null && !liqHit && liqDist < 5;
                    const liqImminent = liqDist !== null && !liqHit && liqDist < 2;
                    return (
                      <tr
                        key={p.id}
                        className={`border-b border-border/60 ${liqImminent ? "bg-down/10" : liqRisk ? "bg-warn-soft" : ""}`}
                      >
                        <td className="px-5 py-2.5 font-mono font-semibold text-white">{p.symbol}</td>
                        <td className={`px-3 py-2.5 font-mono ${p.side === "long" ? "text-up" : "text-down"}`}>
                          {p.side.toUpperCase()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{p.size}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatUsd(p.entryPrice)}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          <PriceValue value={mRaw} status={mStatus} />
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{p.leverage}x</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatUsd(p.margin)}</td>
                        <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${liqHit ? "font-bold text-down" : "text-muted"}`}>
                          {formatUsd(liq)}
                        </td>
                        <td className={`px-3 py-2.5 text-right font-mono tabular-nums ${upnl >= 0 ? "text-up" : "text-down"}`}>
                          {upnl >= 0 ? "+" : ""}
                          {formatUsd(upnl)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {liqHit ? (
                            <span className="font-bold text-down">LIQUIDATED</span>
                          ) : liqDist === null ? (
                            <span className="text-muted">—</span>
                          ) : (
                            <span className="flex items-center justify-end gap-1.5">
                              {liqImminent ? (
                                <Badge variant="down">LIQ IMMINENT</Badge>
                              ) : liqRisk ? (
                                <Badge variant="warn">LIQ RISK</Badge>
                              ) : null}
                              <span className={liqRisk ? "text-warn" : "text-muted"}>
                                {liqDist.toFixed(1)}%
                              </span>
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            onClick={() => close(p)}
                            className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-down/50 hover:text-down"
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
