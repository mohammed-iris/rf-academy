// The fields of point charges moving along one line (the y axis), exactly, with the light-speed delay:
// the Liénard–Wiechert fields. Pure maths, no DOM. Units: c = 1, lengths in wavelengths, time in cycles; Gaussian-style
// charge units (the constants only scale the picture).
//
// For a charge q at the retarded time t_r (when the news now arriving left it), with n the unit vector from where it
// was to the field point, R that distance, β its velocity and a its acceleration (both along y), κ = 1 − n·β:
//   E = q (n − β)(1 − β²) / (κ³ R²)  +  q n × ((n − β) × a) / (κ³ R),     B = n × E.
// The first term is the "velocity field" (straight lines, from where the charge would be now had it kept going:
// Purcell's picture); the second is the "acceleration field", the sideways ripple that is radiation.
//
// Everything is the same all round the y axis, so in a plane through the axis the field lines are the contour lines
// of the flux Φ(ρ, y) = ∫₀^ρ E_y(ρ′, y) ρ′ dρ′ (the flux through a disc of radius ρ, over 2π), made continuous
// across the charges. Equal steps of Φ give
// lines that each carry the same flux, so their spacing shows the strength, as in 3D.
// Reference: Griffiths, Introduction to Electrodynamics, §10.3 and §11.2; Purcell & Morin, Electricity and
// Magnetism, §5.7 and appendix H.

export interface Mover { q: number; y: (t: number) => number; v: (t: number) => number; a: (t: number) => number }

/** A charge fixed at y0. */
export const fixed = (q: number, y0: number): Mover => ({ q, y: () => y0, v: () => 0, a: () => 0 });

/** A charge oscillating about y0: y = y0 + A·sin(2πf t) from start (at rest before), speed kept under c. */
export function shaker(q: number, y0: number, A: number, f = 1, start = 0): Mover {
  const w = 2 * Math.PI * f, s = (t: number) => t >= start;
  return { q, y: (t) => y0 + (s(t) ? A * Math.sin(w * (t - start)) : 0), v: (t) => (s(t) ? A * w * Math.cos(w * (t - start)) : 0), a: (t) => (s(t) ? -A * w * w * Math.sin(w * (t - start)) : 0) };
}

/** One smooth jolt: moves by d over duration T (velocity a half-sine), then rests. */
export function jolt(q: number, y0: number, d: number, T: number, start = 0): Mover {
  const p = (t: number) => Math.min(1, Math.max(0, (t - start) / T));
  return {
    q,
    y: (t) => y0 + (d * (1 - Math.cos(Math.PI * p(t)))) / 2,
    v: (t) => (p(t) > 0 && p(t) < 1 ? ((d * Math.PI) / (2 * T)) * Math.sin(Math.PI * p(t)) : 0),
    a: (t) => (p(t) > 0 && p(t) < 1 ? ((d * Math.PI * Math.PI) / (2 * T * T)) * Math.cos(Math.PI * p(t)) : 0),
  };
}

/** Retarded time for a field point (ρ, y) at time t: t_r = t − |r − r_q(t_r)|, solved by iteration (|v| < c). */
export function retarded(m: Mover, rho: number, y: number, t: number) {
  let tr = t - Math.hypot(rho, y - m.y(t));
  for (let k = 0; k < 8; k++) { const n = t - Math.hypot(rho, y - m.y(tr)); if (Math.abs(n - tr) < 1e-7) { tr = n; break; } tr = n; }
  return tr;
}

/** E (ρ and y parts) and B (out of the plane, +z when the point is at x = ρ > 0) of one moving charge. */
export function lw(m: Mover, rho: number, y: number, t: number, minR = 0.01) {
  const tr = retarded(m, rho, y, t), dy = y - m.y(tr), R = Math.max(minR, Math.hypot(rho, dy));
  const nr = rho / R, ny = dy / R, b = m.v(tr), a = m.a(tr), k = 1 - ny * b, k3 = k * k * k, g = 1 - b * b;
  const er = m.q * ((nr * g) / (k3 * R * R) + (ny * nr * a) / (k3 * R));
  const ey = m.q * (((ny - b) * g) / (k3 * R * R) - (nr * nr * a) / (k3 * R));
  return { er, ey, bz: nr * ey - ny * er };
}

export interface FluxGrid { nr: number; ny: number; step: number; yMax: number; phi: Float32Array; er: Float32Array; ey: Float32Array; bz: Float32Array }

