// Switching a transmitter on: the first wave runs down the cable, meets the antenna, and the standing wave on the
// antenna builds up cycle by cycle. A 1D time-domain simulation of the telegrapher's equations (no DOM).
//
// Model (units: free-space wavelength λ = 1, one cycle = 1, c = 1):
// - Radio: a sine source switched on at t = 0 (smoothed over the first cycle), with a source resistance equal to
//   the cable's Z0, so any wave that comes back is absorbed and the cable does not ring.
// - Cable: lossless line, impedance Z0, wave speed VF·c.
// - Antenna: a half-wave dipole drawn as its two arms opened out into a line λ/4 long, open at the tip
//   (the textbook transmission-line model of a dipole). Its characteristic impedance Za is Schelkunoff's average
//   for a thin dipole, Za = 120(ln(2h/a) − 1), about 450 Ω for a 2.4 GHz Wi-Fi dipole (h = 3.1 cm, wire 1 mm thick).
//   Radiation is modelled as a loss spread along the arms, sized so the antenna looks like 73 Ω at the feed at
//   resonance: open line, Zin = Za·coth(γh), at βh = π/2 gives Zin = Za·tanh(αh) = 73 Ω.
//   This is a simplification: a real dipole radiates mostly near the current maximum, and is resonant slightly
//   shorter than λ/2. It gets the timing, the reflections and the steady state right.
// - Scheme: leapfrog FDTD, V on nodes and I between them, one node per time step in each section (Courant number 1),
//   loss handled semi-implicitly.

export interface SwitchCfg {
  z0: number;          // cable impedance, Ω
  za?: number;         // antenna (opened-out line) impedance, Ω
  rin?: number;        // antenna feed resistance at resonance, Ω (the radiation)
  radiating?: boolean; // false: the thought experiment of an antenna that cannot radiate
  vf?: number;         // cable velocity factor
  cableLen?: number;   // in free-space wavelengths
  arm?: number;        // one arm, in wavelengths
  spp?: number;        // time steps per cycle
}

export interface FeedWaves { fwd: number; bounce: number; leak: number; back: number }

export class SwitchOn {
  readonly z0: number; readonly za: number; readonly rin: number; readonly radiating: boolean;
  readonly vf: number; readonly dt: number; readonly nC: number; readonly nA: number;
  readonly gammaJ: number;          // reflection of the step at the feed, (Za − Z0)/(Za + Z0)
  readonly alpha: number;           // loss per wavelength on the antenna line
  t = 0;
  /** node voltages: 0 .. nC is the cable (radio end to feed), nC+1 .. nC+nA the antenna (feed side to tip) */
  V: Float64Array;
  /** cell currents: cell k joins node k and k+1, positive toward the antenna tip */
  I: Float64Array;
  /** charge carried through each cell lately (∫I dt, slowly forgotten): how far the electrons there have moved */
  Q: Float64Array;
  /** recent peak of |I| in each cell (fades over about 1.5 cycles): the envelope, which settles into the standing wave */
  Ienv: Float64Array;
  /** charge carried through each cell since switch-on (∫I dt, kept exactly): for the field lines */
  Qx: Float64Array;
  feed: FeedWaves = { fwd: 0, bounce: 0, leak: 0, back: 0 };
  /** amplitude of the antenna current at the feed, one value per step from switch-on (for the radiated wave) */
  env: number[] = [];
  private L: Float64Array; private Rc: Float64Array; private C: Float64Array;
  private ring: { I: Float64Array; back: Float64Array; fwd: Float64Array }; private ri = 0;

  constructor(cfg: SwitchCfg) {
    this.z0 = cfg.z0; this.za = cfg.za ?? 450; this.rin = cfg.rin ?? 73; this.radiating = cfg.radiating ?? true;
    this.vf = cfg.vf ?? 0.66; const spp = cfg.spp ?? 200, arm = cfg.arm ?? 0.25, len = cfg.cableLen ?? 1.6;
    this.dt = 1 / spp;
    this.nC = Math.round(len / (this.vf * this.dt)); this.nA = Math.round(arm / this.dt);
    this.gammaJ = (this.za - this.z0) / (this.za + this.z0);
    this.alpha = this.radiating ? Math.atanh(Math.min(0.999, this.rin / this.za)) / arm : 0; // tanh(αh) = Rin / Za
    const n = this.nC + this.nA + 1, dt = this.dt;
    this.V = new Float64Array(n); this.I = new Float64Array(n - 1); this.Q = new Float64Array(n - 1); this.Ienv = new Float64Array(n - 1); this.Qx = new Float64Array(n - 1);
    this.L = new Float64Array(n - 1); this.Rc = new Float64Array(n - 1); this.C = new Float64Array(n);
    for (let k = 0; k < n - 1; k++) {
      const ant = k >= this.nC, z = ant ? this.za : this.z0;
      this.L[k] = z * dt;                                  // L'·dx with dx = v·dt and L' = Z/v
      this.Rc[k] = ant ? 2 * this.za * this.alpha * dt : 0; // R'·dx with α = R' / (2 Za), dx = dt on the antenna
      this.C[k] += dt / (2 * z); this.C[k + 1] += dt / (2 * z); // half of C'·dx to each end node
    }
    this.ring = { I: new Float64Array(spp), back: new Float64Array(spp), fwd: new Float64Array(spp) };
  }

