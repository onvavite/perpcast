/**
 * LMSR (Logarithmic Market Scoring Rule) math for binary YES/NO markets.
 *
 * Cost function:  C(q) = b * ln( e^(qYes/b) + e^(qNo/b) )
 * Buying `s` shares of YES costs C(qYes+s, qNo) - C(qYes, qNo).
 * Selling `s` shares pays  C(qYes, qNo) - C(qYes-s, qNo).
 *
 * Outcome prices are the partial derivatives, which form a softmax:
 *   pYes = e^(qYes/b) / (e^(qYes/b) + e^(qNo/b))
 *   pNo  = 1 - pYes
 * so prices always sum to 1 and read as implied probabilities.
 *
 * All arithmetic uses the log-sum-exp trick to stay numerically stable for
 * large outstanding share counts.
 */

export interface LMSRState {
  qYes: number;
  qNo: number;
  /** Liquidity parameter b. Larger b = deeper market, smaller price impact. */
  b: number;
}

export const INITIAL_STATE: LMSRState = { qYes: 0, qNo: 0, b: 50 };

function logSumExp(a: number, c: number): number {
  const m = Math.max(a, c);
  return m + Math.log(Math.exp(a - m) + Math.exp(c - m));
}

export function cost(state: LMSRState): number {
  const { qYes, qNo, b } = state;
  return state.b * logSumExp(qYes / b, qNo / b);
}

export function prices(state: LMSRState): { yes: number; no: number } {
  const { qYes, qNo, b } = state;
  const a = qYes / b;
  const c = qNo / b;
  const m = Math.max(a, c);
  const denom = Math.exp(a - m) + Math.exp(c - m);
  const ey = Math.exp(a - m);
  const yes = ey / denom;
  return { yes, no: 1 - yes };
}

/** Cost (in USDC) to buy `shares` YES tokens from `state`. */
export function costToBuyYes(state: LMSRState, shares: number): number {
  if (shares <= 0) return 0;
  return cost({ ...state, qYes: state.qYes + shares }) - cost(state);
}

export function costToBuyNo(state: LMSRState, shares: number): number {
  if (shares <= 0) return 0;
  return cost({ ...state, qNo: state.qNo + shares }) - cost(state);
}

/** Payout (positive) for selling `shares` YES tokens back to the market. */
export function payoutForSellingYes(state: LMSRState, shares: number): number {
  if (shares <= 0) return 0;
  return cost(state) - cost({ ...state, qYes: state.qYes - shares });
}

export function payoutForSellingNo(state: LMSRState, shares: number): number {
  if (shares <= 0) return 0;
  return cost(state) - cost({ ...state, qNo: state.qNo - shares });
}

/** Average price per share when buying `shares` of the given outcome. */
export function avgBuyPrice(state: LMSRState, shares: number, side: "yes" | "no"): number {
  const c = side === "yes" ? costToBuyYes(state, shares) : costToBuyNo(state, shares);
  return shares > 0 ? c / shares : 0;
}

/**
 * Depth curve for an SVG chart: price of YES as a function of net YES
 * outstanding shares (qYes), holding qNo fixed. x range is symmetric around 0.
 */
export function depthCurve(state: LMSRState, points = 40, range = 200): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i <= points; i++) {
    const qYes = -range + (2 * range * i) / points;
    out.push({ x: qYes, y: prices({ ...state, qYes }).yes });
  }
  return out;
}

/** Resolve a binary market: YES wins iff finalPrice > strike (strictly above). */
export function resolveMarket(finalPrice: number, strike: number): "yes" | "no" {
  return finalPrice > strike ? "yes" : "no";
}

export function payoutForWinner(shares: number, won: boolean): number {
  return won ? shares : 0;
}
