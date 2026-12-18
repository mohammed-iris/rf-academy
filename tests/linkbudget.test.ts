import { describe, expect, it } from "vitest";
import { budget, clampInputs, DEFAULTS, fmtDbmLinear, fmtMultiplier, fmtMw, fmtRatio, fspl, mcsFor, psd, skirtDb, thermalDbm, traceDb, yTop } from "../src/linkbudget";

describe("defaults", () => {
  const b = budget(DEFAULTS);
  it("EIRP 24.0 dBm (about 251 mW)", () => { expect(b.eirp).toBeCloseTo(24, 6); expect(fmtDbmLinear(b.eirp)).toBe("251 mW"); });
  it("FSPL about 70.7 dB (70.78 exactly)", () => expect(b.fspl).toBeCloseTo(70.78, 2));
  it("received about -56.7 dBm (-56.78 exactly)", () => expect(b.rx).toBeCloseTo(-56.78, 2));
  it("thermal -95.0 dBm, noise floor -89.0 dBm", () => { expect(b.thermal).toBeCloseTo(-94.97, 2); expect(b.noiseFloor).toBeCloseTo(-88.97, 2); });
  it("SNR about 32.3 dB (32.2 exactly) and MCS 9", () => { expect(b.snr).toBeCloseTo(32.19, 2); expect(Math.abs(b.snr - 32.3)).toBeLessThan(0.15); expect(b.mcs).toBe(9); });
});

describe("formulas", () => {
  it("noise floor: 20 MHz -101 dBm, 80 MHz -95 dBm, 160 MHz costs 9 dB more than 20 MHz", () => {
    expect(thermalDbm(20)).toBeCloseTo(-101, 0); expect(thermalDbm(80)).toBeCloseTo(-95, 0);
    expect(thermalDbm(160) - thermalDbm(20)).toBeCloseTo(9.03, 2);
  });
  it("FSPL: 1 m at 2437 MHz is 40.2 dB; doubling distance adds 6 dB", () => {
    expect(fspl(1, 2437)).toBeCloseTo(40.2, 1); expect(fspl(2, 5500) - fspl(1, 5500)).toBeCloseTo(6.02, 2);
  });
  it("interference is power-summed: equal to the floor adds 3 dB, far below changes nothing", () => {
    const off = budget(DEFAULTS), eq = budget({ ...DEFAULTS, interfDbm: -89 }), low = budget({ ...DEFAULTS, interfDbm: -110 });
    expect(eq.noise - off.noise).toBeGreaterThan(2.9); expect(eq.noise - off.noise).toBeLessThan(3.1);
    expect(low.interferenceOn).toBe(false); expect(low.noise).toBe(off.noise);
    expect(budget({ ...DEFAULTS, interfDbm: -109 }).interferenceOn).toBe(true);
  });
  it("inputs are clamped to range", () => {
    const c = clampInputs({ txDbm: 99, cableDb: -4, distM: 0, rxGainDbi: -50, nfDb: NaN, bwMHz: 30 as 20, bandMHz: 1 as 5500 });
    expect(c).toMatchObject({ txDbm: 30, cableDb: 0, distM: 1, rxGainDbi: -3, nfDb: 6, bwMHz: 80, bandMHz: 5500 });
  });
});

describe("MCS", () => {
  it("highest threshold at or below the SNR, else below MCS0", () => {
    expect(mcsFor(1.9)).toBe(-1); expect(mcsFor(2)).toBe(0); expect(mcsFor(36.9)).toBe(10); expect(mcsFor(37)).toBe(11); expect(mcsFor(60)).toBe(11);
    expect(mcsFor(24.9)).toBe(6); expect(mcsFor(25)).toBe(7);
  });
});

describe("unit formatting", () => {
  it("auto-scales mW to zW with 3 significant figures", () => {
    expect(fmtMw(251.19)).toBe("251 mW"); expect(fmtMw(1)).toBe("1.00 mW"); expect(fmtMw(0.0021)).toBe("2.10 µW");
    expect(fmtMw(1.26e-9)).toBe("1.26 pW"); expect(fmtMw(1e-12)).toBe("1.00 fW"); expect(fmtMw(5e-15)).toBe("5.00 aW"); expect(fmtMw(3e-18)).toBe("3.00 zW");
    expect(fmtMw(1000)).toBe("1.00 W"); expect(fmtMw(999.7)).toBe("1.00 W");
  });
  it("gains as multipliers and SNR as a ratio", () => {
    expect(fmtMultiplier(-20)).toBe("÷ 100"); expect(fmtMultiplier(4)).toBe("× 2.51"); expect(fmtMultiplier(0)).toBe("× 1.00");
    expect(fmtRatio(32)).toBe("1580 : 1");
  });
});

describe("spectrum graph", () => {
  const b = budget(DEFAULTS), p = psd(b, 80, DEFAULTS.interfDbm);
  it("PSD is level minus 10·log10(BW in MHz)", () => { expect(p.signal).toBeCloseTo(b.rx - 19.03, 2); expect(p.noise).toBeCloseTo(-107.99, 1); });
  it("y axis top is at least -50 and a multiple of 10", () => { expect(yTop(p)).toBe(-50); expect(yTop({ ...p, signal: -30 })).toBe(-20); });
  it("skirt is flat inside, steep within 2 MHz, slow after", () => {
    expect(skirtDb(39, 80)).toBe(0); expect(skirtDb(42, 80)).toBeCloseTo(30, 6); expect(skirtDb(52, 80)).toBeCloseTo(45, 6);
  });
  it("trace sits at the block level inside and on the noise floor far outside", () => {
    expect(Math.abs(traceDb(0, 80, p) - p.signal)).toBeLessThan(1);
    expect(traceDb(70, 80, p)).toBeCloseTo(p.noise, 0);
  });
});
