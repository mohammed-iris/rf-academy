// Electric field lines around a straight wire antenna, computed from its current with the time delay included
// (retarded potentials). Pure maths, no DOM.
//
// The wire lies along y. Every field here is the same all around the wire, so the electric field lines lie in planes
// through the wire, and in such a plane they are the contour lines of a "flux function" ψ(ρ, y, t):
//   E_ρ = −(1/ρ) ∂ψ/∂y,   E_y = (1/ρ) ∂ψ/∂ρ,   with   ∂ψ/∂t = c² ρ B_φ   (from Ampère's law in empty space).
// With B_φ = −∂A_y/∂ρ and the retarded vector potential A_y = (μ0/4π) ∫ I(y', t − R/c) / R dy', integrating in time
// gives (dropping the constant μ0c²/4π):
//   ψ(ρ, y, t) = ρ² ∫ [ I(y', t − R) / R² + Q(y', t − R) / R³ ] dy',   Q = ∫ I dt (the charge that has passed),
// in units with c = 1. Far away this becomes ψ ≈ sin²θ · I(t − r) summed over the wire: the classic closed loops
// that pinch off and travel outward. Close in, the Q term gives lines that start and end on the charges.
// The magnetic field comes from the same history (retarded Biot–Savart, the Jefimenko form for a line current):
//   B_φ(ρ, y, t) = ρ ∫ [ I(y', t − R) / R³ + İ(y', t − R) / R² ] dy',
// in the same units, so that ∂ψ/∂t = ρ·B_φ and the power flow S = E × H can be formed from the two grids.
// References: Jackson, Classical Electrodynamics, §6.6 and §9.1; Smith, "Two methods of drawing the field lines of
// an oscillating dipole", American Journal of Physics 58, 1990.

export interface GridSpec { rhoMax: number; yMax: number; step: number }

export class FieldLines {
  readonly nr: number; readonly ny: number; readonly psi: Float32Array;
  /** B_φ on the grid (same units as ψ: ∂ψ/∂t = ρ B_φ) */
  readonly hphi: Float32Array;
  private src: number[];            // source positions y' along the wire (both arms)
  private du: number; private dt: number; private hist: number;
  private Ih: Float32Array; private Qh: Float32Array; // history ring: [step][cell]
  private nCells: number; private head = -1; private tHead = 0;
  private R2: Float32Array; private R3: Float32Array; private Rs: Float32Array; private rho2: Float32Array;

