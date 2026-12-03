# PerpCast

**Predict + Hedge in one terminal.**

PerpCast is a prediction-market + perpetuals **paper-trading** terminal for
Solana, built for the Solana Foundation *"Perps and Prediction Markets"*
hackathon. Trade binary price-event markets powered by an LMSR market maker,
hedge them with leveraged perps on SOL/BTC/ETH, all against a single
$10,000 paper USDC balance stored in your browser.

> Demo mode only: zero real money, zero wallets, zero transactions, no API
> keys, no paid services. Everything runs client-side as a static site.

## Features

- **Prediction markets (LMSR)** — 6 seeded markets on SOL/BTC/ETH price events
  with strikes and December 2026 expiries (e.g. *"Will SOL close above $200 on
  Dec 8, 2026?"*), plus user-created markets. Prices are implied probabilities
  from a logarithmic market scoring rule; every trade moves them.
- **Market detail page** — YES/NO prices, implied probability, live underlying
  spot vs strike, SVG depth chart, positions with mark-to-market PnL, and a
  trade box for buying/selling YES and NO shares.
- **Perps paper terminal** — long/short SOL, BTC, ETH with 1–20x isolated
  margin, mark price, liquidation price, automatic liquidation checks on every
  price tick, realized + unrealized PnL.
- **Hedge panel** — every prediction position gets an equivalent perp hedge
  suggestion (direction, size, leverage, notional) computed from the live
  price, linking straight to the perps terminal.
- **Portfolio** — paper balance, all positions, PnL breakdown, and full trade
  history (buys, sells, perp opens/closes/liquidations, resolutions).
- **Live prices** — CoinGecko public API (no key) with Binance REST fallback
  and last-known-value cache; 30s refresh; visible `STALE`/`OFFLINE` badge
  when feeds are unreachable.
- **Create markets** — custom YES/NO price events (title, asset, strike,
  expiry, liquidity b) persisted in localStorage.
- **Deterministic resolution** — markets resolve YES iff the oracle price at
  expiry is strictly above the strike. Fully explained on the Rules page.
- **`program/`** — documented Anchor program skeleton (accounts, instructions,
  IDL-style JSON, on-chain settlement roadmap). Not deployed: mainnet/devnet
  deployment needs real SOL, which is out of scope.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- `output: 'export'` static export → deploys free on GitHub Pages
- Vitest for unit tests · no backend, no database — state in localStorage
- No paid dependencies

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # vitest: LMSR + perps + trading-flow unit tests
npm run build    # static export → out/
npm run start    # serve the production build
```

Deploy: GitHub Pages serves the `gh-pages` branch (source: branch `gh-pages`,
root). A push to `main` does NOT deploy anything. After `npm run build`,
push the `out/` contents to `gh-pages` (via a worktree) with a `.nojekyll`
file at the root so `_next/` assets are served, then wait for the
`pages build and deployment` run to succeed. `out/` itself is gitignored
and must never be committed on `main`.

## Architecture

```
src/
  lib/
    lmsr.ts        pure LMSR math: cost C(q)=b·ln(Σe^(qᵢ/b)), softmax prices,
                   buy/sell cost deltas, depth curve, resolution
    perps.ts       pure perp math: margin, notional, uPnL/rPnL, liquidation
                   price (isolated, 0.5% maintenance buffer), hedge suggester
    trading.ts     state transitions: buy/sell prediction, open/close/liquidate
                   perp, resolve markets — all pure functions over AppState
    storage.ts     AppState shape + localStorage persistence
    useAppState.ts singleton store (useSyncExternalStore) shared by all pages
    prices.ts      CoinGecko → Binance → cache → static fallback chain
    usePrices.ts   30s refresh hook; feeds mark prices into the store
    markets.ts     seed markets, types, formatting
  components/      AppShell (nav, ticker, balance), MarketDetail, DepthChart
  app/             landing, /markets, /perps, /portfolio, /create, /rules
program/           Anchor skeleton: perpcast/src/lib.rs, IDL JSON, README
```

### Key design decisions

- **Pool state = outstanding shares.** Since the app is single-user, each
  market's LMSR `qYes`/`qNo` are derived from the trader's net positions —
  pool state can never drift from positions.
- **Exact costs.** Trades debit/credit the LMSR cost-function difference, not
  a spot-price approximation, so prices and PnL are always consistent.
- **Shared balance.** Prediction buys and perp margin draw from one paper
  USDC balance; closing a perp returns margin + realized PnL.
- **Auto-liquidation.** Every price tick runs `checkLiquidations` over open
  positions; crossings close at the liquidation price and log a
  `perp-liquidate` history entry.
- **Hedge math.** A YES share is a $1 binary claim on the underlying; the
  suggested hedge is the offsetting perp notional (`shares × price`) at the
  highest leverage whose margin fits the position's cost basis (capped 20x).

## Resolution rules (summary)

At expiry, the oracle price (CoinGecko→Binance feed) is compared to the
strike: **strictly above → YES wins, otherwise NO**. Each winning share redeems
$1.00. Manual "Resolve market" button on expired markets reads the live price
as the expiry price. Full rules: [`/rules`](src/app/rules/page.tsx) page and
README of `program/` for the on-chain path (Pyth/Switchboard oracle +
permissionless `resolve_market`/`redeem`).

## Roadmap

- [ ] Anchor program implementation (skeleton in `program/`): LMSR state as
      PDAs, USDC settlements via SPL token, oracle-based resolution
- [ ] Wallet connect (Phantom) for devnet paper-USDC settlement
- [ ] Order book / limit orders on top of the LMSR base layer
- [ ] Funding-rate model for perps; cross-margin accounts
- [ ] Price-history charts (CoinGecko OHLC) behind each market

## Hackathon context

Built for the Solana Foundation hackathon track *"Perps and Prediction
Markets"* (submissions close Dec 8, 2026). The thesis: prediction-market
convexity and perp delta-hedging are two halves of the same trade — PerpCast
puts them in one terminal so a view can be expressed and hedged atomically.
