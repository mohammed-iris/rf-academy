import { describe, expect, it } from "vitest";
import { pieceSum, quarterWaveM, shortMonopole } from "../src/antenna";

describe("antenna", () => {
  it("quarter wave at 146 MHz is about 51 cm", () => expect(quarterWaveM(146)).toBeCloseTo(0.513, 3));
  it("10 cm duck at 146 MHz: about 0.94 ohm, 32% with 2 ohm loss", () => {
    const r = shortMonopole(146, 0.1, 2);
    expect(r.rrad).toBeCloseTo(0.94, 2);
    expect(r.eta).toBeCloseTo(0.32, 2);
    expect(r.valid).toBe(true);
  });
  it("flags lengths where the short-antenna formula no longer holds", () => expect(shortMonopole(446, 0.17, 2).valid).toBe(false));
  it("short antenna: sin pattern, zero along the axis", () => {
    expect(pieceSum(Math.PI / 2, 0.06, 2.05).amp).toBeCloseTo(1, 6);
    expect(pieceSum(Math.PI / 6, 0.06, 2.05).amp).toBeCloseTo(0.5, 2);
    expect(pieceSum(0, 0.06, 2.05).amp).toBe(0);
  });
  it("long antenna: pieces fall out of step off the broadside", () => expect(pieceSum(Math.PI / 6, 0.9, 0.58).amp).toBeLessThan(0.45));
});
