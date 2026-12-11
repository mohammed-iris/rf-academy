// Small pure functions behind the Atlas animations. Each reuses the tested maths in chain.ts and units.ts.
import { dipolePattern, lineMatch, standingEnvelope } from "../chain";
import { C } from "../units";

/** One wavelength at f (Hz), in metres. */
export const lambdaM = (hz: number) => C / hz;

/**
 * Instantaneous voltage on a line d wavelengths back from a resistive load (R > Z0, so the reflection is real),
 * incident + reflected wave: cos(ωt + 2πd) + Γ cos(ωt − 2πd). Its peak over time is the standing-wave envelope.
 */
export function lineVoltage(gamma: number, dWl: number, phase: number): number {
  const b = 2 * Math.PI * dWl;
  return Math.cos(phase + b) + gamma * Math.cos(phase - b);
}

/** Reflection and its costs for a load of vswr·Z0 (a resistive load above Z0). */
export function matchFromVswr(vswr: number) {
  const m = lineMatch(50, 50 * vswr);
  return { gamma: m.gamma, returnLossDb: m.returnLossDb, mismatchLossDb: m.mismatchLossDb, deliveredPct: m.delivered * 100, envelope: (dWl: number) => standingEnvelope(m.gamma, 0, dWl, 1) };
}

/** Radiation pattern, 0..1, toward polar angle theta from the antenna axis. Half-wave dipole, or the same shape for a quarter-wave monopole over ground (upper half only). */
export function halfWavePattern(theta: number, monopole: boolean): number {
  if (monopole && theta > Math.PI / 2) return 0;
  return Math.abs(dipolePattern(theta, 0.5));
}

/** "3.08 m", "12.5 cm", "2.1 mm". */
export const fmtLength = (m: number) => (m >= 1000 ? `${+(m / 1000).toPrecision(3)} km` : m >= 1 ? `${+m.toPrecision(3)} m` : m >= 0.01 ? `${+(m * 100).toPrecision(3)} cm` : `${+(m * 1000).toPrecision(3)} mm`);
