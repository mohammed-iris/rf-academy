import { describe, expect, it } from "vitest";
import { arrayFactor, detectChance, dopplerHz, faceFieldVm, fieldAt, halfChanceRangeM, horizonKm, echoW, makeArray, noiseW, pattern, snr, snrFor } from "../src/radar";

const db = (x: number) => 10 * Math.log10(x);
const a = makeArray(32, 10);

describe("array", () => {
  it("32 x 32 at half-wave spacing: 35.1 dBi, 10.24 kW, 3.2° beam", () => {
    expect(db(a.gain)).toBeCloseTo(35.07, 1);
    expect(a.txW).toBeCloseTo(10240, 6);
    expect((a.beamU * 180) / Math.PI).toBeCloseTo(3.17, 1);
  });
  it("is half power at half the beamwidth, and the first side lobe is 13.2 dB down", () => {
    expect(db(arrayFactor(a, a.beamU / 2))).toBeCloseTo(-3, 1);
    let peak = 0; for (let d = 2 / 32; d < 4 / 32; d += 1e-4) peak = Math.max(peak, arrayFactor(a, d));
    expect(db(peak)).toBeCloseTo(-13.2, 0);
  });
  it("taper lowers the side lobes and costs gain", () => {
    const t = makeArray(32, 10, true); let peak = 0;
    for (let d = 3.2 / 32; d < 1; d += 1e-4) peak = Math.max(peak, arrayFactor(t, d));
    expect(db(peak)).toBeLessThan(-20); expect(t.gain).toBeLessThan(a.gain);
  });
  it("steered 60° off the face, the gain halves", () => { const u = Math.sin(Math.PI / 3); expect(pattern(a, u, 0, [u, 0])).toBeCloseTo(0.5, 6); });
});

describe("detection", () => {
  it("noise is -124 dBm, and SNR is echo over noise times the pulses added", () => {
    expect(db(noiseW()) + 30).toBeCloseTo(-124, 0);
    expect(snr(a, a.gain, 5, 16, 80e3)).toBeCloseTo((16 * echoW(a, a.gain, 5, 80e3)) / noiseW(), 9);
  });
  it("follows 1 / R⁴ and reaches a 50% chance on 5 m² near 106 km", () => {
    expect(snr(a, a.gain, 5, 16, 50e3) / snr(a, a.gain, 5, 16, 100e3)).toBeCloseTo(16, 6);
    const r = halfChanceRangeM(a, 5); expect(r / 1e3).toBeCloseTo(106, 0);
    expect(detectChance(snr(a, a.gain, 5, 16, r))).toBeCloseTo(0.5, 6);
  });
  it("a 500 times smaller target cuts range by the fourth root, 4.73", () => expect(halfChanceRangeM(a, 5) / halfChanceRangeM(a, 0.01)).toBeCloseTo(4.73, 2));
  it("half the width costs 2.83 times the range (power x gain² = n⁶)", () => expect(halfChanceRangeM(a, 5) / halfChanceRangeM(makeArray(16, 10), 5)).toBeCloseTo(2.83, 2));
  it("Swerling 1 at Pfa 1e-6 needs 12.8 dB for 50%", () => expect(db(snrFor(0.5))).toBeCloseTo(12.8, 1));
  it("horizon 60 km for a jet at 100 m; 300 m/s gives 20 kHz Doppler", () => { expect(horizonKm(20, 100)).toBeCloseTo(59.6, 1); expect(dopplerHz(300) / 1e3).toBeCloseTo(20, 1); });
});

describe("near the face", () => {
  const amp = (p: [number, number]) => Math.hypot(...p);
  it("10 W per 1.5 cm cell is about 5.8 kV/m", () => expect(faceFieldVm(10) / 1e3).toBeCloseTo(5.8, 1));
  it("adds up along the steered direction and not on the other side", () => {
    const u = 0.5, z = Math.sqrt(1 - u * u), at = (s: number) => amp(fieldAt(a, s * u * 25, 0, z * 25, [u, 0]));
    expect(at(1)).toBeGreaterThan(0.6); expect(at(-1)).toBeLessThan(0.2);
  });
  it("straight ahead it is close to a plane wave of amplitude 1", () => { const m = amp(fieldAt(a, 0, 0, 4, [0, 0])); expect(m).toBeGreaterThan(0.75); expect(m).toBeLessThan(1.3); });
});
