import { describe, expect, it } from "vitest";
import { FieldLines } from "../src/fieldlines";

describe("field lines (retarded flux function)", () => {
  // a short wire, 0.02 λ each side, carrying I = cos 2πt, sampled 200 times a cycle
  const dt = 1 / 200, cells = [0.005, 0.015], f = new FieldLines(cells, 0.01, dt, { rhoMax: 0.6, yMax: 0.6, step: 0.05 });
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