  /** cellsU: positions of the current cells along one arm (distance from the feed); both arms carry the same current. */
  constructor(cellsU: number[], du: number, dt: number, readonly grid: GridSpec, wireR = 0.01, keepCycles = 0) {
    this.nCells = cellsU.length; this.du = du; this.dt = dt;
    this.src = [...cellsU, ...cellsU.map((u) => -u)];
    this.nr = Math.round(grid.rhoMax / grid.step) + 1; this.ny = Math.round((2 * grid.yMax) / grid.step) + 1;
    const n = this.nr * this.ny, m = this.src.length;
    this.psi = new Float32Array(n); this.hphi = new Float32Array(n);
    this.R2 = new Float32Array(n * m); this.R3 = new Float32Array(n * m); this.Rs = new Float32Array(n * m); this.rho2 = new Float32Array(n);
    let maxR = 0;
    for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nr; i++) {
      const p = j * this.nr + i, rho = i * grid.step, y = -grid.yMax + j * grid.step;
      this.rho2[p] = rho * rho;
      for (let k = 0; k < m; k++) {
        const R = Math.max(wireR, Math.hypot(rho, y - this.src[k])), q = p * m + k;
        this.R2[q] = 1 / (R * R); this.R3[q] = 1 / (R * R * R); this.Rs[q] = R / dt; maxR = Math.max(maxR, R);
      }
    }
    this.hist = Math.ceil((maxR + keepCycles) / dt) + 3; // keepCycles: extra history, to look back in time
    this.Ih = new Float32Array(this.hist * this.nCells); this.Qh = new Float32Array(this.hist * this.nCells);
  }

  /** Forget the history (switch off). */
  reset() { this.head = -1; this.tHead = 0; this.Ih.fill(0); this.Qh.fill(0); this.psi.fill(0); }

  /** Record one time step: the current and the charge passed in each cell of one arm, at time t. */
  push(I: ArrayLike<number>, Q: ArrayLike<number>, t: number) {
    this.head = (this.head + 1) % this.hist; this.tHead = t;
    const o = this.head * this.nCells;
    for (let c = 0; c < this.nCells; c++) { this.Ih[o + c] = I[c]; this.Qh[o + c] = Q[c]; }
  }

  /** Compute ψ on the grid at time t (at most one step after the last push; earlier times are interpolated). */
  compute(t: number) {
    const { nr, ny, psi, hphi, R2, R3, Rs, rho2, hist, nCells, Ih, Qh } = this, m = this.src.length, lag0 = (this.tHead - t) / this.dt, idt = 1 / this.dt;
    for (let p = 0; p < nr * ny; p++) {
      let s = 0, h = 0;
      for (let k = 0; k < m; k++) {
        const q = p * m + k, back = lag0 + Rs[q]; // steps back from the newest record
        const b0 = Math.floor(back), f = back - b0;
        if (b0 + 1 >= hist || this.head < 0) continue;
        const c = k % nCells, i0 = ((this.head - b0) % hist + hist) % hist, i1 = (i0 - 1 + hist) % hist;
        const a0 = Ih[i0 * nCells + c], a1 = Ih[i1 * nCells + c];
        const I = a0 * (1 - f) + a1 * f, Q = Qh[i0 * nCells + c] * (1 - f) + Qh[i1 * nCells + c] * f, Id = (a0 - a1) * idt;
        s += I * R2[q] + Q * R3[q];
        h += I * R3[q] + Id * R2[q];
      }
      psi[p] = rho2[p] * s * this.du;
      hphi[p] = Math.sqrt(rho2[p]) * h * this.du;
    }
    return psi;
  }

  /** Electric field (E_ρ, E_y) and magnetic field B_φ at grid point (i, j), from the last compute(). */
  field(i: number, j: number) {
    const { nr, ny, psi, grid } = this, h = grid.step, rho = Math.max(i, 0.5) * h;
    const ip = Math.min(nr - 1, i + 1), im = Math.max(0, i - 1), jp = Math.min(ny - 1, j + 1), jm = Math.max(0, j - 1);
    const dPdr = (psi[j * nr + ip] - psi[j * nr + im]) / ((ip - im) * h), dPdy = (psi[jp * nr + i] - psi[jm * nr + i]) / ((jp - jm) * h);
    return { er: -dPdy / rho, ey: dPdr / rho, h: this.hphi[j * nr + i] };
  }

  /** Contour lines of ψ at the given levels (marching squares). Returns segments as [ρ0, y0, ρ1, y1, level index, …]. */
  contours(levels: number[]): number[] {
    const { nr, ny, psi, grid } = this, out: number[] = [], h = grid.step;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nr - 1; i++) {
      const a = psi[j * nr + i], b = psi[j * nr + i + 1], c = psi[(j + 1) * nr + i + 1], d = psi[(j + 1) * nr + i];
      const x0 = i * h, y0 = -grid.yMax + j * h;
      levels.forEach((L, li) => {
        const pts: number[] = [];
        const edge = (v1: number, v2: number, x1: number, y1: number, x2: number, y2: number) => {
          if ((v1 < L) !== (v2 < L)) { const f = (L - v1) / (v2 - v1); pts.push(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f); }
        };
        edge(a, b, x0, y0, x0 + h, y0); edge(b, c, x0 + h, y0, x0 + h, y0 + h); edge(c, d, x0 + h, y0 + h, x0, y0 + h); edge(d, a, x0, y0 + h, x0, y0);
        if (pts.length === 4) out.push(pts[0], pts[1], pts[2], pts[3], li);
        else if (pts.length === 8) out.push(pts[0], pts[1], pts[2], pts[3], li, pts[4], pts[5], pts[6], pts[7], li);
      });
    }
    return out;
  }
}

/** Keep only what is above the ground plane y = 0. Segments are [r0, y0, r1, y1, level] runs of 5; one that crosses
 *  the plane is cut exactly at y = 0, so a line ends on the ground instead of stopping a grid cell short. */
export function clipAtGround(seg: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let i = 0; i + 4 < seg.length; i += 5) {
    let [r0, y0, r1, y1] = [seg[i], seg[i + 1], seg[i + 2], seg[i + 3]];
    if (y0 < 0 && y1 < 0) continue;
    if (y0 < 0) { const k = y0 / (y0 - y1); r0 += (r1 - r0) * k; y0 = 0; }
    else if (y1 < 0) { const k = y1 / (y1 - y0); r1 += (r0 - r1) * k; y1 = 0; }
    out.push(r0, y0, r1, y1, seg[i + 4]);
  }
  return out;
}
