"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/useAppState";
import { usePrices, priceOf, priceStatus, type PriceStatus } from "@/lib/usePrices";
import { AssetSymbol } from "@/lib/markets";
import { formatUsd } from "@/lib/markets";
import { FeedBadge, PriceValue, Skeleton } from "@/components/ui";
import {
  IconMarkets,
  IconPerps,
  IconPortfolio,
  IconCreate,
  IconRules,
  IconWallet,
} from "@/components/icons";

const NAV = [
  { href: "/markets/", label: "Markets", Icon: IconMarkets },
  { href: "/perps/", label: "Perps", Icon: IconPerps },
  { href: "/portfolio/", label: "Portfolio", Icon: IconPortfolio },
  { href: "/create/", label: "Create", Icon: IconCreate },
  { href: "/rules/", label: "Rules", Icon: IconRules },
];

function Ticker() {
  const { quotes, stale, loading, source, lastUpdatedAt } = usePrices();
  const syms: AssetSymbol[] = ["SOL", "BTC", "ETH"];
  const global: PriceStatus = loading
    ? "loading"
    : source === "live"
      ? "live"
      : source === "degraded"
        ? "stale"
        : "offline";
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-4 overflow-x-auto font-mono text-xs">
        {syms.map((s) => (
          <span key={s} className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-muted">{s}</span>
            <PriceValue
              value={priceOf(quotes, s)}
              status={priceStatus({ quotes, stale, loading }, s)}
              digits={s === "BTC" ? 2 : 2}
              skeletonClassName="h-4 w-14"
            />
          </span>
        ))}
      </div>
      <FeedBadge status={global} lastUpdatedAt={lastUpdatedAt} compact />
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, hydrated } = useAppState();
  // Gate the balance on post-mount render: the server renders the skeleton
  // and the first client render must render the same, otherwise React
  // throws hydration error #418 (module-level `hydrated` is already true
  // on the client's first render, but false on the server).
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(60%_40%_at_50%_0%,rgba(79,124,255,0.09),transparent_70%)]"
      />
      <header className="sticky top-0 z-20 border-b border-border bg-panel/90 backdrop-blur">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="group flex items-center gap-2.5">
            <img
              src="/perpcast/logo-mark.svg"
              alt="PerpCast"
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg transition duration-200 group-hover:shadow-glow"
            />
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Perp<span className="text-accent">Cast</span>
            </span>
            <span className="rounded border border-accent/40 bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-accent">
              Paper
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm" aria-label="Primary">
            {NAV.map(({ href, label, Icon }) => {
              const active =
                pathname.startsWith(href.replace(/\/$/, "")) ||
                (href === "/markets/" && pathname === "/");
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors duration-150 ${
                    active
                      ? "bg-panel2 text-white shadow-[0_0_0_1px_rgba(79,124,255,0.35)]"
                      : "text-muted hover:text-slate-200"
                  }`}
                >
                  <Icon size={15} className={active ? "text-accent" : ""} />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Ticker />
            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-panel2 px-2.5 py-1.5 font-mono text-sm">
              <IconWallet size={14} className="text-muted" />
              <span className="text-xs text-muted">BAL</span>
              {mounted && hydrated ? (
                <span className="font-semibold text-up">{formatUsd(state.balance)}</span>
              ) : (
                <Skeleton className="h-4 w-16" />
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="term-grid relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {children}
      </main>
      <footer className="relative z-10 border-t border-border py-4 text-center text-xs text-muted">
        PerpCast is a paper-trading demo. No real funds, no wallets, no transactions.
        Built for the Solana Foundation Perps &amp; Prediction Markets hackathon.
      </footer>
    </div>
  );
}
