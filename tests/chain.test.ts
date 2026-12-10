import { describe, expect, it } from "vitest";
import { cableLossDb, constellation, dipole, lineMatch, link, placeFrequency, standingEnvelope, suits } from "../src/chain";

describe("signal", () => {
  it("2.437 GHz is UHF, Wi-Fi 2.4 GHz, λ about 12.3 cm", () => {
    const p = placeFrequency(2.437e9);
    expect(p.band).toBe("UHF");
    expect(p.uses).toContain("Wi-Fi 2.4 GHz");
    expect(p.lambdaM * 100).toBeCloseTo(12.3, 1);
  });
  it("999 kHz is MF AM broadcast", () => expect(placeFrequency(999e3).uses).toContain("AM broadcast"));
});

describe("feed line", () => {
  it("73 Ω on 50 Ω: Γ 0.187, VSWR 1.46, return loss 14.6 dB", () => {
    const m = lineMatch(50, 73);
    expect(m.gamma).toBeCloseTo(0.187, 3);
    expect(m.vswr).toBeCloseTo(1.46, 2);
    expect(m.returnLossDb).toBeCloseTo(14.6, 1);
    expect(m.mismatchLossDb).toBeCloseTo(0.155, 2);
  });
  it("matched load reflects nothing; open circuit reflects everything", () => {
    expect(lineMatch(50, 50).vswr).toBe(1);
    expect(lineMatch(50, 1e12).gamma).toBeCloseTo(1, 6);
  });
  it("reactance alone causes reflection", () => expect(lineMatch(50, 50, 50).vswr).toBeCloseTo(2.62, 2));
  it("envelope swings between 1 - Γ and 1 + Γ", () => {
    expect(standingEnvelope(0.5, 0, 0, 1)).toBeCloseTo(1.5, 6);
    expect(standingEnvelope(0.5, 0, 0.25, 1)).toBeCloseTo(0.5, 6);
  });
});

describe("antenna", () => {
  it("half-wave dipole: 2.15 dBi, 73.1 Ω, one lobe", () => {
    const d = dipole(0.5);
    expect(d.gainDbi).toBeCloseTo(2.15, 2);
    expect(d.rFeed).toBeCloseTo(73.1, 0);
    expect(d.lobes).toBe(1);
    expect(d.beamwidthDeg).toBeCloseTo(78, 0);
  });
  it("a short dipole has a 90° beamwidth", () => expect(dipole(0.05).beamwidthDeg).toBeCloseTo(90, 0));
  it("quarter-wave monopole: 36.5 Ω, 5.16 dBi", () => {
    const m = dipole(0.5, true);
    expect(m.rFeed).toBeCloseTo(36.5, 0);
    expect(m.gainDbi).toBeCloseTo(5.16, 1);
  });
  it("3λ/2 dipole has three lobes, the strongest tilted about 47° off square", () => {
    const d = dipole(1.5);
    expect(d.lobes).toBe(3);
    expect(d.peakTiltDeg).toBeCloseTo(47.3, 0);
  });
  it("a full-wave dipole has very high feed resistance", () => expect(dipole(1).rFeed).toBeGreaterThan(1000));
  it("an MF mast is wrong for Wi-Fi", () => {
    expect(suits("mast", 2.437e9).ok).toBe(false);
    expect(suits("mast", 999e3).ok).toBe(true);
  });
});

describe("path", () => {
  it("bench example: EIRP 21.9 dBm, 74.2 dB at 50 m, Rx −54.1 dBm, margin 17.9 dB", () => {
    const r = link({ txDbm: 20, lineLossDb: 0.08, mismatchLossDb: 0.16, txGainDbi: 2.15, hz: 2.437e9, metres: 50, extraLossDb: 4, rxGainDbi: 2.15, sensitivityDbm: -72 });
    expect(r.eirp).toBeCloseTo(21.91, 2);
    expect(r.path).toBeCloseTo(74.16, 1);
    expect(r.rx).toBeCloseTo(-54.1, 1);
    expect(r.margin).toBeCloseTo(17.9, 1);
    expect(r.reachM).toBeGreaterThan(380);
    expect(r.reachM).toBeLessThan(400);
  });
});

describe("presets", () => {
  it("64-QAM has 64 points at unit average power", () => {
    const p = constellation("64-QAM");
    expect(p.length).toBe(64);
    expect(p.reduce((a, [i, q]) => a + i * i + q * q, 0) / 64).toBeCloseTo(1, 6);
  });
  it("LMR-400 loses about 0.26 dB over 1.2 m at 2.4 GHz", () => expect(cableLossDb(22, 1.2, 2.4e9)).toBeCloseTo(0.264, 3));
});
