import { describe, expect, it } from "vitest";
import { fft, toneSpectrum } from "../src/fft";
import { RADAR, RANGE_BOX_KM, dopplerHz, dopplerSpectrum, foldHz, noiseW, pulseSpectrum, rangeDopplerMap, rangeProfile, sentSpectrum, separatedBy, shiftSpectrum } from "../src/radar";

const db = (x: number) => 10 * Math.log10(x);
/** Repeatable random numbers (mulberry32). */
const seeded = (a = 1) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mean = (runs: number, f: () => Float64Array) => { let s = 0, n = 0; for (let r = 0; r < runs; r++) for (const p of f()) { s += p; n++; } return s / n; };
const top = (p: Float64Array) => p.indexOf(Math.max(...p));

describe("fft", () => {
  it("matches the direct sum and keeps the energy", () => {
    const r = seeded(), n = 16, re = Float64Array.from({ length: n }, r), im = Float64Array.from({ length: n }, r), a = re.slice(), b = im.slice();
    fft(a, b);
    for (let k = 0; k < n; k++) {
      let x = 0, y = 0;
      for (let i = 0; i < n; i++) { const w = (-2 * Math.PI * k * i) / n; x += re[i] * Math.cos(w) - im[i] * Math.sin(w); y += re[i] * Math.sin(w) + im[i] * Math.cos(w); }
      expect(a[k]).toBeCloseTo(x, 10); expect(b[k]).toBeCloseTo(y, 10);
    }
    const e = (p: Float64Array, q: Float64Array) => p.reduce((s, v, i) => s + v * v + q[i] ** 2, 0);
    expect(e(a, b) / n).toBeCloseTo(e(re, im), 10);
  });
  it("a tone reads its own power at its own frequency", () => {
    const p = toneSpectrum({ tones: [{ w: 3, hz: 125 }], noiseW: 0, m: 64, fs: 1000 }, seeded());
    expect((top(p) / 256 - 0.5) * 1000).toBeCloseTo(125, 6); expect(Math.max(...p)).toBeCloseTo(3, 9);
  });
});

describe("radar spectra", () => {
  it("300 m/s gives a 20 kHz shift, folded near zero at 1,000 pulses a second", () => {
    expect(dopplerHz(300) / 1e3).toBeCloseTo(20, 1);
    expect(foldHz(20_300)).toBeCloseTo(300, 9); expect(foldHz(20_700)).toBeCloseTo(-300, 9);
    expect((top(dopplerSpectrum([{ w: noiseW() * 100, hz: 20_250, km: 60 }], 60, 64, seeded())) / 256 - 0.5) / RADAR.priS).toBeCloseTo(250, -1);
  });
  it("Doppler noise is 18 dB lower with 64 pulses; pulse noise is that of one pulse", () => {
    const r = seeded(7);
    expect(db(mean(300, () => dopplerSpectrum([], 60, 64, r)) / noiseW())).toBeCloseTo(-18.06, 0);
    expect(db(mean(60, () => pulseSpectrum([], 60, 16, r)) / noiseW())).toBeCloseTo(0, 0);
  });
  it("the fast pulse rate shows the true 20 kHz shift, with the same echo and noise levels", () => {
    const w = noiseW() * 1e4, p = shiftSpectrum([{ w, hz: 20_000, km: 60 }], 60, 64, seeded()), r = seeded(5);
    expect((top(p) / 4096 - 0.5) * 100).toBeCloseTo(20, 0); expect(db(Math.max(...p) / w)).toBeCloseTo(0, 0);
    expect(db(mean(40, () => shiftSpectrum([], 60, 64, r)) / noiseW())).toBeCloseTo(-18.06, 0);
  });
  it("the sent signal reads its full power at the carrier in every view: 10.24 kW is 70.1 dBm", () => {
    for (const v of ["shift", "doppler", "pulse"] as const) { const p = sentSpectrum(v, 10240, 16); expect(top(p)).toBe(p.length / 2); expect(db(p[p.length / 2]) + 30).toBeCloseTo(70.1, 1); }
    expect(db(sentSpectrum("pulse", 1, 1)[128 + 13])).toBeLessThan(-25); // 50 kHz away: the first gap in a 20 µs pulse's spectrum
  });
  it("a 20 µs pulse is empty 50 kHz either side of its centre and reads the echo power there", () => {
    const s = noiseW() * 1e6, p = pulseSpectrum([{ w: s, hz: 0, km: 60 }], 60, 1, seeded());
    expect(db(p[128] / s)).toBeCloseTo(0, 1);
    expect(db(Math.min(...p.slice(136, 146)) / s)).toBeLessThan(-30);
  });
});

describe("two targets", () => {
  const w = noiseW() * 1e4, at = (p: Float64Array, hz: number) => p[Math.round((hz * RADAR.priS + 0.5) * p.length)];
  it("a range box is 3 km deep", () => expect(RANGE_BOX_KM).toBeCloseTo(3, 2));
  it("same box, 5 m/s apart: two spikes 334 Hz apart", () => {
    const p = dopplerSpectrum([{ w, hz: 0, km: 60 }, { w, hz: dopplerHz(5), km: 60 }], 60, 64, seeded());
    expect(dopplerHz(5)).toBeCloseTo(334, -1);
    expect(db(at(p, 0) / w)).toBeCloseTo(0, 0); expect(db(at(p, dopplerHz(5)) / w)).toBeGreaterThan(-1); expect(db(at(p, 167) / w)).toBeLessThan(-15);
  });
  it("different boxes: each jet appears only in its own", () => {
    const m = rangeDopplerMap([{ w, hz: 100, km: 31.5 }, { w, hz: 100, km: 61.5 }], 120, 64, 128, seeded());
    expect(m.length).toBe(40);
    const strong = m.flatMap((p, i) => (Math.max(...p) > w / 10 ? [i] : []));
    expect(strong).toEqual([10, 20]);
  });
  it("the range profile has unit noise, reads the S/N at the echo, and splits echoes over a box apart", () => {
    const r = seeded(3); expect(mean(60, () => rangeProfile([], 800, 120, r))).toBeCloseTo(1, 1);
    const p = rangeProfile([{ s: 1e6, km: 50.025 }, { s: 1e6, km: 56.025 }], 800, 120, seeded());
    expect(db(p[333])).toBeCloseTo(60, 0); expect(db(p[373])).toBeCloseTo(60, 0); expect(db(p[353])).toBeLessThan(35);
  });
  it("says what separates two jets, and 15 m/s apart folds onto the same spot", () => {
    const b = 0.055;
    expect(separatedBy(15, 0, 0, b, 16)).toEqual(["range"]);
    expect(separatedBy(0, dopplerHz(5), 0, b, 16)).toEqual(["speed"]);
    expect(separatedBy(0, 0, 0.17, b, 16)).toEqual(["direction"]);
    expect(separatedBy(0.3, dopplerHz(15), 0.02, b, 16)).toEqual([]);
  });
});
