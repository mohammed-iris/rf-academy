// AESA radar maths: array factor, gain, radar range equation, detection chance, horizon, near-face field. No DOM.
import { toneSpectrum } from "./fft";
import { C } from "./units";

export const RADAR = {
  hz: 10e9,            // X-band
  lambda: C / 10e9,    // about 3 cm
  pulseS: 20e-6,       // about 6 km of wave
  priS: 1e-3,          // 1,000 pulses a second
  noiseFigure: 2,      // 3 dB
  losses: 4,           // 6 dB
  pfa: 1e-6,           // one false alarm per million cells
  tiltRad: (20 * Math.PI) / 180,
  heightM: 20,
} as const;
const KT0 = 1.380649e-23 * 290;

/** A square array of n x n modules at half-wave spacing, each sending `watts` peak. */
export interface AesaArray { n: number; taper: boolean; weights: number[]; sum: number; gain: number; txW: number; beamU: number }
export type UV = readonly [number, number];

export function makeArray(n: number, watts: number, taper = false): AesaArray {
  const weights = Array.from({ length: n }, (_, i) => (taper ? 0.3 + 0.7 * Math.cos((Math.PI * (i - (n - 1) / 2)) / n) : 1));
  const sum = weights.reduce((a, b) => a + b, 0), sq = weights.reduce((a, b) => a + b * b, 0);
  const eff = (sum * sum) / (n * sq), power = sq / n; // per axis: taper efficiency and share of full power
  // G = 4πA/λ² with A = (nλ/2)², so G = πn² for an even array
  return { n, taper, weights, sum, gain: Math.PI * n * n * eff * eff, txW: n * n * watts * power * power, beamU: ((taper ? 1.2 : 0.886) * 2) / n };
}

/** Power pattern of one axis against the offset d = u − u0 (sine space), 1 at the peak. */
export function arrayFactor(a: AesaArray, d: number): number {
  let s = 0;
  for (let i = 0; i < a.n; i++) s += a.weights[i] * Math.cos(Math.PI * (i - (a.n - 1) / 2) * d);
  return (s / a.sum) ** 2;
}

/** One-way pattern toward (u, v) with the beam steered to `beam`; the cosine is the smaller face seen from the side. */
export function pattern(a: AesaArray, u: number, v: number, beam: UV): number {
  const c = 1 - u * u - v * v;
  return c <= 0 ? 0 : arrayFactor(a, u - beam[0]) * arrayFactor(a, v - beam[1]) * Math.sqrt(c);
}

/** Radar range equation: signal over noise after adding `pulses` pulses. `gain` is one-way, toward the target. */
export function snr(a: AesaArray, gain: number, rcsM2: number, pulses: number, rangeM: number): number {
  return (a.txW * gain * gain * RADAR.lambda ** 2 * rcsM2 * pulses * RADAR.pulseS) /
    ((4 * Math.PI) ** 3 * rangeM ** 4 * KT0 * RADAR.noiseFigure * RADAR.losses);
}

/** Echo power at the receiver, W. */
export const echoW = (a: AesaArray, gain: number, rcsM2: number, rangeM: number): number =>
  (a.txW * gain * gain * RADAR.lambda ** 2 * rcsM2) / ((4 * Math.PI) ** 3 * rangeM ** 4 * RADAR.losses);

/** Receiver noise in one pulse, W: kT0 x noise figure x bandwidth, with bandwidth = 1 / pulse length. */
export const noiseW = (): number => (KT0 * RADAR.noiseFigure) / RADAR.pulseS;

/** Swerling 1 (slowly fluctuating echo): Pd = Pfa^(1 / (1 + SNR)). */
export const detectChance = (s: number, pfa: number = RADAR.pfa): number => pfa ** (1 / (1 + s));
/** SNR needed for a detection chance pd: the same formula turned round. */
export const snrFor = (pd: number, pfa: number = RADAR.pfa): number => Math.log(pfa) / Math.log(pd) - 1;
/** Threshold over mean noise power for exponential noise. */
export const threshold = (pfa: number = RADAR.pfa): number => -Math.log(pfa);

