import { describe, it, expect } from "vitest";
import {
  buyPrediction,
  sellPrediction,
  resolveExpiredMarket,
  openPerp,
  closePerp,
  checkLiquidations,
  poolState,
  marketPrices,
} from "./trading";
import { defaultState, STARTING_BALANCE } from "./storage";
import { PredictionMarket } from "./markets";

const market = (over: Partial<PredictionMarket> = {}): PredictionMarket => ({
  id: "m1",
  title: "Test market",
  asset: "SOL",
  strike: 100,
  expiry: new Date(Date.now() + 86400_000).toISOString(),
  state: { qYes: 0, qNo: 0, b: 50 },
  createdAt: 0,
  ...over,
});

describe("prediction trading", () => {
  it("buy YES debits balance and creates a position", () => {
    const m = market();
    const { state, result } = buyPrediction(defaultState(), m, "yes", 10);
    expect(result.ok).toBe(true);
    expect(state.balance).toBeLessThan(STARTING_BALANCE);
    expect(state.predictionPositions).toHaveLength(1);
    expect(state.predictionPositions[0].shares).toBe(10);
    expect(state.history[0].kind).toBe("pred-buy");
  });

  it("pool state reflects outstanding shares", () => {
    let s = defaultState();
    const m = market();
    s = buyPrediction(s, m, "yes", 10).state;
    s = buyPrediction(s, m, "no", 4).state;
    const pool = poolState(m, s.predictionPositions);
    expect(pool.qYes).toBeCloseTo(10);
    expect(pool.qNo).toBeCloseTo(4);
    const p = marketPrices(m, s.predictionPositions);
    expect(p.yes).toBeGreaterThan(0.5);
  });

  it("rejects buys exceeding balance", () => {
    const poor = { ...defaultState(), balance: 0.001 };
    const { result } = buyPrediction(poor, market(), "yes", 10);
    expect(result.ok).toBe(false);
  });

  it("sell returns payout and reduces position", () => {
    const m = market();
    let s = buyPrediction(defaultState(), m, "yes", 10).state;
    const balAfterBuy = s.balance;
    s = sellPrediction(s, m, "yes", 4).state;
    expect(s.balance).toBeGreaterThan(balAfterBuy);
    expect(s.predictionPositions[0].shares).toBeCloseTo(6);
    expect(s.history[0].kind).toBe("pred-sell");
  });

  it("cannot sell more than held", () => {
    const m = market();
    const s = buyPrediction(defaultState(), m, "yes", 5).state;
    const { result } = sellPrediction(s, m, "yes", 6);
    expect(result.ok).toBe(false);
  });

  it("resolves expired market paying $1 per winning share", () => {
    const m = market({ strike: 100 });
    let s = buyPrediction(defaultState(), m, "yes", 10).state;
    const expired = { ...m, expiry: new Date(Date.now() - 1000).toISOString() };
    const before = s.balance;
    s = resolveExpiredMarket(s, expired, 150).state; // price above strike → YES wins
    expect(s.balance).toBeCloseTo(before + 10, 5);
    expect(s.predictionPositions).toHaveLength(0);
    expect(s.history[0].kind).toBe("pred-resolve");
  });

  it("losing side pays nothing on resolution", () => {
    const m = market();
    let s = buyPrediction(defaultState(), m, "no", 10).state;
    const expired = { ...m, expiry: new Date(Date.now() - 1000).toISOString() };
    const before = s.balance;
    s = resolveExpiredMarket(s, expired, 150).state; // YES wins, NO loses
    expect(s.balance).toBeCloseTo(before, 5);
  });
});

describe("perp trading", () => {
  it("open locks margin, close returns margin + pnl", () => {
    let s = defaultState();
    s = openPerp(s, "SOL", "long", 1, 10, 100).state; // margin = 10
    expect(s.balance).toBeCloseTo(STARTING_BALANCE - 10, 5);
    const pos = s.perpPositions[0];
    s = closePerp(s, pos.id, 110).state; // pnl = +10, margin 10 returned
    expect(s.balance).toBeCloseTo(STARTING_BALANCE + 10, 5);
    expect(s.perpPositions).toHaveLength(0);
    expect(s.history[0].kind).toBe("perp-close");
  });

  it("short profits when price falls", () => {
    let s = openPerp(defaultState(), "BTC", "short", 0.1, 5, 50000).state;
    const pos = s.perpPositions[0];
    s = closePerp(s, pos.id, 49000).state;
    const pnl = s.history[0];
    expect(pnl.kind).toBe("perp-close");
    if (pnl.kind === "perp-close") expect(pnl.pnl).toBeCloseTo(100, 5);
  });

  it("checkLiquidations closes positions past liq price", () => {
    let s = openPerp(defaultState(), "ETH", "long", 1, 10, 100).state;
    // liq ≈ 90.5; mark 90 should liquidate
    s = checkLiquidations(s, { ETH: 90 });
    expect(s.perpPositions).toHaveLength(0);
    expect(s.history[0].kind).toBe("perp-liquidate");
  });

  it("does not liquidate healthy positions", () => {
    let s = openPerp(defaultState(), "ETH", "long", 1, 10, 100).state;
    s = checkLiquidations(s, { ETH: 95 });
    expect(s.perpPositions).toHaveLength(1);
  });
});
