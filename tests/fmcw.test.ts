import { describe, expect, it } from "vitest";
import html from "../experiments/fmcw-radar.html?raw";

// The page is standalone, so its own maths is taken from between the marks and run here.
const maths = html.match(/\/\* maths[^]*?\*\/([^]*?)\/\* end maths \*\//)![1];
type Targets = [range: number, strength: number][];
const { beatOf, delayOf, extraCycles, spectrumAt } = new Function(`const C=299792458,P=2*Math.PI,F0=10.25e9,K=2.5e11,T=1e-3;${maths};return{beatOf,delayOf,extraCycles,spectrumAt}`)() as {
  beatOf(r: number): number; delayOf(r: number): number; extraCycles(gap: number): number; spectrumAt(r: number, t: Targets): number };
/** Ranges of the peaks above 35% of the highest, in a 12 m window. */
const peaks = (t: Targets, centre: number) => {
  const r = Array.from({ length: 601 }, (_, i) => centre - 6 + i / 50), v = r.map((x) => spectrumAt(x, t)), top = Math.max(...v);
  return r.filter((_, i) => i && i < 600 && v[i] > v[i - 1] && v[i] >= v[i + 1] && v[i] > 0.35 * top);
};

describe("FMCW radar page", () => {
  it("turns 10.5 km into a 70 µs delay and a 17.5 MHz beat", () => { expect(delayOf(10500) * 1e6).toBeCloseTo(70.05, 2); expect(beatOf(10500) / 1e6).toBeCloseTo(17.512, 3); });
  it("adds one beat cycle a sweep for every c / 2B, 0.6 m at 250 MHz", () => { expect(extraCycles(299792458 / 5e8)).toBeCloseTo(1, 9); expect(extraCycles(1)).toBeCloseTo(1.668, 3); });
  it("matches the sum of the sampled beat", () => {
    const N = 65536, t: Targets = [[10500, 1], [10499, 0.6]];
    for (const R of [10499, 10499.6, 10500, 10502]) {
      let re = 0, im = 0;
      for (let i = 0; i < N; i++) for (const [r, m] of t) { const x = ((i + 0.5) / N) * 1e-3, d = delayOf(r); if (x < d) continue; const p = 2 * Math.PI * (((10.25e9 * d - 1.25e11 * d * d) % 1) + (beatOf(r) - beatOf(R)) * x); re += m * Math.cos(p); im += m * Math.sin(p); }
      expect(spectrumAt(R, t)).toBeCloseTo(Math.hypot(re, im) / N, 3);
    }
  });
  it("separates targets 1 m apart and merges them at 0.3 m", () => { expect(peaks([[10500, 1], [10499, 0.6]], 10499.5)).toHaveLength(2); expect(peaks([[10500, 1], [10499.7, 0.6]], 10500)).toHaveLength(1); });
});
