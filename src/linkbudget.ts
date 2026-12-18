// Wi-Fi link budget maths: transmit power to noise floor and SNR. Pure, no DOM. Tested in tests/linkbudget.test.ts.
// Model: free-space path loss plus a manual wall allowance, a flat thermal+NF noise floor, interference as one flat
// in-band power, no adjacent-channel leakage and no fading.

export const KT_DBM_HZ = -174; // thermal noise density at 290 K

export interface BudgetIn {
  txDbm: number; cableDb: number; txGainDbi: number; // transmitter
  bandMHz: 2437 | 5500 | 6500; distM: number; wallsDb: number; // path
  rxGainDbi: number; bwMHz: 20 | 40 | 80 | 160; nfDb: number; interfDbm: number; // receiver
}
export const BANDS = [{ label: "2.4 GHz (2437 MHz)", mhz: 2437 }, { label: "5 GHz (5500 MHz)", mhz: 5500 }, { label: "6 GHz (6500 MHz)", mhz: 6500 }] as const;
export const BANDWIDTHS = [20, 40, 80, 160] as const;
export const INTERF_OFF = -110; // dBm: at or below this the interference is "off"
export const DEFAULTS: BudgetIn = { txDbm: 20, cableDb: 0, txGainDbi: 4, bandMHz: 5500, distM: 15, wallsDb: 10, rxGainDbi: 0, bwMHz: 80, nfDb: 6, interfDbm: INTERF_OFF };
export const LIMITS = {
  txDbm: [0, 30, 1], cableDb: [0, 10, 0.5], txGainDbi: [0, 14, 0.5], distM: [1, 200, 1], wallsDb: [0, 50, 1],
  rxGainDbi: [-3, 8, 0.5], nfDb: [2, 12, 0.5], interfDbm: [-110, -50, 1],
} as const;

/** Keep every input in range (and on its step); unknown band or bandwidth falls back to the default. */
export function clampInputs(i: Partial<BudgetIn>): BudgetIn {
  const o: BudgetIn = { ...DEFAULTS };
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    const [lo, hi, st] = LIMITS[k], v = Number(i[k] ?? DEFAULTS[k]);
    o[k] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v / st) * st)) : DEFAULTS[k];
  }
  if (BANDS.some((b) => b.mhz === i.bandMHz)) o.bandMHz = i.bandMHz!;
  if ((BANDWIDTHS as readonly number[]).includes(i.bwMHz as number)) o.bwMHz = i.bwMHz!;
  return o;
}

export const dbmToMw = (dbm: number) => 10 ** (dbm / 10);
export const mwToDbm = (mw: number) => 10 * Math.log10(mw);
export const fspl = (distM: number, fMHz: number) => 20 * Math.log10(distM) + 20 * Math.log10(fMHz) - 27.55;
export const thermalDbm = (bwMHz: number) => KT_DBM_HZ + 10 * Math.log10(bwMHz * 1e6);
/** Power sum of two levels in dBm. */
export const sumDbm = (a: number, b: number) => mwToDbm(dbmToMw(a) + dbmToMw(b));

export interface Budget {
  eirp: number; fspl: number; rx: number; thermal: number; noiseFloor: number; interferenceOn: boolean; noise: number; snr: number;
  mcs: number; // -1 = below MCS0
}

export function budget(raw: Partial<BudgetIn>): Budget {
  const i = clampInputs(raw);
  const eirp = i.txDbm - i.cableDb + i.txGainDbi;
  const loss = fspl(i.distM, i.bandMHz);
  const rx = eirp - loss - i.wallsDb + i.rxGainDbi;
  const thermal = thermalDbm(i.bwMHz), noiseFloor = thermal + i.nfDb;
  const interferenceOn = i.interfDbm > INTERF_OFF;
  const noise = interferenceOn ? sumDbm(noiseFloor, i.interfDbm) : noiseFloor;
  const snr = rx - noise;
  return { eirp, fspl: loss, rx, thermal, noiseFloor, interferenceOn, noise, snr, mcs: mcsFor(snr) };
}

