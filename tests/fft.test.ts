import { describe, expect, it } from "vitest";
import { fft, toneSpectrum } from "../src/fft";
import { RADAR, dopplerHz, dopplerSpectrum, foldHz, noiseW, pulseSpectrum } from "../src/radar";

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
    const p = toneSpectrum({ toneW: 3, toneHz: 125, noiseW: 0, m: 64, fs: 1000 }, seeded());
    expect((top(p) / 256 - 0.5) * 1000).toBeCloseTo(125, 6); expect(Math.max(...p)).toBeCloseTo(3, 9);
  });
});

describe("radar spectra", () => {
  it("300 m/s gives a 20 kHz shift, folded near zero at 1,000 pulses a second", () => {
    expect(dopplerHz(300) / 1e3).toBeCloseTo(20, 1);
    expect(foldHz(20_300)).toBeCloseTo(300, 9); expect(foldHz(20_700)).toBeCloseTo(-300, 9);
    expect((top(dopplerSpectrum(noiseW() * 100, 20_250, 64, seeded())) / 256 - 0.5) / RADAR.priS).toBeCloseTo(250, -1);
  });
  it("Doppler noise is 18 dB lower with 64 pulses; pulse noise is that of one pulse", () => {
    const r = seeded(7);
    expect(db(mean(300, () => dopplerSpectrum(0, 0, 64, r)) / noiseW())).toBeCloseTo(-18.06, 0);
    expect(db(mean(60, () => pulseSpectrum(0, 0, 16, r)) / noiseW())).toBeCloseTo(0, 0);
  });
  it("a 20 µs pulse is empty 50 kHz either side of its centre and reads the echo power there", () => {
    const s = noiseW() * 1e6, p = pulseSpectrum(s, 0, 1, seeded());
    expect(db(p[128] / s)).toBeCloseTo(0, 1);
    expect(db(Math.min(...p.slice(136, 146)) / s)).toBeLessThan(-30);
  });
});
