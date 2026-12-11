import { describe, expect, it } from "vitest";
import { FieldLines } from "../src/fieldlines";

describe("field lines (retarded flux function)", () => {
  // a short wire, 0.02 λ each side, carrying I = cos 2πt, sampled 200 times a cycle
  const dt = 1 / 200, cells = [0.005, 0.015], f = new FieldLines(cells, 0.01, dt, { rhoMax: 0.6, yMax: 0.6, step: 0.05 }, 0.01, 1.2);
  let t = 0;
  for (let k = 0; k < 600; k++) { t = k * dt; const I = Math.cos(2 * Math.PI * t), Q = Math.sin(2 * Math.PI * t) / (2 * Math.PI); f.push([I, I], [Q, Q], t); }
  const at = (rho: number, y: number) => { const i = Math.round(rho / 0.05), j = Math.round((y + 0.6) / 0.05); return f.psi[j * f.nr + i]; };
  it("follows sin²θ around a short dipole: at 30° from the wire it is a quarter of the value at 90°", () => {
    let a90 = 0, a30 = 0;
    for (let s = 0; s < 40; s++) { f.compute(t - s * 5 * dt); a90 = Math.max(a90, Math.abs(at(0.5, 0))); a30 = Math.max(a30, Math.abs(at(0.25, 0.433))); }
    expect(a30 / a90).toBeCloseTo(0.25, 1);
  });
  it("is zero on the axis of the wire, where no field line can cross", () => {
    f.compute(t);
    expect(Math.abs(at(0, 0.5))).toBe(0);
  });
  it("draws a contour where ψ crosses a level", () => {
    f.compute(t);
    const max = Math.max(...Array.from(f.psi).map(Math.abs));
    expect(f.contours([max / 2, -max / 2]).length).toBeGreaterThan(0);
  });
});

describe("magnetic field and power from the same history", () => {
  const dt = 1 / 200, f = new FieldLines([0.005, 0.015], 0.01, dt, { rhoMax: 0.6, yMax: 0.6, step: 0.05 }, 0.01, 1.2);
  let t = 0;
  for (let k = 0; k < 600; k++) { t = k * dt; const I = Math.cos(2 * Math.PI * t), Q = Math.sin(2 * Math.PI * t) / (2 * Math.PI); f.push([I, I], [Q, Q], t); }
  const idx = (rho: number, y: number) => [Math.round(rho / 0.05), Math.round((y + 0.6) / 0.05)] as const;
  it("obeys ∂ψ/∂t = ρ·B_φ (Ampère's law in empty space)", () => {
    const [i, j] = idx(0.4, 0.2), p = j * f.nr + i;
    let worst = 0, amp = 0;
    for (let s = 0; s < 20; s++) { const tt = t - 0.26 + s * 0.012; f.compute(tt); const a = f.psi[p]; f.compute(tt + dt); const d = (f.psi[p] - a) / dt, rb = 0.4 * f.hphi[p]; worst = Math.max(worst, Math.abs(d - rb)); amp = Math.max(amp, Math.abs(rb)); }
    expect(worst / amp).toBeLessThan(0.04); // within 4% of the swing (finite differences in time)
  });
  it("carries power outward on average: S = E × H points away from the antenna", () => {
    const [i, j] = idx(0.5, 0); let sr = 0;
    for (let s = 0; s < 40; s++) { f.compute(t - s * 5 * dt); const e = f.field(i, j); sr += -e.ey * e.h; } // S_ρ = −E_y H_φ
    expect(sr).toBeGreaterThan(0);
  });
});

describe("monopole over ground (image theory)", () => {
  it("cuts a segment at the plane y = 0 and drops what is below it", async () => {
    const { clipAtGround } = await import("../src/fieldlines");
    const out = clipAtGround([0.2, -0.1, 0.4, 0.3, 7, 0.5, -0.2, 0.6, -0.1, 3, 0.1, 0.2, 0.1, 0.4, 1]);
    expect(out).toHaveLength(10);
    expect(out.slice(0, 5)).toEqual([0.25, 0, 0.4, 0.3, 7]); // crossing at y = 0 exactly
    expect(out.slice(5)).toEqual([0.1, 0.2, 0.1, 0.4, 1]);   // untouched
  });
  it("has E along the axis on the midplane, so every line meets the ground at a right angle", () => {
    const dt = 1 / 200, f = new FieldLines([0.005, 0.015], 0.01, dt, { rhoMax: 0.6, yMax: 0.6, step: 0.05 }, 0.01, 1.2);
    let t = 0;
    for (let k = 0; k < 600; k++) { t = k * dt; const I = Math.cos(2 * Math.PI * t), Q = Math.sin(2 * Math.PI * t) / (2 * Math.PI); f.push([I, I], [Q, Q], t); }
    for (const s of [0, 3, 7, 11]) { f.compute(t - s * 10 * dt); const g = f.field(8, 12); expect(Math.abs(g.er)).toBeLessThan(1e-6 * Math.max(1e-12, Math.abs(g.ey)) + 1e-9); }
  });
});
