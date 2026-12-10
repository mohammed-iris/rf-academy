// Transmit Chain Bench maths: signal -> feed line -> antenna -> path and receiver. Pure functions, no browser code.
// Every function has a reference-value test in tests/chain.test.ts.
import { C, log10 } from "./units";
import { fspl } from "./rf";
import { BANDS, USES } from "./spectrum-data";

// --- 1. Signal ---------------------------------------------------------------------------------------------

/** Where a frequency sits: its ITU band and any well-known uses that contain it. */
export function placeFrequency(hz: number) {
  const band = BANDS.find((b) => hz >= b.lo && hz < b.hi) ?? null;
  const uses = USES.filter((u) => hz >= u.lo && hz <= u.hi).map((u) => u.name);
  return { band: band?.name ?? null, about: band?.about ?? "Outside the radio bands on the ruler", uses, lambdaM: C / hz };
}

export type Scheme = "CW" | "AM" | "FM" | "BPSK" | "QPSK" | "16-QAM" | "64-QAM" | "OFDM";
export const SCHEMES: Scheme[] = ["CW", "AM", "FM", "BPSK", "QPSK", "16-QAM", "64-QAM", "OFDM"];
export interface ModPreset { name: string; scheme: Scheme; bandwidthHz: number; note: string; sensDbm: number }
/** Carrier presets with the modulation each service typically uses. Typical values; band plans vary by country. */
export const CARRIERS: { id: string; label: string; hz: number; mod: ModPreset }[] = [
  { id: "mw", label: "MW AM", hz: 999e3, mod: { name: "AM broadcast", scheme: "AM", bandwidthHz: 9e3, note: "Double-sideband AM, 9 kHz channels (10 kHz in the Americas)", sensDbm: -90 } },
  { id: "sw", label: "Shortwave", hz: 9.5e6, mod: { name: "Shortwave broadcast", scheme: "AM", bandwidthHz: 10e3, note: "AM, travels far by bouncing off the ionosphere", sensDbm: -100 } },
  { id: "fm", label: "FM radio", hz: 100e6, mod: { name: "FM broadcast", scheme: "FM", bandwidthHz: 200e3, note: "Wideband FM, ±75 kHz deviation", sensDbm: -100 } },
  { id: "pmr", label: "UHF PMR", hz: 446.00625e6, mod: { name: "PMR446", scheme: "FM", bandwidthHz: 12.5e3, note: "Narrowband FM walkie-talkie", sensDbm: -120 } },
  { id: "wifi24", label: "Wi-Fi 2.4", hz: 2.437e9, mod: { name: "802.11n", scheme: "OFDM", bandwidthHz: 20e6, note: "OFDM, 64-QAM subcarriers, channel 6", sensDbm: -72 } },
  { id: "wifi5", label: "Wi-Fi 5", hz: 5.18e9, mod: { name: "802.11ac", scheme: "OFDM", bandwidthHz: 80e6, note: "OFDM, up to 256-QAM, channel 36", sensDbm: -65 } },
  { id: "lband", label: "L-band sat", hz: 1.575e9, mod: { name: "GPS L1", scheme: "BPSK", bandwidthHz: 2.046e6, note: "BPSK spread spectrum, received far below the noise", sensDbm: -130 } },
  { id: "xband", label: "X-band", hz: 10e9, mod: { name: "Radar / link", scheme: "QPSK", bandwidthHz: 50e6, note: "Pulsed radar or QPSK data links", sensDbm: -90 } },
];

/** Constellation points (I, Q) of a digital scheme, scaled to unit average power; empty for analogue. OFDM shows one
 * subcarrier's 64-QAM. */
export function constellation(scheme: Scheme): [number, number][] {
  const grid = (n: number) => { const p: [number, number][] = [], k = Math.sqrt((2 * (n * n - 1)) / 3); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) p.push([(2 * i - n + 1) / k, (2 * j - n + 1) / k]); return p; };
  switch (scheme) {
    case "BPSK": return [[-1, 0], [1, 0]];
    case "QPSK": return grid(2);
    case "16-QAM": return grid(4);
    case "64-QAM": case "OFDM": return grid(8);
    default: return [];
  }
}
export const bitsPerSymbol = (scheme: Scheme) => ({ CW: 0, AM: 0, FM: 0, BPSK: 1, QPSK: 2, "16-QAM": 4, "64-QAM": 6, OFDM: 6 })[scheme];

// --- 2. Feed line ------------------------------------------------------------------------------------------

/** Reflection at a load R + jX on a line of impedance z0, and what it costs. */
export function lineMatch(z0: number, r: number, x = 0) {
  const nr = r - z0, nx = x, dr = r + z0, dx = x, den = dr * dr + dx * dx;
  const gRe = (nr * dr + nx * dx) / den, gIm = (nx * dr - nr * dx) / den;
  const gamma = Math.hypot(gRe, gIm);
  const vswr = gamma >= 1 ? Infinity : (1 + gamma) / (1 - gamma);
  return {
    gamma, phase: Math.atan2(gIm, gRe), vswr,
    returnLossDb: gamma > 0 ? -20 * log10(gamma) : Infinity,
    mismatchLossDb: gamma >= 1 ? Infinity : -10 * log10(1 - gamma * gamma),
    delivered: 1 - gamma * gamma,
  };
}

