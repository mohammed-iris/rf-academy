import { describe, expect, it } from "vitest";
import { fluxGrid, ion, lw, shaker, type Mover } from "../src/core/charges";

describe("point charges with the light-speed delay (Liénard–Wiechert)", () => {
  it("a charge at rest: Coulomb's law, 1/r²", () => {
    const f = lw(shaker(1, 0, 0), 0.3, 0.4, 5);
    expect(Math.hypot(f.er, f.ey)).toBeCloseTo(1 / 0.25, 6);
  });
  it("a charge at rest: flux is q(1 − cos θ) on both sides, so the lines are straight and even", () => {
    const G = fluxGrid([ion(1, 0)], 0, 1, 1, 0.05);
    const at = (rho: number, y: number) => G.phi[Math.round((y + 1) / 0.05) * G.nr + Math.round(rho / 0.05)];
    for (const [rho, y] of [[0.5, 0.5], [0.5, -0.5], [0.3, -0.8], [0.8, 0.2]]) expect(at(rho, y)).toBeCloseTo(1 - y / Math.hypot(rho, y), 1);
  });
  it("gliding steadily, the field points away from where the charge is now (Purcell)", () => {
    const v = 0.3, glide: Mover = { q: 1, y: (t) => -1 + v * t, v: () => v, a: () => 0 };
    const t = 4, f = lw(glide, 0.6, 0.5, t), now = glide.y(t); // the charge is now at y = 0.2
    const dirE = Math.atan2(f.ey, f.er), dirNow = Math.atan2(0.5 - now, 0.6);
    expect(dirE).toBeCloseTo(dirNow, 3);
  });
  it("shaking: far away the ripple field fades as 1/r and is zero along the line of shaking", () => {
    const m = shaker(1, 0, 0.02, 1, -20);
    // the sideways (transverse) part at the equator is E_y; its swing over a cycle
    const swing = (rho: number, y: number, k: "ey" | "er") => { let lo = Infinity, hi = -Infinity; for (let s = 0; s < 80; s++) { const v = lw(m, rho, y, s / 80)[k]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return (hi - lo) / 2; };
    const a1 = swing(2, 0, "ey"), a2 = swing(4, 0, "ey"), axis = swing(0, 4, "er");
    expect(a1 / a2).toBeGreaterThan(1.8); expect(a1 / a2).toBeLessThan(2.3); // mostly 1/r, a little 1/r² left
    expect(axis).toBeLessThan(1e-9);
  });
  it("an electron and its ion: far away the straight parts cancel", () => {
    const e = ion(-1, 0.02), p = ion(1, 0);
    const one = Math.abs(lw(e, 3, 0, 0).er), both = Math.abs(lw(e, 3, 0, 0).er + lw(p, 3, 0, 0).er);
    expect(both / one).toBeLessThan(0.01);
  });
  it("grids add: ions computed once plus moving charges equals the whole", async () => {
    const { fluxGrid, ion, shaker, isRest } = await import("../src/core/charges");
    const ms = [ion(1, 0.1), shaker(-1, 0.1, 0.05), ion(1, -0.1), shaker(-1, -0.1, 0.03)];
    const all = fluxGrid(ms, 1.3, 1, 1, 0.05), a = fluxGrid(ms.filter(isRest), 0, 1, 1, 0.05), b = fluxGrid(ms.filter((m) => !isRest(m)), 1.3, 1, 1, 0.05);
    let worst = 0; for (let p = 0; p < all.phi.length; p++) worst = Math.max(worst, Math.abs(all.phi[p] - a.phi[p] - b.phi[p]), Math.abs(all.ey[p] - a.ey[p] - b.ey[p]));
    expect(worst).toBeLessThan(1e-3);
  });
});