/** Range at which a target straight ahead reaches a 50% chance per look, m. */
export const halfChanceRangeM = (a: AesaArray, rcsM2: number, pulses = 16): number => (snr(a, a.gain, rcsM2, pulses, 1) / snrFor(0.5)) ** 0.25;

/** Radar horizon over a 4/3 Earth, km, for heights in metres. */
export const horizonKm = (radarM: number, targetM: number): number => 4.12 * (Math.sqrt(radarM) + Math.sqrt(targetM));
export const dopplerHz = (closingMs: number): number => (2 * closingMs) / RADAR.lambda;

/** Where a shift lands when it is sampled once per pulse: folded into ± half the pulse rate. */
export const foldHz = (hz: number, rate: number = 1 / RADAR.priS): number => hz - rate * Math.round(hz / rate);

/** Sample rate for the spectrum of single pulses, Hz. */
export const PULSE_FS = 1e6;
/** Depth of one range box, km: half the pulse's length in space, 3 km for 20 µs. */
export const RANGE_BOX_KM = (C * RADAR.pulseS) / 2000;
/** Share of an echo's power in a box centred `offKm` away: the matched filter turns the pulse into a triangle in voltage. */
export const boxShare = (offKm: number): number => Math.max(0, 1 - Math.abs(offKm) / RANGE_BOX_KM) ** 2;

/** One target as the receiver meets it: signal power for one pulse, Doppler shift, range. */
export interface Echo { w: number; hz: number; km: number }

/**
 * Received power over noise against range after the matched filter: every echo (`s` = S/N) as a 6 km wide triangle with a
 * random phase, plus noise passed through the same filter. Point i is at (i + 1/2) maxKm / cells.
 */
export function rangeProfile(echoes: { s: number; km: number }[], cells: number, maxKm: number, rnd: () => number = Math.random): Float64Array {
  const w = Math.max(1, Math.round((RANGE_BOX_KM / maxKm) * cells)), out = new Float64Array(cells);
  const white = Array.from({ length: cells + w }, () => { const r = Math.sqrt(-Math.log(1 - rnd()) / w), t = 2 * Math.PI * rnd(); return [r * Math.cos(t), r * Math.sin(t)]; });
  const ph = echoes.map(() => 2 * Math.PI * rnd());
  let x = 0, y = 0;
  for (let i = 0; i < w; i++) { x += white[i][0]; y += white[i][1]; }
  for (let i = 0; i < cells; i++) {
    let re = x, im = y;
    echoes.forEach((e, j) => { const a = Math.sqrt(e.s * boxShare(((i + 0.5) / cells) * maxKm - e.km)); re += a * Math.cos(ph[j]); im += a * Math.sin(ph[j]); });
    out[i] = re * re + im * im;
    x += white[i + w][0] - white[i][0]; y += white[i + w][1] - white[i][1];
  }
  return out;
}

/** What separates two targets: range (over one box), speed (over one Doppler step, after folding) or direction (over one beam). */
export function separatedBy(dKm: number, dHz: number, dU: number, beamU: number, pulses: number): ("range" | "speed" | "direction")[] {
  const out: ("range" | "speed" | "direction")[] = [];
  if (Math.abs(dKm) > RANGE_BOX_KM) out.push("range");
  if (Math.abs(foldHz(dHz)) > 1 / (RADAR.priS * pulses)) out.push("speed");
  if (Math.abs(dU) > beamU) out.push("direction");
  return out;
}

/** Echoes as tones in the range box centred on `km`. */
const inBox = (echoes: Echo[], km: number) => echoes.map((e) => ({ w: e.w * boxShare(e.km - km), hz: e.hz })).filter((t) => t.w > 0);
/**
 * FFT across `pulses` pulses in the range box at `km`: one matched-filter sample per pulse, so ± half the pulse rate.
 * An echo reads its own power; noise reads noiseW() / pulses, so the gap is the S/N after adding the pulses.
 */
