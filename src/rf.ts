// Link maths for the three lessons. Pure functions, no browser code.
import { C, K_DBW, dishGainDbi, noiseFloorDbm, log10 } from "./units";
import { capacity, pickMcs, MESH_MCS, type Mcs } from "./mcs";

export const fspl = (km: number, mhz: number) => 32.44 + 20 * log10(km) + 20 * log10(mhz);

// ITU-R P.838 rain coefficients at the frequencies the lessons use: [GHz, k, alpha]
const RAIN: [number, number, number][] = [[6, 0.00175, 1.308], [11, 0.0139, 1.245], [12, 0.0188, 1.217], [14, 0.0299, 1.175], [18, 0.0585, 1.12], [20, 0.0751, 1.099], [23, 0.103, 1.076], [30, 0.187, 1.021], [38, 0.318, 0.955]];
export function rainDbKm(ghz: number, mmh: number): number {
  const row = RAIN.find((r) => r[0] === ghz);
  if (!row) throw new Error(`no rain data for ${ghz} GHz`);
  return mmh > 0 ? row[1] * mmh ** row[2] : 0;
}
export const rainFactor = (km: number, mmh: number) => 1 / (1 + km / (35 * Math.exp(-0.015 * Math.min(mmh, 100))));

// --- Wi-Fi (802.11ax, 0.8 us guard interval) -------------------------------------------------------------
export const AX_TONES: Record<number, number> = { 20: 234, 40: 468, 80: 980, 160: 1960 };
export interface WifiIn { ghz: 2.4 | 5 | 6; widthMHz: number; apDbm: number; clientDbm: number; metres: number; walls: number; wallType: "drywall" | "concrete"; streams: number; neighbours: number }
export function wallDb(ghz: number, type: WifiIn["wallType"]): number {
  const t = { drywall: { 2.4: 3, 5: 4, 6: 5 }, concrete: { 2.4: 10, 5: 15, 6: 18 } }[type];
  return t[ghz as 2.4 | 5 | 6];
}
export function wifi(i: WifiIn) {
  const antennas = 6; // AP 4 dBi + client 2 dBi
  const loss = fspl(i.metres / 1000, i.ghz * 1000) + i.walls * wallDb(i.ghz, i.wallType);
  const noise = noiseFloorDbm(i.widthMHz * 1e6, 7);
  const down = i.apDbm + antennas - loss;
  const up = i.clientDbm + antennas - loss;
  const mcsFor = (rssi: number) => pickMcs("mesh", rssi - noise);
  const rate = (m: Mcs | null) => (m ? (AX_TONES[i.widthMHz] * m.bits * m.code * i.streams) / 13.6e-6 : 0);
  const dm = mcsFor(down), um = mcsFor(up);
  const works = dm !== null && um !== null; // a link needs both directions
  const share = 1 / (1 + i.neighbours);
  return { loss, noise, down, up, snr: down - noise, upSnr: up - noise, mcs: works ? dm : null, upMcs: um,
    phy: works ? rate(dm) : 0, real: works ? rate(dm) * 0.65 * share : 0, share, table: MESH_MCS };
}

// --- microwave -------------------------------------------------------------------------------------------
export interface MwIn { ghz: number; km: number; txDbm: number; dishM: number; widthMHz: number; rain: number; clearance: number }
export const fresnelM = (km: number, ghz: number) => 17.32 * Math.sqrt(km / (4 * ghz));
/** Knife-edge loss; clearance is the share of the first Fresnel radius left free (negative = blocked). */
export function obstacleDb(clearance: number): number {
  const v = -clearance * Math.SQRT2;
  return v <= -0.78 ? 0 : 6.9 + 20 * log10(Math.sqrt((v - 0.1) ** 2 + 1) + v - 0.1);
}
export function microwave(i: MwIn) {
  const gain = dishGainDbi(i.dishM, i.ghz * 1000);
  const free = fspl(i.km, i.ghz * 1000);
  const rainDb = rainDbKm(i.ghz, i.rain) * i.km * rainFactor(i.km, i.rain);
  const block = obstacleDb(i.clearance);
  const rx = i.txDbm + 2 * gain - free - rainDb - block;
  const noise = noiseFloorDbm(i.widthMHz * 1e6, 6);
  const snr = rx - noise;
  const mcs = pickMcs("microwave", snr);
  return { gain, free, rainDb, block, rx, noise, snr, mcs, rate: capacity("microwave", i.widthMHz * 1e6, mcs).bps, margin: snr - 10, fresnel: fresnelM(i.km, i.ghz) };
}

// --- satellite (uplink and downlink through a bent-pipe relay) -------------------------------------------
export interface SatIn { orbit: "GEO" | "LEO"; band: "Ku" | "Ka"; elevation: number; dishM: number; bucW: number; rain: number }
export const SAT = {
  Ku: { up: 14, down: 12, widthHz: 5e6, geo: { gt: 9, eirp: 50 }, leo: { gt: -9, eirp: 36 } },
  Ka: { up: 30, down: 20, widthHz: 10e6, geo: { gt: 14, eirp: 56 }, leo: { gt: -4, eirp: 42 } },
};
export function slantKm(elDeg: number, altKm: number): number {
  const re = 6371, e = (elDeg * Math.PI) / 180;
  return Math.sqrt((re + altKm) ** 2 - (re * Math.cos(e)) ** 2) - re * Math.sin(e);
}
export function satellite(i: SatIn) {
  const b = SAT[i.band];
  const sat = i.orbit === "GEO" ? b.geo : b.leo;
  const range = slantKm(i.elevation, i.orbit === "GEO" ? 35786 : 550);
  const s = Math.sin((i.elevation * Math.PI) / 180);
  const air = (ghz: number) => {
    const len = 4 / s;
    const rain = rainDbKm(ghz, i.rain) * len * rainFactor(len * Math.cos((i.elevation * Math.PI) / 180), i.rain);
    return { rain, total: rain + (ghz > 19 ? 0.8 : 0.3) / s };
  };
  const eirp = 10 * log10(i.bucW) + dishGainDbi(i.dishM, b.up * 1000);
  const upSnr = eirp - fspl(range, b.up * 1000) - air(b.up).total + sat.gt - K_DBW - 10 * log10(b.widthHz);
  // the same dish receives; 150 K system temperature
  const gt = dishGainDbi(i.dishM, b.down * 1000) - 10 * log10(150);
  const downSnr = sat.eirp - fspl(range, b.down * 1000) - air(b.down).total + gt - K_DBW - 10 * log10(36e6);
  const snr = -10 * log10(10 ** (-upSnr / 10) + 10 ** (-downSnr / 10));
  const mcs = pickMcs("satellite", snr);
  return { range, upSnr, downSnr, snr, mcs, rainDb: air(b.up).rain, loss: fspl(range, b.up * 1000), rate: capacity("satellite", b.widthHz, mcs).bps, delayMs: ((2 * range * 1000) / C) * 1000 };
}
