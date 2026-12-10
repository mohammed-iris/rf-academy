import { describe, expect, it } from "vitest";
import { SwitchOn, steady } from "../src/switchon";

describe("switch-on simulation", () => {
  it("a 73 Ω antenna on 50 Ω cable returns |Γ| = 23/123 ≈ 0.19 once settled", () => {
    expect(steady({ z0: 50 }).gamma).toBeCloseTo(23 / 123, 1);
  });
  it("on matched 73 Ω cable almost nothing comes back once settled", () => {
    expect(steady({ z0: 73 }).gamma).toBeLessThan(0.03);
  });
  it("an antenna that cannot radiate sends everything back", () => {
    expect(steady({ z0: 50, radiating: false }).gamma).toBeGreaterThan(0.97);
  });
  it("the first wave reaches the feed after cable length / (VF·c): 1.6 / 0.66 ≈ 2.4 cycles", () => {
    const s = new SwitchOn({ z0: 50 });
    let tArr = -1;
    for (let k = 0; k < 4 / s.dt && tArr < 0; k++) { s.step(); if (Math.abs(s.V[s.nC]) > 0.01) tArr = s.t; }
    expect(tArr).toBeGreaterThan(2.4); expect(tArr).toBeLessThan(2.8); // plus the soft start
  });
  it("at first the step at the feed bounces back Γ = (450 − 50)/(450 + 50) = 0.8 of the wave", () => {
    const s = new SwitchOn({ z0: 50 });
    expect(s.gammaJ).toBeCloseTo(0.8, 6);
  });
  it("the bounce and the leak add up to the wave going back", () => {
    const s = new SwitchOn({ z0: 50 }).run(12);
    expect(Math.abs(s.feed.bounce + s.feed.leak - s.feed.back)).toBeLessThan(0.05);
  });
});