export const dopplerSpectrum = (echoes: Echo[], km: number, pulses: number, rnd?: () => number): Float64Array =>
  toneSpectrum({ tones: inBox(echoes, km), noiseW: noiseW(), m: pulses, fs: 1 / RADAR.priS }, rnd);
/**
 * FFT of the 20 µs in which the echo from `km` arrives, averaged over `pulses` pulses. Each point is 1 / 20 µs = 50 kHz
 * wide, so an echo reads its own power and noise reads noiseW(), both for one pulse.
 */
export const pulseSpectrum = (echoes: Echo[], km: number, pulses: number, rnd?: () => number): Float64Array => {
  const m = Math.round(RADAR.pulseS * PULSE_FS);
  return toneSpectrum({ tones: inBox(echoes, km), noiseW: noiseW() * m, m, fs: PULSE_FS, sweeps: pulses }, rnd);
};
/** Pulse rate for the unfolded view: 100,000 a second, typical of a fighter radar's high-rate mode. */
export const FAST_RATE = 1e5;
/**
 * The same transmit energy as `pulses` normal pulses, sent as 16 times as many 1.25 µs pulses at FAST_RATE, so shifts up
 * to ± 50 kHz are not folded. Echo and noise read the same as in dopplerSpectrum().
 */
export const shiftSpectrum = (echoes: Echo[], km: number, pulses: number, rnd?: () => number): Float64Array =>
  toneSpectrum({ tones: inBox(echoes, km), noiseW: noiseW() * 16, m: pulses * 16, fs: FAST_RATE, size: 4096 }, rnd);
/** The transmitted signal, `w` watts, through the same FFT as each received view; the carrier is at the centre. */
export const sentSpectrum = (view: "shift" | "doppler" | "pulse", w: number, pulses: number): Float64Array => {
  const tones = [{ w, hz: 0 }], m = Math.round(RADAR.pulseS * PULSE_FS);
  return view === "pulse" ? toneSpectrum({ tones, noiseW: 0, m, fs: PULSE_FS }, () => 0)
    : view === "shift" ? toneSpectrum({ tones, noiseW: 0, m: pulses * 16, fs: FAST_RATE, size: 4096 }, () => 0)
      : toneSpectrum({ tones, noiseW: 0, m: pulses, fs: 1 / RADAR.priS }, () => 0);
};
/** Range-Doppler map: one weighted Doppler FFT (`size` points) for each 3 km box, nearest box first. */
export const rangeDopplerMap = (echoes: Echo[], maxKm: number, pulses: number, size = 128, rnd?: () => number): Float64Array[] =>
  Array.from({ length: Math.round(maxKm / RANGE_BOX_KM) }, (_, i) =>
    toneSpectrum({ tones: inBox(echoes, (i + 0.5) * RANGE_BOX_KM), noiseW: noiseW(), m: pulses, fs: 1 / RADAR.priS, size, hann: true }, rnd));

/** Peak E at the face, V/m: each module's power spread over its λ/2 x λ/2 cell, S = E² / (2 · 377 Ω). */
export const faceFieldVm = (watts: number): number => Math.sqrt((2 * 376.73 * watts) / (RADAR.lambda / 2) ** 2);

/**
 * Field near the face as a phasor (real, imaginary): the spherical waves of every module added at one point.
 * Lengths in wavelengths, z out of the face; `steer` is the wanted direction's (x, y). About 1 just in front of an even array.
 */
export function fieldAt(a: AesaArray, x: number, y: number, z: number, steer: UV): [number, number] {
  let re = 0, im = 0;
  for (let i = 0; i < a.n; i++) for (let j = 0; j < a.n; j++) {
    const ex = (i - (a.n - 1) / 2) / 2, ey = (j - (a.n - 1) / 2) / 2;
    const r = Math.max(0.3, Math.hypot(x - ex, y - ey, z)), f = 2 * Math.PI * (r + steer[0] * ex + steer[1] * ey);
    const w = (a.weights[i] * a.weights[j] * Math.sqrt(Math.max(0, z) / r)) / r / 4;
    re += w * Math.cos(f); im += w * Math.sin(f);
  }
  return [re, im];
}
