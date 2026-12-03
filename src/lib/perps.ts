/**
 * Perpetual futures paper-trading math: isolated margin, linear (USDC-margined)
 * contracts, no funding rate (documented simplification).
 *
 * Position size is denominated in base units (e.g. SOL). Notional = size * entry.
 * Margin posted = notional / leverage.
 *
 * Liquidation (isolated, no maintenance margin beyond a small buffer):
 *   long:  liq = entry * (1 - 1/leverage)
 *   short: liq = entry * (1 + 1/leverage)
 * This is the price at which losses consume the posted margin. We add a
 * MAINTENANCE_MARGIN_RATIO buffer so liquidation triggers slightly before
 * margin hits exactly zero, matching real venue behaviour.
 */

export type Side = "long" | "short";

export const MAX_LEVERAGE = 20;
export const MAINTENANCE_MARGIN_RATIO = 0.005; // 0.5%

export interface PerpPosition {
  id: string;
  symbol: string; // "SOL" | "BTC" | "ETH"
  side: Side;
  size: number; // base units
  entryPrice: number;
  leverage: number;
  margin: number; // USDC posted
  openedAt: number;
}

export function notional(position: Pick<PerpPosition, "size" | "entryPrice">): number {
  return position.size * position.entryPrice;
}

export function unrealizedPnl(position: PerpPosition, markPrice: number): number {
  const dir = position.side === "long" ? 1 : -1;
  return (markPrice - position.entryPrice) * position.size * dir;
}

export function liquidationPrice(position: PerpPosition): number {
  const { entryPrice: e, leverage: l, side } = position;
  if (side === "long") {
    return e * (1 - 1 / l + MAINTENANCE_MARGIN_RATIO);
  }
  return e * (1 + 1 / l - MAINTENANCE_MARGIN_RATIO);
}

/** Margin required to open `size` base units at `price` with `leverage`. */
export function requiredMargin(size: number, price: number, leverage: number): number {
  return (size * price) / leverage;
}

export function realizedPnl(position: PerpPosition, exitPrice: number): number {
  const dir = position.side === "long" ? 1 : -1;
  return (exitPrice - position.entryPrice) * position.size * dir;
}

/** Whether the position would be liquidated at the given mark price. */
export function isLiquidated(position: PerpPosition, markPrice: number): boolean {
  if (position.side === "long") return markPrice <= liquidationPrice(position);
  return markPrice >= liquidationPrice(position);
}

/**
 * Hedge suggestion: a binary prediction position (YES shares on an asset-price
 * event) is economically a long-delta claim on the underlying. To hedge it,
 * short the equivalent notional of the underlying perp.
 *
 * shares YES  -> short perp of size `shares` (each YES pays $1 if price > strike)
 * shares NO   -> long  perp of size `shares`
 * Leverage is capped so suggested margin stays <= position cost basis.
 */
export function suggestHedge(
  outcome: "yes" | "no",
  shares: number,
  underlyingPrice: number
): { side: Side; size: number; leverage: number; notionalUsd: number } | null {
  if (shares <= 0 || underlyingPrice <= 0) return null;
  const side: Side = outcome === "yes" ? "short" : "long";
  const size = shares; // 1 share ~= $1 payout ~= delta of ~1 unit of underlying at-the-money
  const notionalUsd = size * underlyingPrice;
  // Pick the highest leverage whose margin stays within ~the position's dollar
  // cost basis (shares * ~$1), capped at MAX_LEVERAGE.
  const leverage = Math.min(MAX_LEVERAGE, Math.max(1, Math.floor(notionalUsd / shares)));
  return { side, size, leverage, notionalUsd };
}
