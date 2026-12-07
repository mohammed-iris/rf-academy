// Antenna maths for notebook entries. Pure functions, no browser code.
import { C } from "./units";

export const wavelengthM = (mhz: number) => C / (mhz * 1e6);
export const quarterWaveM = (mhz: number) => wavelengthM(mhz) / 4;

/**
 * Electrically short monopole (h much less than a wavelength) with current falling linearly to zero at the tip:
 * radiation resistance 40π²(h/λ)², efficiency Rrad / (Rrad + Rloss). h is the effective electrical height.
 */
export function shortMonopole(mhz: number, heightM: number, lossOhm: number) {
  const lam = wavelengthM(mhz), r = heightM / lam;
  const rrad = 40 * Math.PI ** 2 * r * r;
  const eta = rrad / (rrad + lossOhm);
  return { lam, hOverLam: r, rrad, eta, effDb: 10 * Math.log10(eta), valid: r <= 0.1 };
}

/**
 * Far-field strength of a monopole of height h towards angle theta (radians from the antenna axis), relative to a
 * tiny antenna's peak: sin θ times the phasor sum of N pieces carrying a triangular current. 1 = tiny antenna sideways.
 */
export function pieceSum(theta: number, heightM: number, lamM: number, pieces = 48): { amp: number; phasors: [number, number][] } {
  const k = (2 * Math.PI) / lamM, phasors: [number, number][] = [];
  let x = 0, y = 0, total = 0;
  for (let i = 0; i < pieces; i++) {
    const z = ((i + 0.5) / pieces) * heightM, I = 1 - (i + 0.5) / pieces, a = k * z * Math.cos(theta);
    phasors.push([I * Math.cos(a), I * Math.sin(a)]);
    x += I * Math.cos(a); y += I * Math.sin(a); total += I;
  }
  return { amp: Math.abs(Math.sin(theta)) * Math.hypot(x, y) / total, phasors };
}
