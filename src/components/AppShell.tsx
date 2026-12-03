"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/useAppState";
import { usePrices } from "@/lib/usePrices";
import { AssetSymbol } from "@/lib/markets";
import { priceOf } from "@/lib/usePrices";
import { formatUsd } from "@/lib/markets";

const NAV = [
  { href: "/markets/", label: "Markets" },
  { href: "/perps/", label: "Perps" },
  { href: "/portfolio/", label: "Portfolio" },
  { href: "/create/", label: "Create" },
  { href: "/rules/", label: "Rules" },
];

function Ticker() {
  const { quotes, stale, source } = usePrices();
  const syms: AssetSymbol[] = ["SOL", "BTC", "ETH"];
  return (
    <div className="flex items-center gap-4 overflow-x-auto text-xs font-mono">
      {syms.map((s) => (
        <span key={s} className="whitespace-nowrap">
          <span className="text-muted">{s}</span>{" "}
          <span className="text-slate-100">{formatUsd(priceOf(quotes, s))}</span>
        </span>
      ))}
      {source !== "live" && (
        <span
          className="whitespace-nowrap rounded border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 text-yellow-400"
          title="Price feeds unreachable — showing last known or fallback values"
        >
          {stale ? "STALE" : "OFFLINE"}
        </span>
      )}
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, hydrated } = useAppState();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-panel/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-white">
              Perp<span className="text-accent">Cast</span>
            </span>
            <span className="rounded border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[10px] font-mono uppercase text-accent">
              Paper
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {NAV.map((n) => {
              const active = pathname.startsWith(n.href.replace(/\/$/, "")) ||
                (n.href === "/markets/" && pathname === "/");
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`rounded px-3 py-1.5 transition-colors ${
                    active
                      ? "bg-panel2 text-white"
                      : "text-muted hover:text-slate-200"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Ticker />
            <div className="font-mono text-sm">
              <span className="text-muted">BAL </span>
              <span className="text-up">
                {hydrated ? formatUsd(state.balance) : "—"}
              </span>
            </div>
          </div>
        </div>
      </header>
      <main className="term-grid mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {children}
      </main>
      <footer className="border-t border-border py-4 text-center text-xs text-muted">
        PerpCast is a paper-trading demo. No real funds, no wallets, no transactions.
        Built for the Solana Foundation Perps &amp; Prediction Markets hackathon.
      </footer>
    </div>
  );
}