/** Cable presets. Loss in dB per 100 m at 2.4 GHz and velocity factor are typical datasheet values. */
export const CABLES = [
  { id: "rg58", label: "RG-58", z0: 50, vf: 0.66, db100: 106 },
  { id: "lmr400", label: "LMR-400", z0: 50, vf: 0.85, db100: 22 },
  { id: "rg213", label: "RG-213", z0: 50, vf: 0.66, db100: 50 },
  { id: "rg6", label: "RG-6", z0: 75, vf: 0.85, db100: 33 },
  { id: "ladder", label: "Ladder line", z0: 450, vf: 0.91, db100: 6 },
];
/** Cable loss, scaled from its 2.4 GHz figure with √f (conductor loss dominates; approximate). */
export const cableLossDb = (db100At2g4: number, lenM: number, hz: number) => (db100At2g4 * Math.sqrt(hz / 2.4e9) * lenM) / 100;

/** Standing-wave voltage envelope |1 + Γ e^(-j2βd)| at distance d (m) back from the load. */
export function standingEnvelope(gamma: number, phase: number, dM: number, lambdaM: number) {
  const a = phase - (4 * Math.PI * dM) / lambdaM;
  return Math.hypot(1 + gamma * Math.cos(a), gamma * Math.sin(a));
}

// --- 3. Antenna (centre-fed thin dipole, sinusoidal current) -----------------------------------------------

/** Far-field shape of a dipole of total length L wavelengths toward theta (rad from the axis). */
export function dipolePattern(theta: number, lWl: number): number {
  const s = Math.sin(theta);
  if (Math.abs(s) < 1e-9) return 0;
  const a = Math.PI * lWl;
  return (Math.cos(a * Math.cos(theta)) - Math.cos(a)) / s;
}

/**
 * Directivity, radiation resistance referred to the feed, and lobe count of a dipole L wavelengths long.
 * A monopole over a perfect ground of height h behaves as a dipole of L = 2h with half the resistance and double
 * the directivity (pass monopole: true with lWl = 2h).
 */
export function dipole(lWl: number, monopole = false) {
  const n = 1440;
  let p = 0, fm = 0, tm = Math.PI / 2;
  const f: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i * Math.PI) / n, v = Math.abs(dipolePattern(t, lWl));
    f.push(v);
    if (v > fm) { fm = v; tm = t; }
    p += v * v * Math.sin(t) * (Math.PI / n);
  }
  let lobes = 0;
  for (let i = 1; i < n; i++) if (f[i] > f[i - 1] && f[i] >= f[i + 1] && f[i] > 0.02 * fm && (!monopole || i <= n / 2)) lobes++;
  const s2 = Math.sin(Math.PI * lWl) ** 2;
  const d = (2 * fm * fm) / p;
  const rin = s2 < 1e-6 ? Infinity : (59.96 * p) / s2; // 59.96 = η0 / (2π)
  const peakDeg = Math.abs(90 - (tm * 180) / Math.PI);
  // half-power beamwidth of the main lobe, in the plane that holds the wire
  const im = Math.round((tm / Math.PI) * n), half = (fm * fm) / 2;
  let lo = im, hi = im;
  while (lo > 0 && f[lo] * f[lo] > half) lo--;
  while (hi < n && f[hi] * f[hi] > half) hi++;
  const beamwidthDeg = ((hi - lo) * 180) / n;
  return { directivity: monopole ? 2 * d : d, gainDbi: 10 * log10(monopole ? 2 * d : d), rFeed: monopole ? rin / 2 : rin, lobes, peakTiltDeg: peakDeg, beamwidthDeg };
}

export type AntennaKind = "dipole" | "monopole" | "rubber-duck" | "yagi" | "patch" | "mast";
/** Whether an antenna type is sensible at a frequency, with the reason shown when it is not. Typical ranges. */
export function suits(kind: AntennaKind, hz: number): { ok: boolean; why: string } {
  const R: Record<AntennaKind, [number, number, string]> = {
    dipole: [1e6, 30e9, "Wire dipoles work from HF to microwave; below ~1 MHz they become hundreds of metres long"],
    monopole: [100e3, 10e9, "Needs a ground plane about λ/4 across"],
    "rubber-duck": [27e6, 6e9, "Handheld whips are made for CB to Wi-Fi bands"],
    yagi: [3e6, 6e9, "Elements must be about λ/2; impractical above a few GHz"],
    patch: [800e6, 40e9, "A patch is about λ/2 square: too big below ~1 GHz"],
    mast: [150e3, 3e6, "A tall radiating mast is for LF and MF broadcast only"],
  };
  const [lo, hi, why] = R[kind];
  return { ok: hz >= lo && hz <= hi, why };
}

// --- 4. Path and receiver ----------------------------------------------------------------------------------

export interface LinkIn { txDbm: number; lineLossDb: number; mismatchLossDb: number; txGainDbi: number; hz: number; metres: number; extraLossDb: number; rxGainDbi: number; sensitivityDbm: number }
/** Power budget from transmitter to receiver, and how far the link reaches in free space. */
export function link(i: LinkIn) {
  const eirp = i.txDbm - i.lineLossDb - i.mismatchLossDb + i.txGainDbi;
  const path = fspl(i.metres / 1000, i.hz / 1e6);
  const rx = eirp - path - i.extraLossDb + i.rxGainDbi;
  const margin = rx - i.sensitivityDbm;
  return { eirp, path, rx, margin, reachM: i.metres * 10 ** (margin / 20) };
}
