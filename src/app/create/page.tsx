"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AssetSymbol, formatUsd } from "@/lib/markets";
import { INITIAL_STATE as LMSR_INIT } from "@/lib/lmsr";
import { useAppState } from "@/lib/useAppState";
import { ProbabilityBar } from "@/components/ui";
import { IconCreate, IconClock } from "@/components/icons";

const ASSETS: AssetSymbol[] = ["SOL", "BTC", "ETH"];

export default function CreateMarketPage() {
  const { update } = useAppState();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [asset, setAsset] = useState<AssetSymbol>("SOL");
  const [strike, setStrike] = useState("");
  const [expiry, setExpiry] = useState("");
  const [liq, setLiq] = useState("50");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const strikeNum = parseFloat(strike);
    const b = parseFloat(liq);
    const exp = new Date(expiry);

    if (!title.trim()) return setErr("Title is required");
    if (!Number.isFinite(strikeNum) || strikeNum <= 0) return setErr("Strike must be a positive number");
    if (isNaN(exp.getTime())) return setErr("Pick a valid expiry date");
    if (exp.getTime() <= Date.now()) return setErr("Expiry must be in the future");
    if (!Number.isFinite(b) || b <= 0) return setErr("Liquidity b must be positive");

    const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const market = {
      id,
      title: title.trim(),
      asset,
      strike: strikeNum,
      expiry: exp.toISOString(),
      state: { ...LMSR_INIT, b },
      createdAt: Date.now(),
      custom: true,
    };

    update((prev) => ({ ...prev, customMarkets: [...prev.customMarkets, market] }));
    router.push(`/markets/?m=${id}`);
  }

  const strikeNum = parseFloat(strike);
  const previewReady = title.trim() !== "" && Number.isFinite(strikeNum) && strikeNum > 0;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="rounded-xl border border-border bg-panel p-6">
        <h1 className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <IconCreate size={20} className="text-accent" />
          Create a prediction market
        </h1>
        <p className="mt-1 text-sm text-muted">
          Launch a custom YES/NO market on a crypto price event. It uses the same
          LMSR engine and resolution rules as the seeded markets, and is stored
          in your browser only.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="label block">
            Question / title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Will SOL close above $250 on Jan 15, 2027?"
              className="input mt-1"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="label block">
              Underlying asset
              <select
                value={asset}
                onChange={(e) => setAsset(e.target.value as AssetSymbol)}
                className="input mt-1"
              >
                {ASSETS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>
            <label className="label block">
              Strike price (USD)
              <input
                type="number"
                min="0"
                step="any"
                value={strike}
                onChange={(e) => setStrike(e.target.value)}
                placeholder={asset === "BTC" ? "120000" : asset === "ETH" ? "4500" : "200"}
                className="input mt-1 font-mono"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="label block">
              Expiry (date &amp; time)
              <input
                type="datetime-local"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="input mt-1 [color-scheme:dark]"
              />
            </label>
            <label className="label block">
              Liquidity b (LMSR)
              <input
                type="number"
                min="1"
                step="any"
                value={liq}
                onChange={(e) => setLiq(e.target.value)}
                className="input mt-1 font-mono"
              />
              <span className="mt-1 block text-[10px] text-muted">
                Higher = deeper market, less price impact. Default 50.
              </span>
            </label>
          </div>

          {err && <p className="text-sm text-down">{err}</p>}

          <button type="submit" className="btn-primary w-full">
            Create market
          </button>
        </form>
      </div>

      {/* Live preview — the market card as it will appear */}
      <div className="rounded-xl border border-border bg-panel p-5">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          Live preview
        </div>
        {previewReady ? (
          <div className="mt-3">
            <div className="flex items-center gap-2">
              <span className="rounded bg-panel2 px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                {asset}
              </span>
              <span className="rounded bg-panel2 px-2 py-0.5 font-mono text-xs text-muted">custom</span>
              {expiry && (
                <span className="flex items-center gap-1 font-mono text-xs text-muted">
                  <IconClock size={12} />
                  {new Date(expiry).toUTCString().slice(5, 16)}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm font-medium text-slate-100">{title.trim()}</p>
            <p className="mt-1 text-xs text-muted">
              Resolves YES if {asset} closes strictly above{" "}
              <span className="font-mono text-slate-200">{formatUsd(strikeNum)}</span> at expiry.
            </p>
            <div className="mt-3">
              <ProbabilityBar yes={0.5} />
              <p className="mt-1.5 text-[11px] text-muted">
                A fresh LMSR pool starts at 50/50 — the first trades move it.
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Fill in a question and a strike price to preview your market card.
          </p>
        )}
      </div>
    </div>
  );
}
