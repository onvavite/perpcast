import Link from "next/link";
import {
  IconMarkets,
  IconPerps,
  IconHedge,
  IconPortfolio,
  IconCreate,
  IconRules,
  IconArrowUpRight,
} from "@/components/icons";

const FEATURES = [
  {
    Icon: IconMarkets,
    title: "LMSR prediction markets",
    body: "Six seeded markets on SOL/BTC/ETH price events. Prices are set by a logarithmic market scoring rule — every trade moves the implied probability.",
    href: "/markets/",
    cta: "Browse markets",
  },
  {
    Icon: IconPerps,
    title: "Perps paper terminal",
    body: "Long or short SOL, BTC and ETH with up to 20x isolated margin, live mark price, liquidation price and realized/unrealized PnL.",
    href: "/perps/",
    cta: "Open perps",
  },
  {
    Icon: IconHedge,
    title: "One-click hedge panel",
    body: "Every prediction position gets an equivalent perp hedge suggestion — direction, size and leverage — computed from the live price.",
    href: "/markets/",
    cta: "See hedging",
  },
  {
    Icon: IconPortfolio,
    title: "$10,000 paper USDC",
    body: "One shared paper balance across markets and perps, persisted in your browser. Full portfolio and trade history included.",
    href: "/portfolio/",
    cta: "View portfolio",
  },
  {
    Icon: IconCreate,
    title: "Create your own markets",
    body: "Launch custom YES/NO price events with your own strike and expiry. Stored locally, resolved by the same deterministic rules.",
    href: "/create/",
    cta: "Create a market",
  },
  {
    Icon: IconRules,
    title: "Deterministic resolution",
    body: "Markets resolve against the live oracle price at expiry vs the strike. Simple, transparent, explained on the rules page.",
    href: "/rules/",
    cta: "Read the rules",
  },
];

export default function Home() {
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="hero-enter overflow-hidden rounded-2xl border border-border bg-panel px-6 py-12 text-center sm:px-12 sm:py-14">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-accent">
          Solana Foundation Hackathon · Perps &amp; Prediction Markets
        </p>
        <h1 className="mx-auto max-w-3xl font-display text-[clamp(2.5rem,6vw,3.75rem)] font-bold leading-[1.05] tracking-[-0.02em] text-white">
          Predict the future.
          <br />
          <span className="text-accent">Hedge it instantly.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          PerpCast is a paper-trading terminal that combines LMSR prediction
          markets with leveraged perpetuals on SOL, BTC and ETH — so you can
          take a view and hedge it in one place. $10,000 of paper USDC, live
          prices, zero real money.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/markets/" className="btn-primary px-6 py-3">
            Open the terminal
            <IconArrowUpRight size={16} />
          </Link>
          <Link href="/perps/" className="btn-ghost px-6 py-3">
            Trade perps
          </Link>
          <Link
            href="/rules/"
            className="rounded-lg px-6 py-3 text-sm font-semibold text-muted transition hover:text-slate-200"
          >
            How resolution works
          </Link>
        </div>
        <img
          src="/perpcast/hero-illustration.svg"
          alt=""
          aria-hidden="true"
          width={1200}
          height={640}
          className="mx-auto mt-10 w-full max-w-4xl rounded-2xl border border-border"
        />
      </section>

      {/* Feature grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ Icon, title, body, href, cta }) => (
          <Link
            key={title}
            href={href}
            className="card card-hover group p-5"
          >
            <span className="flex items-center gap-2 text-accent">
              <Icon size={20} />
              <h3 className="font-display font-semibold text-white group-hover:text-accent">
                {title}
              </h3>
            </span>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{body}</p>
            <span className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-accent">
              {cta} <IconArrowUpRight size={12} />
            </span>
          </Link>
        ))}
      </section>

      {/* How it fits together */}
      <section className="card p-6">
        <h2 className="font-display text-xl font-bold text-white">Why prediction + perps?</h2>
        <div className="mt-4 grid gap-6 text-sm leading-relaxed text-muted md:grid-cols-3">
          <p>
            <span className="font-semibold text-slate-200">Binary payoffs are convex.</span>{" "}
            A YES share pays $1 if SOL closes above your strike and $0
            otherwise — great upside, but you can&apos;t easily offset the
            delta with the share itself.
          </p>
          <p>
            <span className="font-semibold text-slate-200">Perps give you the hedge.</span>{" "}
            Shorting the equivalent notional of SOL neutralizes the directional
            risk while keeping the convex payout if the event resolves your way.
          </p>
          <p>
            <span className="font-semibold text-slate-200">PerpCast wires both.</span>{" "}
            Trade the event, see the suggested hedge on the same screen, and
            execute it on the perps terminal — all against one paper balance.
          </p>
        </div>
      </section>
    </div>
  );
}