  /** Radio voltage behind its source resistance: 2 V open circuit, so the wave sent into a matched cable is 1 V.
   *  It rises over the first quarter cycle: soft enough to avoid a jolt, sharp enough to show a clear wave front. */
  source(t: number) { const ramp = t >= 0.25 ? 1 : t <= 0 ? 0 : (1 - Math.cos(4 * Math.PI * t)) / 2; return 2 * ramp * Math.sin(2 * Math.PI * t); }

  step() {
    const { V, I, L, Rc, C, dt, nC } = this, n = V.length;
    for (let k = 0; k < n - 1; k++) {
      const a = L[k] / dt, r = Rc[k] / 2;
      I[k] = ((a - r) * I[k] + (V[k] - V[k + 1])) / (a + r);
      this.Q[k] = this.Q[k] * (1 - dt / 2) + I[k] * dt;  // forget over ~2 cycles so no offset builds up
      this.Qx[k] += I[k] * dt;
      this.Ienv[k] = Math.max(Math.abs(I[k]), this.Ienv[k] * (1 - dt / 1.5));
    }
    // radio end: source behind a resistance Z0 (semi-implicit), so returning waves are absorbed
    const vs = (this.source(this.t) + this.source(this.t + dt)) / 2, g = 1 / this.z0, c0 = C[0] / dt;
    V[0] = ((c0 - g / 2) * V[0] + vs * g - I[0]) / (c0 + g / 2);
    for (let k = 1; k < n; k++) V[k] += (dt / C[k]) * (I[k - 1] - (k < n - 1 ? I[k] : 0)); // the tip is open: no current out
    this.t += dt;
    // split the waves at the feed: forward and back in the cable, back toward the feed on the antenna
    const fwd = (V[nC - 1] + this.z0 * I[nC - 1]) / 2, back = (V[nC - 1] - this.z0 * I[nC - 1]) / 2;
    const aBack = (V[nC + 1] - this.za * I[nC + 1]) / 2;
    this.feed = { fwd, bounce: this.gammaJ * fwd, leak: (1 - this.gammaJ) * aBack, back };
    const R = this.ring, i = this.ri; R.I[i] = I[nC]; R.back[i] = back; R.fwd[i] = fwd; this.ri = (i + 1) % R.I.length;
    this.env.push(this.amp("I"));
  }

  /** Amplitude over the last cycle of the feed current ("I"), the returning wave ("back") or the arriving one ("fwd"). */
  amp(which: "I" | "back" | "fwd") { return this.quad(which).a; }
  /** Amplitude and phase (A, φ) of a signal ≈ A·cos(2πt − φ) over the last cycle. */
  quad(which: "I" | "back" | "fwd") {
    const buf = this.ring[which], N = buf.length; let c = 0, s = 0;
    for (let j = 0; j < N; j++) {
      const age = (this.ri - 1 - j + N) % N, tt = this.t - j * this.dt, w = 2 * Math.PI * tt; // sample j steps ago
      c += buf[age] * Math.cos(w); s += buf[age] * Math.sin(w);
    }
    c *= 2 / N; s *= 2 / N;
    return { a: Math.hypot(c, s), phi: Math.atan2(s, c) };
  }
  /** The current amplitude at the feed at an earlier time (0 before switch-on): what the radiated wave carries now at distance r = t − then. */
  envAt(time: number) { const k = Math.floor(time / this.dt); return k < 0 ? 0 : this.env[Math.min(k, this.env.length - 1)] ?? 0; }
  run(cycles: number) { const n = Math.round(cycles / this.dt); for (let k = 0; k < n; k++) this.step(); return this; }
  /** Cable position (λ, feed at 0, radio end negative) of cable node k, and antenna position (λ from the feed) of node nC + j. */
  xOf(k: number) { return (k - this.nC) * this.vf * this.dt; }
  yOf(j: number) { return j * this.dt; }
}

/** Steady state after a long run: share of the wave coming back, and the amplitudes to scale the pictures by. */
export function steady(cfg: SwitchCfg) {
  const s = new SwitchOn(cfg).run(40);
  let vMax = 0, iMax = 0;
  const probe = new SwitchOn(cfg).run(39);
  for (let k = 0; k < 1 / probe.dt; k++) { probe.step(); for (let j = probe.nC; j < probe.V.length; j++) vMax = Math.max(vMax, Math.abs(probe.V[j])); for (let j = probe.nC; j < probe.I.length; j++) iMax = Math.max(iMax, Math.abs(probe.I[j])); }
  const q = s.quad("I"), ienv = Array.from(probe.Ienv.subarray(probe.nC, probe.nC + probe.nA));
  return { gamma: s.amp("back") / s.amp("fwd"), iFeed: q.a, phi: q.phi, vAntMax: vMax, iAntMax: iMax, ienv };
}
