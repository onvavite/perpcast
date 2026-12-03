import { describe, it, expect } from "vitest";
import {
  INITIAL_STATE,
  LMSRState,
  cost,
  prices,
  costToBuyYes,
  costToBuyNo,
  payoutForSellingYes,
  payoutForSellingNo,
  resolveMarket,
  depthCurve,
} from "./lmsr";

const fresh = (): LMSRState => ({ qYes: 0, qNo: 0, b: 50 });

describe("LMSR prices", () => {
  it("starts at 50/50 on an empty market", () => {
    const p = prices(fresh());
    expect(p.yes).toBeCloseTo(0.5, 10);
    expect(p.no).toBeCloseTo(0.5, 10);
    expect(p.yes + p.no).toBeCloseTo(1, 10);
  });

  it("prices always sum to 1", () => {
    const s = { qYes: 37, qNo: 12, b: 50 };
    const p = prices(s);
    expect(p.yes + p.no).toBeCloseTo(1, 10);
    expect(p.yes).toBeGreaterThan(0.5); // more YES outstanding → YES pricier
  });

  it("is symmetric: swapping YES/NO swaps prices", () => {
    const s = { qYes: 10, qNo: 40, b: 50 };
    const p = prices(s);
    const swapped = prices({ qYes: s.qNo, qNo: s.qYes, b: s.b });
    expect(p.yes).toBeCloseTo(swapped.no, 10);
  });
});

describe("LMSR cost", () => {
  it("cost is minimized at zero outstanding shares", () => {
    expect(cost(fresh())).toBeLessThan(cost({ qYes: 10, qNo: 0, b: 50 }));
    expect(cost(fresh())).toBeLessThan(cost({ qYes: 0, qNo: 10, b: 50 }));
  });

  it("buying shares costs a positive amount", () => {
    expect(costToBuyYes(fresh(), 10)).toBeGreaterThan(0);
    expect(costToBuyNo(fresh(), 10)).toBeGreaterThan(0);
  });

  it("first share of YES costs ~0.5 with b=50 (price is 50%)", () => {
    const c = costToBuyYes(fresh(), 1);
    expect(c).toBeGreaterThan(0.4);
    expect(c).toBeLessThan(0.6);
  });

  it("larger buys cost more per share (price impact)", () => {
    const s = fresh();
    const small = costToBuyYes(s, 10) / 10;
    const large = costToBuyYes(s, 100) / 100;
    expect(large).toBeGreaterThan(small);
  });

  it("buy then sell the same amount round-trips to ~zero (path independence)", () => {
    const s = fresh();
    const paid = costToBuyYes(s, 20);
    const after = { qYes: 20, qNo: 0, b: 50 };
    const back = payoutForSellingYes(after, 20);
    expect(back).toBeCloseTo(paid, 8);
  });

  it("selling pays out the exact cost of the equivalent buy (path independence)", () => {
    const s = { qYes: 20, qNo: 0, b: 50 };
    const payout = payoutForSellingYes(s, 5);
    const equivBuy = costToBuyYes({ qYes: 15, qNo: 0, b: 50 }, 5);
    expect(payout).toBeGreaterThan(0);
    expect(payout).toBeCloseTo(equivBuy, 10);
  });

  it("handles very large share counts without overflow", () => {
    const p = prices({ qYes: 100000, qNo: 0, b: 50 });
    expect(p.yes).toBeGreaterThan(0.99);
    expect(p.yes).toBeLessThanOrEqual(1);
  });
});

describe("depthCurve", () => {
  it("returns `points`+1 monotonic-ish points in [0,1]", () => {
    const pts = depthCurve(fresh(), 20, 100);
    expect(pts).toHaveLength(21);
    for (const pt of pts) {
      expect(pt.y).toBeGreaterThanOrEqual(0);
      expect(pt.y).toBeLessThanOrEqual(1);
    }
    // YES price should increase with YES outstanding shares
    expect(pts[pts.length - 1].y).toBeGreaterThan(pts[0].y);
  });
});

describe("resolveMarket", () => {
  it("YES wins iff price strictly above strike", () => {
    expect(resolveMarket(201, 200)).toBe("yes");
    expect(resolveMarket(200, 200)).toBe("no"); // strictly above
    expect(resolveMarket(199.99, 200)).toBe("no");
  });
});

describe("INITIAL_STATE", () => {
  it("is a valid starting state", () => {
    expect(INITIAL_STATE.b).toBeGreaterThan(0);
    expect(INITIAL_STATE.qYes).toBe(0);
    expect(INITIAL_STATE.qNo).toBe(0);
  });
});
