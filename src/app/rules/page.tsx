export default function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-xl border border-border bg-panel p-6">
        <h1 className="font-display text-2xl font-bold text-white">Resolution rules</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          PerpCast is deterministic by design. Every market resolves the same
          way, every time, with no discretion.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-panel p-6">
        <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold text-white"><span className="font-mono text-sm font-bold text-accent">01</span>What a market is</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Each prediction market is a binary YES/NO event on a crypto price:
          &ldquo;Will <em>{"{asset}"}</em> close above <em>{"{strike}"}</em> at{" "}
          <em>{"{expiry}"}</em>?&rdquo; YES and NO shares each pay exactly $1.00
          if that outcome occurs and $0.00 otherwise. Shares trade against an
          LMSR (logarithmic market scoring rule) pool, so prices are the
          market&apos;s implied probability and every trade moves them.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-panel p-6">
        <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold text-white"><span className="font-mono text-sm font-bold text-accent">02</span>The oracle price</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The underlying price comes from the same live feed used everywhere in
          the app: CoinGecko&apos;s public price API, with Binance public REST as
          a fallback, refreshing every 30 seconds. The header ticker shows a{" "}
          <span className="font-mono text-warn">LAST KNOWN</span> badge when
          feeds are unreachable and last-known prices are being shown
          (dimmed, with the time of the last update). When no price was ever
          received, the ticker shows \u2014 and trading is paused.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-panel p-6">
        <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold text-white"><span className="font-mono text-sm font-bold text-accent">03</span>Resolution</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            <span className="font-semibold text-slate-200">Winner:</span> at the
            market&apos;s expiry timestamp, we read the oracle price of the
            underlying asset. If the price is <em>strictly greater</em> than the
            strike, YES wins; otherwise (equal or below) NO wins.
          </p>
          <p>
            <span className="font-semibold text-slate-200">Payout:</span> each
            winning share redeems for $1.00 USDC (paper). Losing shares pay $0.
            Resolution is manual in the UI — open an expired market and press
            &ldquo;Resolve market&rdquo; — which reads the current oracle price
            as the expiry price. In the on-chain roadmap this step is replaced
            by a signed price attestation.
          </p>
          <p>
            <span className="font-semibold text-slate-200">Edge cases:</span>{" "}
            equality resolves NO (the condition is strictly above); markets
            created by users follow identical rules; custom markets store their
            parameters in your browser only.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-panel p-6">
        <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold text-white"><span className="font-mono text-sm font-bold text-accent">04</span>LMSR pricing (prediction markets)</h2>
        <p className="mt-2 font-mono text-xs leading-relaxed text-slate-300">
          C(q) = b · ln(e^(qYes/b) + e^(qNo/b))
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Buying shares costs the cost-function difference; selling pays the
          reverse difference. Prices are softmax derivatives that always sum to
          1. The liquidity parameter b controls depth: a larger b means a given
          trade moves prices less.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-panel p-6">
        <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold text-white"><span className="font-mono text-sm font-bold text-accent">05</span>Perpetuals</h2>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
          <p>
            Linear USDC-margined perpetuals on SOL, BTC and ETH with isolated
            margin and leverage from 1x to 20x. PnL is{" "}
            <span className="font-mono">(mark − entry) × size × direction</span>.
            Liquidation uses a maintenance-margin buffer:
          </p>
          <ul className="list-inside list-disc space-y-1 font-mono text-xs text-slate-300">
            <li>long:  liq = entry × (1 − 1/leverage + 0.005)</li>
            <li>short: liq = entry × (1 + 1/leverage − 0.005)</li>
          </ul>
          <p>
            Positions are checked against mark price on every 30s price tick and
            liquidated automatically if crossed. Funding rates are omitted in
            this demo.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-panel p-6">
        <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold text-white"><span className="font-mono text-sm font-bold text-accent">06</span>Paper money</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          You start with 10,000 paper USDC shared across prediction markets and
          perp margin. Everything — balance, positions, market pool state,
          custom markets, trade history — lives in your browser&apos;s
          localStorage. There are no wallets, no signatures, no transactions,
          and no real funds anywhere in this app.
        </p>
      </section>
    </div>
  );
}
