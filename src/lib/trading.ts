import {
  LMSRState,
  costToBuyYes,
  costToBuyNo,
  payoutForSellingYes,
  payoutForSellingNo,
  prices,
} from "./lmsr";
import { PerpPosition, realizedPnl, requiredMargin, liquidationPrice } from "./perps";
import { AppState, HistoryEntry, PredictionPosition } from "./storage";
import { PredictionMarket, AssetSymbol, isExpired } from "./markets";

export type TradeResult = { ok: true } | { ok: false; error: string };

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Outstanding YES/NO shares for a market = pool state (single-user app). */
export function poolState(market: PredictionMarket, positions: PredictionPosition[]): LMSRState {
  const qYes = positions
    .filter((p) => p.marketId === market.id && p.side === "yes")
    .reduce((a, p) => a + p.shares, 0);
  const qNo = positions
    .filter((p) => p.marketId === market.id && p.side === "no")
    .reduce((a, p) => a + p.shares, 0);
  return { qYes, qNo, b: market.state.b };
}

export function marketPrices(market: PredictionMarket, positions: PredictionPosition[]) {
  return prices(poolState(market, positions));
}

function heldPosition(
  positions: PredictionPosition[],
  marketId: string,
  side: "yes" | "no"
): PredictionPosition | undefined {
  return positions.find((p) => p.marketId === marketId && p.side === side);
}

function pushHistory(state: AppState, entry: HistoryEntry): HistoryEntry[] {
  return [entry, ...state.history].slice(0, 500);
}

export function buyPrediction(
  state: AppState,
  market: PredictionMarket,
  side: "yes" | "no",
  shares: number
): { state: AppState; result: TradeResult } {
  if (!Number.isFinite(shares) || shares <= 0) {
    return { state, result: { ok: false, error: "Shares must be positive" } };
  }
  if (isExpired(market)) {
    return { state, result: { ok: false, error: "Market has expired" } };
  }
  const pool = poolState(market, state.predictionPositions);
  const cost = side === "yes" ? costToBuyYes(pool, shares) : costToBuyNo(pool, shares);
  if (cost > state.balance + 1e-9) {
    return { state, result: { ok: false, error: "Insufficient paper balance" } };
  }

  const existing = heldPosition(state.predictionPositions, market.id, side);
  const predictionPositions = existing
    ? state.predictionPositions.map((p) =>
        p.id === existing.id
          ? {
              ...p,
              shares: p.shares + shares,
              costBasis: p.costBasis + cost,
              lastUpdatedAt: Date.now(),
            }
          : p
      )
    : [
        ...state.predictionPositions,
        {
          id: uid(),
          marketId: market.id,
          side,
          shares,
          costBasis: cost,
          openedAt: Date.now(),
          lastUpdatedAt: Date.now(),
        },
      ];

  const entry: HistoryEntry = {
    id: uid(),
    ts: Date.now(),
    kind: "pred-buy",
    marketId: market.id,
    marketTitle: market.title,
    side,
    shares,
    price: shares > 0 ? cost / shares : 0,
    total: cost,
  };

  return {
    state: {
      ...state,
      balance: state.balance - cost,
      predictionPositions,
      history: pushHistory(state, entry),
    },
    result: { ok: true },
  };
}

export function sellPrediction(
  state: AppState,
  market: PredictionMarket,
  side: "yes" | "no",
  shares: number
): { state: AppState; result: TradeResult } {
  const held = heldPosition(state.predictionPositions, market.id, side);
  if (!held || shares <= 0 || shares > held.shares + 1e-9) {
    return { state, result: { ok: false, error: "Not enough shares to sell" } };
  }
  const pool = poolState(market, state.predictionPositions);
  const payout =
    side === "yes"
      ? payoutForSellingYes(pool, shares)
      : payoutForSellingNo(pool, shares);

  const frac = shares / held.shares;
  const remaining = held.shares - shares;
  const predictionPositions =
    remaining <= 1e-9
      ? state.predictionPositions.filter((p) => p.id !== held.id)
      : state.predictionPositions.map((p) =>
          p.id === held.id
            ? {
                ...p,
                shares: remaining,
                costBasis: held.costBasis * (1 - frac),
                lastUpdatedAt: Date.now(),
              }
            : p
        );

  const entry: HistoryEntry = {
    id: uid(),
    ts: Date.now(),
    kind: "pred-sell",
    marketId: market.id,
    marketTitle: market.title,
    side,
    shares,
    price: shares > 0 ? payout / shares : 0,
    total: payout,
  };

  return {
    state: {
      ...state,
      balance: state.balance + payout,
      predictionPositions,
      history: pushHistory(state, entry),
    },
    result: { ok: true },
  };
}