// ---- Wi-Fi MCS (Wi-Fi 6 style; approximate minimum SNR in dB, real chipsets differ by a few dB) ----
export const MCS_TABLE: { mcs: number; name: string; snr: number }[] = [
  [2, "BPSK 1/2"], [5, "QPSK 1/2"], [9, "QPSK 3/4"], [11, "16-QAM 1/2"], [15, "16-QAM 3/4"], [18, "64-QAM 2/3"],
  [20, "64-QAM 3/4"], [25, "64-QAM 5/6"], [29, "256-QAM 3/4"], [31, "256-QAM 5/6"], [34, "1024-QAM 3/4"], [37, "1024-QAM 5/6"],
].map(([snr, name], mcs) => ({ mcs, name: name as string, snr: snr as number }));
/** Highest MCS whose threshold is at or below the SNR; -1 when below MCS0. */
export function mcsFor(snr: number): number { let m = -1; for (const r of MCS_TABLE) if (snr >= r.snr) m = r.mcs; return m; }

// ---- unit formatting ----
const UNITS: [string, number][] = [["W", 1e3], ["mW", 1], ["µW", 1e-3], ["nW", 1e-6], ["pW", 1e-9], ["fW", 1e-12], ["aW", 1e-15], ["zW", 1e-18]]; // size in mW
/** Power in mW as "251 mW", "1.26 pW" and so on: 3 significant figures, number 1 to 999 (W from 1000 mW up, zW floor). */
export function fmtMw(mw: number): string {
  if (!(mw > 0)) return "0 W";
  let k = UNITS.findIndex(([, s], n) => mw >= s * (n === 0 ? 1 : 0.9995) || n === UNITS.length - 1);
  let v = mw / UNITS[k][1];
  if (Number(v.toPrecision(3)) >= 1000 && k > 0) { k--; v = mw / UNITS[k][1]; } // 999.6 rounds to 1000: step up a unit
  return `${v.toPrecision(3)} ${UNITS[k][0]}`;
}
export const fmtDbmLinear = (dbm: number) => fmtMw(dbmToMw(dbm));
const sig3 = (x: number) => (x >= 100 ? String(Math.round(Number(x.toPrecision(3)))) : x.toPrecision(3));
/** A gain or loss in dB as a multiplier: "× 251" or "÷ 100". */
export function fmtMultiplier(db: number): string {
  const r = 10 ** (Math.abs(db) / 10);
  return `${db < 0 ? "÷" : "×"} ${sig3(r)}`;
}
/** SNR as a ratio: "1660 : 1". */
export const fmtRatio = (db: number) => `${sig3(10 ** (db / 10))} : 1`;
export const fmtDb = (db: number, unit = "dB") => `${db < 0 ? "−" : ""}${Math.abs(db).toFixed(1)} ${unit}`;

// ---- spectrum analyser trace (levels in dBm/MHz) ----
export interface Psd { signal: number; noise: number; floorIn: number; interference: number | null }
/** Power spectral densities for the graph: signal and noise in dBm/MHz, in-channel floor including interference. */
export function psd(b: Budget, bwMHz: number, interfDbm: number): Psd {
  const per = 10 * Math.log10(bwMHz), interference = b.interferenceOn ? interfDbm - per : null;
  return { signal: b.rx - per, noise: b.noiseFloor - per, floorIn: b.noise - per, interference };
}
/** Top of the y axis: max(-50, signal + 8) rounded up to 10. */
export const yTop = (p: Psd) => Math.ceil(Math.max(-50, p.signal + 8) / 10) * 10;
export const Y_MIN = -140;
/** Attenuation (dB, positive) of the OFDM block at an offset from the channel centre: flat inside, ~2 MHz steep skirt, then slow decay. */
export function skirtDb(offMHz: number, bwMHz: number): number {
  const d = Math.abs(offMHz) - bwMHz / 2;
  if (d <= 0) return 0;
  if (d < 2) { const t = d / 2; return 30 * (3 * t * t - 2 * t * t * t); }
  return 30 + 1.5 * (d - 2);
}
/** Noiseless-jitter analyser level at an offset: block (with ±0.6 dB ripple) summed in linear power with the floor. */
export function traceDb(offMHz: number, bwMHz: number, p: Psd): number {
  const inside = Math.abs(offMHz) <= bwMHz / 2;
  const ripple = inside ? 0.6 * Math.sin(offMHz * 2.1) * Math.cos(offMHz * 0.37) : 0;
  const sig = p.signal + ripple - skirtDb(offMHz, bwMHz);
  const floor = inside ? p.floorIn : p.noise;
  return 10 * Math.log10(10 ** (sig / 10) + 10 ** (floor / 10));
}
