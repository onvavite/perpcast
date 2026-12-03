import { PerpPosition, Side } from "./perps";

/** Net prediction position in one outcome of one market. */
export interface PredictionPosition {
  id: string;
  marketId: string;
  side: "yes" | "no";
  shares: number;
  /** Total USDC paid for the remaining shares (for avg price / PnL display). */
  costBasis: number;
  openedAt: number;
  lastUpdatedAt: number;
}

export interface PerpTrade {
  id: string;
  symbol: string;
  side: Side;
  size: number;
  entryPrice: number;
  leverage: number;
  margin: number;
  openedAt: number;
}

export type HistoryEntry =
  | {
      id: string;
      ts: number;
      kind: "pred-buy" | "pred-sell";
      marketId: string;
      marketTitle: string;
      side: "yes" | "no";
      shares: number;
      price: number; // avg price per share
      total: number; // USDC paid (buy) or received (sell)
    }
  | {
      id: string;
      ts: number;
      kind: "perp-open";
      symbol: string;
      side: Side;
      size: number;
      price: number;
      leverage: number;
      margin: number;
    }
  | {
      id: string;
      ts: number;
      kind: "perp-close" | "perp-liquidate";
      symbol: string;
      side: Side;
      size: number;
      entryPrice: number;
      exitPrice: number;
      pnl: number;
      leverage: number;
    }
  | {
      id: string;
      ts: number;
      kind: "pred-resolve";
      marketId: string;
      marketTitle: string;
      outcome: "yes" | "no";
      shares: number;
      payout: number;
    };

export interface AppState {
  balance: number;
  predictionPositions: PredictionPosition[];
  perpPositions: PerpPosition[];
  history: HistoryEntry[];
  customMarkets: import("./markets").PredictionMarket[];
}

export const STARTING_BALANCE = 10_000;

const KEY = "perpcast:state:v1";

export function defaultState(): AppState {
  return {
    balance: STARTING_BALANCE,
    predictionPositions: [],
    perpPositions: [],
    history: [],
    customMarkets: [],
  };
}

export function loadState(): AppState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore quota errors */
  }
}
