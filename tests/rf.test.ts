import { describe, expect, it } from "vitest";
import { dipoleCm, mismatch } from "../src/antennaPage";
import { fspl, fresnelM, microwave, satellite, wifi, type WifiIn } from "../src/rf";

const w: WifiIn = { ghz: 5, widthMHz: 80, apDbm: 20, clientDbm: 14, metres: 3, walls: 0, wallType: "drywall", streams: 2, neighbours: 0 };
const m = { ghz: 18, km: 10, txDbm: 18, dishM: 0.6, widthMHz: 28, rain: 0, clearance: 1 };

describe("reference values", () => {
  it("free-space loss 18 GHz, 10 km", () => expect(fspl(10, 18000)).toBeCloseTo(137.5, 1));
  it("802.11ax 80 MHz 2SS MCS11 is 1201 Mbps", () => expect(wifi(w).phy / 1e6).toBeCloseTo(1201, 0));
  it("a weak client breaks a link the AP could reach", () => {
    const r = wifi({ ...w, apDbm: 30, clientDbm: 0, metres: 60, walls: 3 });
    expect(r.down - r.noise).toBeGreaterThan(5);
    expect(r.phy).toBe(0);
  });
  it("first Fresnel radius 18 GHz, 10 km is about 6.5 m", () => expect(fresnelM(10, 18)).toBeCloseTo(6.45, 1));
  it("heavy rain takes down 18 GHz but not 6 GHz", () => {
    expect(microwave({ ...m, rain: 100 }).mcs).toBeNull();
    expect(microwave({ ...m, rain: 100, ghz: 6 }).mcs).not.toBeNull();
  });
  it("GEO is about 250 ms, LEO a few ms", () => {
    const base = { band: "Ku" as const, elevation: 55, dishM: 1.2, bucW: 4, rain: 0 };
    expect(satellite({ ...base, orbit: "GEO" }).delayMs).toBeGreaterThan(240);
    expect(satellite({ ...base, orbit: "LEO" }).delayMs).toBeLessThan(10);
    expect(satellite({ ...base, orbit: "GEO" }).mcs).not.toBeNull();
  });
});

describe("antenna", () => {
  it("2.44 GHz dipole is about 5.8 cm", () => expect(dipoleCm(2.44)).toBeCloseTo(5.84, 1));
  it("5% short gives VSWR a little over 2 and under 1 dB loss", () => {
    expect(mismatch(0.95).vswr).toBeCloseTo(2.25, 1);
    expect(mismatch(0.95).lossDb).toBeLessThan(1);
    expect(mismatch(1).vswr).toBeLessThan(1.5);
  });
});
