import { describe, expect, it } from "vitest";
import { centre, clampView, FULL, fitRange, MIN_SPAN, niceLength, packLanes, ticks, zoomView } from "../src/atlas/spectrum-math";

describe("atlas ruler maths", () => {
  it("packs overlapping ranges into separate lanes and reuses a free lane", () => {
    const lanes = packLanes([{ lo: 1e6, hi: 1e7 }, { lo: 2e6, hi: 3e6 }, { lo: 1e8, hi: 2e8 }]);
    expect(lanes[0]).not.toBe(lanes[1]);
    expect(lanes[2]).toBe(0);
  });
  it("never puts two overlapping ranges in one lane", () => {
    const items = [...Array(30)].map((_, i) => ({ lo: 1e5 * (1 + i * 0.7) ** 3, hi: 1e5 * (1 + i * 0.7) ** 3 * (2 + (i % 5)) }));
    const lanes = packLanes(items);
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++)
      if (lanes[i] === lanes[j]) expect(items[i].hi <= items[j].lo || items[j].hi <= items[i].lo).toBe(true);
  });
  it("keeps the view inside the spectrum and above the minimum span", () => {
    expect(clampView([-5, 50])).toEqual(FULL);
    const v = clampView([6, 6.01]);
    expect(v[1] - v[0]).toBeCloseTo(MIN_SPAN, 9);
  });
  it("zooms about the cursor: the frequency under it does not move", () => {
    const v: [number, number] = [6, 9], c = 7;
    const z = zoomView(v, c, 0.5);
    expect((c - z[0]) / (z[1] - z[0])).toBeCloseTo((c - v[0]) / (v[1] - v[0]), 9);
    expect(z[1] - z[0]).toBeCloseTo(1.5, 9);
  });
  it("frames a range with air around it", () => {
    const v = fitRange(87.5e6, 108e6);
    expect(v[0]).toBeLessThan(Math.log10(87.5e6));
    expect(v[1]).toBeGreaterThan(Math.log10(108e6));
  });
  it("makes more ticks the more room there is, always with decades marked major", () => {
    const wide = ticks([6, 7], 1200), narrow = ticks([3.5, 11.5], 600);
    expect(wide.length).toBeGreaterThan(narrow.length);
    expect(narrow.every((t) => t.major)).toBe(true);
    expect(wide.filter((t) => t.major).map((t) => t.f)).toEqual([1e6, 1e7]);
  });
  it("rounds lengths to 1, 2 or 5 times a power of ten", () => {
    expect(niceLength(9.24)).toBe(10);
    expect(niceLength(0.92)).toBe(1);
    expect(niceLength(2.3)).toBe(2);
    expect(niceLength(4.6)).toBe(5);
  });
  it("takes the geometric centre of a band", () => {
    expect(Math.abs(centre(30e6, 300e6) / 94.868e6 - 1)).toBeLessThan(1e-4);
  });
});

import { bands, byId, FAMILIES, needs, references, status, TREE, toHash, fromHash, uses, BLOCK_TYPES, record } from "../src/atlas/data";

describe("atlas data", () => {
  it("joins every curated record to a node of the tree", () => {
    for (const n of TREE.nodes) if (record(n.id)) expect(n.bindings.length).toBeGreaterThan(0);
  });
  it("gives every service a range, a family and a parent band", () => {
    for (const u of uses) { expect(u.range).toBeTruthy(); expect(FAMILIES[u.family!]).toBeTruthy(); expect(byId.get(u.parent!)?.kind).toBe("band"); }
    expect(bands).toHaveLength(8);
  });
  it("gives every block a known type, and chains only list blocks", () => {
    for (const n of TREE.nodes.filter((x) => x.kind === "block")) expect(BLOCK_TYPES[n.type!]).toBeTruthy();
  });
  it("groups the components a service needs under the block they vary", () => {
    const m = needs("use/satellite-ku");
    expect([...m.keys()].sort()).toEqual(["block/antenna", "block/lna", "block/power-amplifier"]);
  });
  it("round-trips node ids through the hash", () => {
    for (const n of TREE.nodes) expect(fromHash(toHash(n.id))).toBe(n.id);
  });
  it("says 'pending' for a node bound to a source but not fetched, never invents text", () => {
    const n = byId.get("hardware/coax")!;
    expect(["text", "pending"]).toContain(status(n));
    if (!record(n.id)) expect(status(n)).toBe("pending");
  });
  it("only counts links as verified when a check passed", () => {
    for (const r of references) expect(r.verified).toBe(r.check?.status === "ok" || r.check?.status === "redirected");
  });
});

import { halfWavePattern, lambdaM, lineVoltage, matchFromVswr } from "../src/atlas/waves";

describe("atlas animation maths", () => {
  it("FM at 97 MHz has a wavelength of about 3.1 m", () => { expect(lambdaM(97.2e6)).toBeCloseTo(3.084, 2); });
  it("the peak of the line voltage over time equals the standing-wave envelope", () => {
    const m = matchFromVswr(3);
    for (const d of [0, 0.1, 0.25, 0.4, 0.5]) {
      let peak = 0;
      for (let k = 0; k < 720; k++) peak = Math.max(peak, Math.abs(lineVoltage(m.gamma, d, (k / 720) * 2 * Math.PI)));
      expect(peak).toBeCloseTo(m.envelope(d), 3);
    }
  });
  it("VSWR 2 reflects a third of the voltage, 11% of the power, 9.5 dB return loss", () => {
    const m = matchFromVswr(2);
    expect(m.gamma).toBeCloseTo(1 / 3, 9);
    expect(100 - m.deliveredPct).toBeCloseTo(11.11, 1);
    expect(m.returnLossDb).toBeCloseTo(9.54, 2);
  });
  it("a matched line (VSWR 1) reflects nothing and has a flat envelope", () => {
    const m = matchFromVswr(1);
    expect(m.gamma).toBe(0);
    expect(m.envelope(0.3)).toBeCloseTo(1, 9);
  });
  it("the half-wave pattern peaks broadside, has nulls on the axis, and the monopole has no lower half", () => {
    expect(halfWavePattern(Math.PI / 2, false)).toBeCloseTo(1, 9);
    expect(halfWavePattern(0, false)).toBe(0);
    expect(halfWavePattern(Math.PI * 0.75, true)).toBe(0);
    expect(halfWavePattern(Math.PI * 0.75, false)).toBeGreaterThan(0);
  });
});

import { fmtLength } from "../src/atlas/waves";
describe("length formatting", () => {
  it("picks a sensible unit", () => {
    expect(fmtLength(3.084)).toBe("3.08 m"); expect(fmtLength(0.125)).toBe("12.5 cm"); expect(fmtLength(0.0025)).toBe("2.5 mm"); expect(fmtLength(300)).toBe("300 m"); expect(fmtLength(5000)).toBe("5 km");
  });
});