/** E, B and the flux function on a grid in the plane through the axis (ρ from 0 to rhoMax, y from −yMax to yMax). */
export function fluxGrid(movers: Mover[], t: number, rhoMax: number, yMax: number, step: number, into?: FluxGrid): FluxGrid {
  const nr = Math.round(rhoMax / step) + 1, ny = Math.round((2 * yMax) / step) + 1, n = nr * ny;
  const G = into && into.phi.length === n ? into : { nr, ny, step, yMax, phi: new Float32Array(n), er: new Float32Array(n), ey: new Float32Array(n), bz: new Float32Array(n) };
  // Φ is split in two so the grid never has to resolve the 1/r² spike at a charge:
  //  - each charge's Coulomb field from where it is now, whose flux is exact: q(1 − cos θ), θ measured from it;
  //  - the rest (the true field minus those), which is gentle near the charges, integrated across the grid.
  // For charges at rest the rest is zero and the lines are exact.
  const now = movers.map((m) => m.y(t));
  for (let j = 0; j < ny; j++) {
    const y = -yMax + j * step;
    let acc = 0, prev = 0;
    for (let i = 0; i < nr; i++) {
      const rho = i * step; let er = 0, ey = 0, bz = 0, eyC = 0, phiC = 0;
      movers.forEach((m, k) => {
        const dyN = y - now[k], rN = Math.max(0.01, Math.hypot(rho, dyN));
        eyC += (m.q * dyN) / (rN * rN * rN); phiC += m.q * (1 - dyN / rN);
        if (m.v === ZERO_V && m.a === ZERO_A) { const R3 = rN * rN * rN; er += (m.q * rho) / R3; ey += (m.q * dyN) / R3; return; } // at rest: Coulomb, no delay needed
        const f = lw(m, rho, y, t); er += f.er; ey += f.ey; bz += f.bz;
      });
      const p = j * nr + i, cur = (ey - eyC) * rho;
      if (i > 0) acc += ((prev + cur) / 2) * step; // trapezoid rule for ∫ (E_y − E_y,Coulomb now) ρ dρ
      prev = cur; G.phi[p] = acc + phiC; G.er[p] = er; G.ey[p] = ey; G.bz[p] = bz;
    }
  }
  return G;
}
const ZERO_V = fixed(0, 0).v, ZERO_A = fixed(0, 0).a;
/** True for a charge made with ion(): at rest for all time, so its field is plain Coulomb. */
export const isRest = (m: Mover) => m.v === ZERO_V && m.a === ZERO_A;
/** A fixed charge that the grid can treat as static (no retarded-time solve). */
export const ion = (q: number, y0: number): Mover => ({ q, y: () => y0, v: ZERO_V, a: ZERO_A });

/** Contour lines of Φ at the given levels: segments [ρ0, y0, ρ1, y1, level index, …] (marching squares). */
export function contours(G: FluxGrid, levels: number[]): number[] {
  const { nr, ny, phi, step: h, yMax } = G, out: number[] = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nr - 1; i++) {
    const a = phi[j * nr + i], b = phi[j * nr + i + 1], c = phi[(j + 1) * nr + i + 1], d = phi[(j + 1) * nr + i], x0 = i * h, y0 = -yMax + j * h;
    for (let li = 0; li < levels.length; li++) {
      const L = levels[li], pts: number[] = [];
      const e = (v1: number, v2: number, x1: number, y1: number, x2: number, y2: number) => { if ((v1 < L) !== (v2 < L)) { const f = (L - v1) / (v2 - v1); pts.push(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f); } };
      e(a, b, x0, y0, x0 + h, y0); e(b, c, x0 + h, y0, x0 + h, y0 + h); e(c, d, x0 + h, y0 + h, x0, y0 + h); e(d, a, x0, y0 + h, x0, y0);
      if (pts.length === 4) out.push(pts[0], pts[1], pts[2], pts[3], li);
      else if (pts.length === 8) out.push(pts[0], pts[1], pts[2], pts[3], li, pts[4], pts[5], pts[6], pts[7], li);
    }
  }
  return out;
}

/** Flux levels that, for a single charge q at rest, give n lines evenly spaced in angle (Φ = q(1 − cos θ)).
 *  Offset by half a step so no line sits exactly on the plane through the charge, where the grid would draw it twice. */
export const chargeLevels = (q: number, n: number) => Array.from({ length: n }, (_, k) => q * (1 - Math.cos(((k + 0.5) * Math.PI) / n)));