/** Resolve an expired market: winning shares pay $1 each. */
export function resolveExpiredMarket(
  state: AppState,
  market: PredictionMarket,
  finalPrice: number
): { state: AppState; result: TradeResult } {
  if (!isExpired(market)) {
    return { state, result: { ok: false, error: "Market has not expired" } };
  }
  const winner: "yes" | "no" = finalPrice > market.strike ? "yes" : "no";
  const positions = state.predictionPositions.filter((p) => p.marketId === market.id);
  if (positions.length === 0) {
    return { state, result: { ok: false, error: "No positions in this market" } };
  }

  let payout = 0;
  const resolved: HistoryEntry[] = [];

  for (const p of positions) {
    if (p.side === winner) {
      payout += p.shares;
      resolved.push({
        id: uid(),
        ts: Date.now(),
        kind: "pred-resolve",
        marketId: market.id,
        marketTitle: market.title,
        outcome: winner,
        shares: p.shares,
        payout: p.shares,
      });
    } else {
      resolved.push({
        id: uid(),
        ts: Date.now(),
        kind: "pred-resolve",
        marketId: market.id,
        marketTitle: market.title,
        outcome: p.side,
        shares: p.shares,
        payout: 0,
      });
    }
  }

  const history = [...resolved.reverse(), ...state.history].slice(0, 500);
  const predictionPositions = state.predictionPositions.filter(
    (p) => p.marketId !== market.id
  );

  return {
    state: {
      ...state,
      balance: state.balance + payout,
      predictionPositions,
      history,
    },
    result: { ok: true },
  };
}

export function openPerp(
  state: AppState,
  symbol: AssetSymbol,
  side: "long" | "short",
  size: number,
  leverage: number,
  markPrice: number
): { state: AppState; result: TradeResult } {
  if (!Number.isFinite(size) || size <= 0) {
    return { state, result: { ok: false, error: "Size must be positive" } };
  }
  if (leverage < 1 || leverage > 20) {
    return { state, result: { ok: false, error: "Leverage must be 1-20x" } };
  }
  const margin = requiredMargin(size, markPrice, leverage);
  if (margin > state.balance + 1e-9) {
    return { state, result: { ok: false, error: "Insufficient margin balance" } };
  }

  const position: PerpPosition = {
    id: uid(),
    symbol,
    side,
    size,
    entryPrice: markPrice,
    leverage,
    margin,
    openedAt: Date.now(),
  };

  const entry: HistoryEntry = {
    id: uid(),
    ts: Date.now(),
    kind: "perp-open",
    symbol,
    side,
    size,
    price: markPrice,
    leverage,
    margin,
  };

  return {
    state: {
      ...state,
      balance: state.balance - margin,
      perpPositions: [...state.perpPositions, position],
      history: pushHistory(state, entry),
    },
    result: { ok: true },
  };
}

/** Close a perp position at `exitPrice`; returns realized pnl to balance. */
export function closePerp(
  state: AppState,
  positionId: string,
  exitPrice: number,
  liquidated = false
): { state: AppState; result: TradeResult } {
  const pos = state.perpPositions.find((p) => p.id === positionId);
  if (!pos) return { state, result: { ok: false, error: "Position not found" } };

  const pnl = realizedPnl(pos, exitPrice);
  const returned = pos.margin + pnl;

  const entry: HistoryEntry = {
    id: uid(),
    ts: Date.now(),
    kind: liquidated ? "perp-liquidate" : "perp-close",
    symbol: pos.symbol,
    side: pos.side,
    size: pos.size,
    entryPrice: pos.entryPrice,
    exitPrice,
    pnl,
    leverage: pos.leverage,
  };

  return {
    state: {
      ...state,
      balance: state.balance + returned,
      perpPositions: state.perpPositions.filter((p) => p.id !== positionId),
      history: pushHistory(state, entry),
    },
    result: { ok: true },
  };
}

/**
 * Check all open perp positions against current mark prices and liquidate any
 * that crossed their liquidation price. Returns updated state.
 */
export function checkLiquidations(
  state: AppState,
  marks: Partial<Record<AssetSymbol, number>>
): AppState {
  let next = state;
  for (const pos of state.perpPositions) {
    const mark = marks[pos.symbol as AssetSymbol];
    if (mark === undefined) continue;
    const liq = liquidationPrice(pos);
    const hit = pos.side === "long" ? mark <= liq : mark >= liq;
    if (hit) {
      next = closePerp(next, pos.id, liq, true).state;
    }
  }
  return next;
}
