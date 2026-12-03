"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AssetSymbol } from "@/lib/markets";
import { INITIAL_STATE as LMSR_INIT } from "@/lib/lmsr";
import { useAppState } from "@/lib/useAppState";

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

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-xl border border-border bg-panel p-6">
        <h1 className="text-xl font-bold text-white">Create a prediction market</h1>
        <p className="mt-1 text-sm text-muted">
          Launch a custom YES/NO market on a crypto price event. It uses the same
          LMSR engine and resolution rules as the seeded markets, and is stored
          in your browser only.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-xs text-muted">
            Question / title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Will SOL close above $250 on Jan 15, 2027?"
              className="mt-1 w-full rounded border border-border bg-panel2 px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs text-muted">
              Underlying asset
              <select
                value={asset}
                onChange={(e) => setAsset(e.target.value as AssetSymbol)}
                className="mt-1 w-full rounded border border-border bg-panel2 px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
              >
                {ASSETS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs text-muted">
              Strike price (USD)
              <input
                type="number"
                min="0"
                step="any"
                value={strike}
                onChange={(e) => setStrike(e.target.value)}
                placeholder={asset === "BTC" ? "120000" : asset === "ETH" ? "4500" : "200"}
                className="mt-1 w-full rounded border border-border bg-panel2 px-3 py-2 font-mono text-sm text-white focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs text-muted">
              Expiry (date &amp; time)
              <input
                type="datetime-local"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="mt-1 w-full rounded border border-border bg-panel2 px-3 py-2 text-sm text-white focus:border-accent focus:outline-none [color-scheme:dark]"
              />
            </label>
            <label className="block text-xs text-muted">
              Liquidity b (LMSR)
              <input
                type="number"
                min="1"
                step="any"
                value={liq}
                onChange={(e) => setLiq(e.target.value)}
                className="mt-1 w-full rounded border border-border bg-panel2 px-3 py-2 font-mono text-sm text-white focus:border-accent focus:outline-none"
              />
              <span className="mt-1 block text-[10px] text-muted">
                Higher = deeper market, less price impact. Default 50.
              </span>
            </label>
          </div>

          {err && <p className="text-sm text-down">{err}</p>}

          <button
            type="submit"
            className="w-full rounded-lg bg-accent py-2.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            Create market
          </button>
        </form>
      </div>
    </div>
  );
}
