import { describe, it, expect } from "vitest";
import {
  PerpPosition,
  notional,
  unrealizedPnl,
  realizedPnl,
  liquidationPrice,
  requiredMargin,
  isLiquidated,
  suggestHedge,
  MAX_LEVERAGE,
} from "./perps";

const pos = (over: Partial<PerpPosition> = {}): PerpPosition => ({
  id: "p1",
  symbol: "SOL",
  side: "long",
  size: 10,
  entryPrice: 100,
  leverage: 5,
  margin: 200, // 10*100/5
  openedAt: 0,
  ...over,
});

describe("notional & margin", () => {
  it("notional = size * entry", () => {
    expect(notional(pos())).toBe(1000);
  });

  it("requiredMargin = notional / leverage", () => {
    expect(requiredMargin(10, 100, 5)).toBe(200);
    expect(requiredMargin(1, 50000, 10)).toBe(5000);
  });
});

describe("unrealizedPnl", () => {
  it("long profits when mark rises", () => {
    expect(unrealizedPnl(pos(), 110)).toBeCloseTo(100);
    expect(unrealizedPnl(pos(), 90)).toBeCloseTo(-100);
  });

  it("short profits when mark falls", () => {
    const s = pos({ side: "short" });
    expect(unrealizedPnl(s, 90)).toBeCloseTo(100);
    expect(unrealizedPnl(s, 110)).toBeCloseTo(-100);
  });
});

describe("realizedPnl", () => {
  it("matches pnl at exit price", () => {
    expect(realizedPnl(pos(), 120)).toBeCloseTo(200);
    expect(realizedPnl(pos({ side: "short" }), 80)).toBeCloseTo(200);
  });
});

describe("liquidationPrice", () => {
  it("long liq is below entry, short liq above", () => {
    const p = pos({ leverage: 10, entryPrice: 100 });
    const liq = liquidationPrice(p);
    expect(liq).toBeLessThan(100);
    // ~ entry*(1 - 1/10 + 0.005) = 90.5
    expect(liq).toBeCloseTo(90.5, 5);

    const s = pos({ side: "short", leverage: 10, entryPrice: 100 });
    const liqS = liquidationPrice(s);
    expect(liqS).toBeGreaterThan(100);
    expect(liqS).toBeCloseTo(109.5, 5);
  });

  it("higher leverage → liquidation closer to entry", () => {
    const lo = liquidationPrice(pos({ leverage: 2, entryPrice: 100 }));
    const hi = liquidationPrice(pos({ leverage: 20, entryPrice: 100 }));
    expect(hi).toBeGreaterThan(lo);
    expect(100 - lo).toBeGreaterThan(100 - hi);
  });

  it("1x leverage never liquidates for long (liq at ~0)", () => {
    const liq = liquidationPrice(pos({ leverage: 1, entryPrice: 100 }));
    expect(liq).toBeCloseTo(0.5, 5);
    expect(isLiquidated(pos({ leverage: 1, entryPrice: 100 }), 0.4)).toBe(true);
    expect(isLiquidated(pos({ leverage: 1, entryPrice: 100 }), 1)).toBe(false);
  });
});

describe("isLiquidated", () => {
  it("detects liquidation on adverse moves", () => {
    const p = pos({ leverage: 10, entryPrice: 100 }); // liq ≈ 90.5
    expect(isLiquidated(p, 90)).toBe(true);
    expect(isLiquidated(p, 91)).toBe(false);
  });
});

describe("suggestHedge", () => {
  it("YES position → short perp hedge", () => {
    const h = suggestHedge("yes", 50, 200)!;
    expect(h.side).toBe("short");
    expect(h.size).toBe(50);
    expect(h.notionalUsd).toBe(10000);
    expect(h.leverage).toBeLessThanOrEqual(MAX_LEVERAGE);
    expect(h.leverage).toBeGreaterThanOrEqual(1);
  });

  it("NO position → long perp hedge", () => {
    const h = suggestHedge("no", 10, 3000)!;
    expect(h.side).toBe("long");
  });

  it("returns null for zero shares or bad price", () => {
    expect(suggestHedge("yes", 0, 100)).toBeNull();
    expect(suggestHedge("yes", 5, 0)).toBeNull();
    expect(suggestHedge("yes", -3, 100)).toBeNull();
  });
});
