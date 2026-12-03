import { LMSRState, INITIAL_STATE } from "./lmsr";

export type AssetSymbol = "SOL" | "BTC" | "ETH";

export interface PredictionMarket {
  id: string;
  title: string;
  /** Asset whose live price resolves the market. */
  asset: AssetSymbol;
  /** Resolution condition: underlying price strictly above strike at expiry → YES. */
  strike: number;
  /** ISO timestamp of expiry. */
  expiry: string;
  /** Current LMSR pool state (persisted so prices evolve with trading). */
  state: LMSRState;
  createdAt: number;
  custom?: boolean;
}

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  // Pin time to 23:59 UTC so markets resolve at end of expiry day.
  d.setUTCHours(23, 59, 0, 0);
  return d.toISOString();
}

/** Seed markets: SOL/BTC/ETH price events expiring around the hackathon deadline (Dec 8, 2026). */
export function seedMarkets(): PredictionMarket[] {
  return [
    {
      id: "sol-above-200-dec8",
      title: "Will SOL close above $200 on Dec 8, 2026?",
      asset: "SOL",
      strike: 200,
      expiry: isoDaysFromNow(5),
      state: { ...INITIAL_STATE, b: 60 },
      createdAt: 0,
    },
    {
      id: "sol-above-180-dec15",
      title: "Will SOL close above $180 on Dec 15, 2026?",
      asset: "SOL",
      strike: 180,
      expiry: isoDaysFromNow(12),
      state: { ...INITIAL_STATE, b: 60 },
      createdAt: 0,
    },
    {
      id: "btc-above-120k-dec8",
      title: "Will BTC close above $120,000 on Dec 8, 2026?",
      asset: "BTC",
      strike: 120000,
      expiry: isoDaysFromNow(5),
      state: { ...INITIAL_STATE, b: 80 },
      createdAt: 0,
    },
    {
      id: "btc-above-100k-dec31",
      title: "Will BTC close above $100,000 on Dec 31, 2026?",
      asset: "BTC",
      strike: 100000,
      expiry: isoDaysFromNow(28),
      state: { ...INITIAL_STATE, b: 80 },
      createdAt: 0,
    },
    {
      id: "eth-above-4500-dec8",
      title: "Will ETH close above $4,500 on Dec 8, 2026?",
      asset: "ETH",
      strike: 4500,
      expiry: isoDaysFromNow(5),
      state: { ...INITIAL_STATE, b: 70 },
      createdAt: 0,
    },
    {
      id: "eth-above-3500-dec31",
      title: "Will ETH close above $3,500 on Dec 31, 2026?",
      asset: "ETH",
      strike: 3500,
      expiry: isoDaysFromNow(28),
      state: { ...INITIAL_STATE, b: 70 },
      createdAt: 0,
    },
  ];
}

export function isExpired(market: PredictionMarket, now = Date.now()): boolean {
  return new Date(market.expiry).getTime() <= now;
}

export function formatUsd(n: number, digits = 2): string {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPct(x: number): string {
  return `${(x * 100).toFixed(1)}%`;
}
