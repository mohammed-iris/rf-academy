// Bench main view: perspective 3D of a dipole or a monopole over ground, with the radiation pattern, wavefront
// ripples on cut planes, magnetic-field rings, the feed line and a clicked E/H probe. Canvas 2D with a small
// hand-written projection. The field is the sum of short current pieces (far-zone terms), sampled into one table
// E(ρ, z) because it does not depend on the angle around the wire.
import { dipole, dipolePattern } from "../chain";

export interface View3DState {
  lWl: number; monopole: boolean; label: string;
  layers: { waves: boolean; hrings: boolean; pattern: boolean; regions: boolean; planes: boolean };
  cutH: number; cutV: number; // horizontal cut height and vertical cut offset, in wavelengths
  stage?: string; // the stage being edited: others fade so it stands out
}
type Col = (name: string, a?: number) => string;

const TAU = Math.PI * 2, NRH = 80, NZ = 96, RHMAX = 2.2;

export function bench3d(cv: HTMLCanvasElement, col: Col) {
  const g = cv.getContext("2d")!;
  let az = 0.7, el = 0.42, zoom = 1, cph = 1, sph = 0, key = "", W = 300, H = 300;
  let cam: [number, number, number] = [0, 0, 0], goal: { zoom: number; at: [number, number, number]; az?: number } | null = null;
  let probe: [number, number, number] | null = null, pts: { x: number; y: number; c: [number, number, number] }[] = [];
  const T = { C: new Float32Array(NRH * NZ), S: new Float32Array(NRH * NZ), zlo: -1.7, zhi: 1.7, scale: 1 };
  let Fm = 1, P = 1;

  function table(s: View3DState) {
    const k = `${s.monopole}${s.lWl.toFixed(4)}`;
    if (k === key) return;
    key = k;
    const L = s.monopole ? 2 * s.lWl : s.lWl;
    let p = 0; Fm = 0;
    for (let i = 0; i <= 360; i++) { const t = (i * Math.PI) / 360, f = Math.abs(dipolePattern(t, L)); Fm = Math.max(Fm, f); p += f * f * Math.sin(t) * (Math.PI / 360); }
    P = p || 1;
    T.scale = (s.monopole ? Math.SQRT2 : 1) / Math.sqrt(P);
    T.zlo = s.monopole ? 0 : -1.7; T.zhi = s.monopole ? 2.5 : 1.7;
    const n = Math.max(6, Math.min(48, Math.ceil(L / 0.05))), dz = L / n, zs: number[] = [], cur: number[] = [];
    for (let k2 = 0; k2 < n; k2++) { zs.push(-L / 2 + (k2 + 0.5) * dz); cur.push(Math.sin(Math.PI * L - TAU * Math.abs(zs[k2])) * dz); }
    for (let j = 0; j < NZ; j++) {
      const z = T.zlo + (j / (NZ - 1)) * (T.zhi - T.zlo);
      for (let i = 0; i < NRH; i++) {
        const rho = (i / (NRH - 1)) * RHMAX;
        let c = 0, sn = 0;
        for (let k2 = 0; k2 < n; k2++) {
          const d = z - zs[k2], R = Math.max(0.04, Math.hypot(rho, d)), w = (cur[k2] * (rho / R)) / R, a = TAU * R;
          c += w * Math.cos(a); sn += w * Math.sin(a);
        }
        T.C[j * NRH + i] = c; T.S[j * NRH + i] = sn;
      }
    }
  }
  /** Relative far-zone E (equal radiated power) at distance rho from the wire and height z, at the current phase. */
  function E(rho: number, z: number) {
    let fr = (rho / RHMAX) * (NRH - 1), fz = ((z - T.zlo) / (T.zhi - T.zlo)) * (NZ - 1);
    fr = Math.min(Math.max(fr, 0), NRH - 1.001); fz = Math.min(Math.max(fz, 0), NZ - 1.001);
    const i = fr | 0, j = fz | 0, a = fr - i, b = fz - j, k = j * NRH + i, C = T.C, S = T.S;
    const cc = (C[k] * (1 - a) + C[k + 1] * a) * (1 - b) + (C[k + NRH] * (1 - a) + C[k + NRH + 1] * a) * b;
    const ss = (S[k] * (1 - a) + S[k + 1] * a) * (1 - b) + (S[k + NRH] * (1 - a) + S[k + NRH + 1] * a) * b;
    return (cc * cph + ss * sph) * T.scale;
  }
  const tint = (e: number, alpha: number) => { const v = Math.tanh(e * 3); return col(v >= 0 ? "--b-ctl" : "--b-obs", Math.abs(v) * alpha); };

  function draw(s: View3DState, phase: number) {
    table(s);
    cph = Math.cos(phase); sph = Math.sin(phase);
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth || 300; H = cv.clientHeight || 300;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (goal) { // ease the camera toward the stage being edited
      const k = 0.08; zoom += (goal.zoom - zoom) * k; for (let i = 0; i < 3; i++) cam[i] += (goal.at[i] - cam[i]) * k;
      if (goal.az !== undefined) { let d = ((goal.az - az + Math.PI) % TAU + TAU) % TAU - Math.PI; az += d * k; if (Math.abs(d) < 0.002) goal.az = undefined; }
      if (Math.abs(goal.zoom - zoom) < 0.003) zoom = goal.zoom;
    }
    const L = s.lWl, mono = s.monopole, lod = zoom >= 2.8 ? 2 : zoom >= 1.5 ? 1 : 0;
    const cz = mono ? 0.55 : 0, ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
    const Fc = 1.7 * Math.min(W, H) * zoom, D = 6;
    const pr = (x: number, y: number, z: number): [number, number, number] => {
      x -= cam[0]; y -= cam[1]; z -= cz + cam[2]; const x1 = x * ca - y * sa, y1 = x * sa + y * ca, dep = D + y1 * ce - z * se, k = Fc / dep;
      return [W / 2 + x1 * k, H / 2 - (y1 * se + z * ce) * k, dep];
    };
    const line = (pts2: [number, number, number][], c: string, w: number, dash?: number[]) => {
      g.beginPath(); pts2.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.setLineDash(dash ?? []); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); g.setLineDash([]);
    };
    const ring = (r: number, z: number) => { const a: [number, number, number][] = []; for (let i = 0; i <= 64; i++) a.push(pr(r * Math.cos((i / 64) * TAU), r * Math.sin((i / 64) * TAU), z)); return a; };
    const label = (t: string, x: number, y: number, c = col("--ink")) => {
      g.font = '500 12px "IBM Plex Sans", system-ui, sans-serif'; const w = g.measureText(t).width;
      g.fillStyle = col("--panel", 0.85); g.fillRect(x - 4, y - 12, w + 8, 17); g.fillStyle = c; g.fillText(t, x, y);
    };
    const zb = mono ? 0 : -L / 2, zt = mono ? L : L / 2;

    if (mono) {
      g.beginPath(); ring(1.6, 0).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.fillStyle = col("--mut", 0.12); g.fill(); g.strokeStyle = col("--mut", 0.5); g.lineWidth = 1; g.stroke();
      line([pr(0, 0, 0), pr(0, 0, -L)], col("--ink", 0.35), 3, [5, 5]);
    }

    // wavefront ripples on the cut planes, the far plane first
    const zl = mono ? 0 : -1.5, zh = mono ? 2.2 : 1.5;
    const hPlane = () => {
      for (let k = 0; k < 36; k++) {
        const r0 = (k / 36) * 1.5, r1 = ((k + 1) / 36) * 1.5, a = ring(r1, s.cutH), b = ring(r0, s.cutH).reverse();
        g.beginPath(); [...a, ...b].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.fillStyle = tint(E((r0 + r1) / 2, s.cutH), 0.7); g.fill();
      }
      line(ring(1.5, s.cutH), col("--ink", 0.5), 1, [6, 4]);
    };
    const vPlane = () => {
      const N = 30;
      for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
        const x0 = -1.5 + (ix / N) * 3, x1 = x0 + 3 / N, z0 = zl + (iz / N) * (zh - zl), z1 = z0 + (zh - zl) / N;
        const q = [pr(x0, s.cutV, z0), pr(x1, s.cutV, z0), pr(x1, s.cutV, z1), pr(x0, s.cutV, z1)];
        g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
        const c = tint(E(Math.hypot((x0 + x1) / 2, s.cutV), (z0 + z1) / 2), 0.6); g.fillStyle = c; g.fill(); g.strokeStyle = c; g.lineWidth = 0.5; g.stroke();
      }
      line([pr(-1.5, s.cutV, zl), pr(1.5, s.cutV, zl), pr(1.5, s.cutV, zh), pr(-1.5, s.cutV, zh), pr(-1.5, s.cutV, zl)], col("--ink", 0.5), 1, [6, 4]);
    };
    const quiet = s.stage === "feed" || s.stage === "signal";
    if (quiet) g.globalAlpha = 0.25;
    const planes: [number, () => void][] = [];
    if (s.layers.waves) planes.push([pr(0, 0, s.cutH)[2], hPlane]);
    if (s.layers.planes) planes.push([pr(0, s.cutV, (zl + zh) / 2)[2], vPlane]);
    planes.sort((a, b) => b[0] - a[0]).forEach((p) => p[1]());

    // radiation pattern: a quad mesh sorted back to front
    if (s.layers.pattern) {
      const NT = lod ? 56 : 36, NP = lod ? 48 : 32, end = mono ? Math.PI / 2 : Math.PI, Lt = mono ? 2 * L : L;
      const V: [number, number, number][] = [];
      for (let i = 0; i <= NT; i++) {
        const th = (i / NT) * end, r = Math.abs(dipolePattern(th, Lt)) / (Fm || 1);
        for (let j = 0; j <= NP; j++) { const ph = (j / NP) * TAU; V.push(pr(r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th))); }
      }
      const quads: [number, number][] = [];
      for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j; quads.push([a, (V[a][2] + V[a + 1][2] + V[a + NP + 1][2] + V[a + NP + 2][2]) / 4]); }
      quads.sort((a, b) => b[1] - a[1]);
      g.lineWidth = 0.6;
      const fa = (s.layers.waves || s.layers.planes ? 0.07 : 0.18) * (quiet ? 0.4 : 1);
      for (const [a] of quads) {
        const q = [V[a], V[a + 1], V[a + NP + 2], V[a + NP + 1]];
        g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
        g.fillStyle = col("--b-ctl", fa); g.fill(); g.strokeStyle = col("--b-ctl", quiet ? 0.12 : 0.32); g.stroke();
      }
    }

    g.globalAlpha = 1;
    // near / far field boundary: 2D²/λ for the antenna, at least λ/2π for a short one (radians-sphere)
    if (s.layers.regions) {
      const Dm = mono ? 2 * L : L, r = Math.max(2 * Dm * Dm, 1 / TAU);
      line(ring(Math.min(r, 2.1), 0), col("--ink", 0.35), 1, [2, 6]);
      if (lod >= 1) { const p = pr(Math.min(r, 2.1), 0, 0); label(`far field beyond ${r.toFixed(2)} λ`, p[0] + 6, p[1]); }
    }

    // feed line: coax from the feed point to the radio
    const cable: [number, number, number][] = mono ? [pr(0, 0, 0), pr(0, 0, -0.9)] : [pr(0, 0, 0), pr(0.5, 0, 0), pr(0.5, 0, -1.4)];
    const thick = quiet ? 10 : 6; line(cable, col("--mut"), thick);
    g.lineDashOffset = -(phase * 9) % 30; line(cable, col("--b-ctl", 0.9), quiet ? 3 : 2, [10, 8]); g.lineDashOffset = 0;
    if (lod >= 1) { const p = cable[cable.length - 1]; label("feed line (coax)", p[0] + 8, p[1]); }

    // wire and feed point
    line([pr(0, 0, zb), pr(0, 0, zt)], col("--ink"), 4.5);
    const fp = pr(0, 0, 0); g.beginPath(); g.arc(fp[0], fp[1], 5, 0, TAU); g.fillStyle = col("--panel"); g.fill(); g.strokeStyle = col("--ink"); g.lineWidth = 2; g.stroke();
    // subtle offset label: antenna type and length, joined to the wire tip by a thin leader
    const tip = pr(0, 0, zt), tag = [tip[0] + 70, tip[1] - 34];
    g.strokeStyle = col("--mut", 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(tip[0] + 3, tip[1] - 2); g.lineTo(tag[0] - 4, tag[1] + 4); g.stroke();
    label(s.label, tag[0], tag[1], col("--mut"));

    // current on the wire (closer zoom), λ/4 ticks and values (close up)
    const Lt = mono ? 2 * L : L, I = (z: number) => Math.sin(Math.PI * Lt - TAU * Math.abs(z));
    if (lod >= 1) for (let i = 0; i <= 8; i++) {
      const z = zb + ((zt - zb) * i) / 8, v = I(z) * cph; if (Math.abs(v) < 0.05) continue;
      line([pr(0.08, 0, z), pr(0.08, 0, z + 0.28 * v)], col("--ink", 0.75), 2);
    }
    if (lod >= 2) {
      for (let q = Math.ceil(zb * 4 - 1e-6); q / 4 <= zt + 1e-6; q++) { const a = pr(-0.05, 0, q / 4), b = pr(0.05, 0, q / 4); line([a, b], col("--mut"), 1.5); }
      const fv = pr(0.18, 0, 0); label(`I at feed ${(I(0) * cph >= 0 ? "+" : "") + (I(0) * cph).toFixed(2)}`, fv[0] + 10, fv[1]);
    }

    // magnetic field: closed rings around the wire, arrowheads turn round every half cycle
    if (s.layers.hrings && !quiet) {
      const hz = mono ? [0.2, 0.5, 0.8, 1.1] : [-0.6, -0.3, 0.3, 0.6], hr = lod ? [0.25, 0.55, 0.9, 1.3] : [0.5, 1.0];
      for (const r of hr) for (const z of hz) {
        const v = Math.tanh(E(r, z) * 3), a = Math.abs(v); if (a < 0.05) continue;
        line(ring(r, z), col("--b-obs", 0.2 + 0.7 * a), 1.2 + 1.6 * a);
        const sd = v > 0 ? 1 : -1;
        for (let u = 0; u < 4; u++) {
          const an = (u * Math.PI) / 2 + 0.4, p0 = pr(r * Math.cos(an), r * Math.sin(an), z), p1 = pr(r * Math.cos(an + 0.2 * sd), r * Math.sin(an + 0.2 * sd), z);
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dl = Math.hypot(dx, dy); if (dl < 0.5) continue;
          const ex = dx / dl, ey = dy / dl, h = 5;
          g.beginPath(); g.moveTo(p1[0] + ex * h, p1[1] + ey * h); g.lineTo(p1[0] - ex * h - ey * h, p1[1] - ey * h + ex * h); g.lineTo(p1[0] - ex * h + ey * h, p1[1] - ey * h - ex * h); g.closePath();
          g.fillStyle = col("--b-obs", 0.3 + 0.7 * a); g.fill();
        }
      }
    }

    // clickable sample dots, and the E (along θ) and H (around the wire) arrows at the clicked one
    pts = [];
    const zs = mono ? [0.15, 0.6, 1.05, 1.5] : [-0.9, -0.45, 0, 0.45, 0.9];
    [0.4, 0.8, 1.2].forEach((r, k) => { for (let j = 0; j < 6; j++) for (const z of zs) { const ph = (j / 6) * TAU + k * 0.3, p = pr(r * Math.cos(ph), r * Math.sin(ph), z); pts.push({ x: p[0], y: p[1], c: [r, ph, z] }); } });
    g.fillStyle = col("--mut", 0.45);
    for (const p of pts) { g.beginPath(); g.arc(p.x, p.y, 2, 0, TAU); g.fill(); }
    if (probe) {
      const [r, ph, z] = probe, X = r * Math.cos(ph), Y = r * Math.sin(ph), e = E(r, z), v = Math.tanh(e * 3), m = Math.sign(v || 1) * Math.max(0.35, Math.abs(v));
      const R = Math.hypot(r, z), th: [number, number, number] = [(z / R) * Math.cos(ph), (z / R) * Math.sin(ph), -r / R], hd: [number, number, number] = [-Math.sin(ph), Math.cos(ph), 0];
      const p0 = pr(X, Y, z); g.beginPath(); g.arc(p0[0], p0[1], 7, 0, TAU); g.strokeStyle = col("--ink"); g.lineWidth = 2; g.stroke();
      const arrow = (d: [number, number, number], c: string) => {
        const b = pr(X + d[0] * 0.55 * m, Y + d[1] * 0.55 * m, z + d[2] * 0.55 * m); line([p0, b], c, 3.5);
        const dx = b[0] - p0[0], dy = b[1] - p0[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
        line([b, [b[0] - ux * 9 + uy * 5, b[1] - uy * 9 - ux * 5, 0]], c, 3.5); line([b, [b[0] - ux * 9 - uy * 5, b[1] - uy * 9 + ux * 5, 0]], c, 3.5);
        return b;
      };
      const eb = arrow(th, col("--b-ctl")), hb = arrow(hd, col("--b-obs"));
      label(`E ${e >= 0 ? "+" : ""}${e.toFixed(2)}`, eb[0] + 8, eb[1], col("--b-ctl"));
      label(`H ${e >= 0 ? "+" : ""}${e.toFixed(2)}`, hb[0] + 8, hb[1] + 16, col("--b-obs"));
    }
    return lod;
  }

  // drag to orbit, wheel or pinch to zoom, click to probe
  const ptr = new Map<number, [number, number]>();
  let down: [number, number] | null = null, pinch0 = 0, zoom0 = 1, dragging = false;
  const onDown = (e: PointerEvent) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); down = [e.clientX, e.clientY]; dragging = true; cv.setPointerCapture?.(e.pointerId);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = zoom; } };
  const onMove = (e: PointerEvent) => {
    const p = ptr.get(e.pointerId); if (!p) return;
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; if (pinch0) zoom = Math.min(6, Math.max(0.6, (zoom0 * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch0)); return; }
    if (Math.hypot(e.clientX - (down?.[0] ?? 0), e.clientY - (down?.[1] ?? 0)) > 4) goal = null;
    az += (e.clientX - p[0]) * 0.01; el = Math.min(1.5, Math.max(0.06, el + (e.clientY - p[1]) * 0.01));
  };
  const onUp = (e: PointerEvent) => {
    if (e.type === "pointerup" && down && ptr.size === 1 && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best: (typeof pts)[number] | null = null, bd = 1e9;
      for (const p of pts) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
      probe = best && bd < 30 ? best.c : null;
    }
    ptr.delete(e.pointerId); if (!ptr.size) dragging = false;
  };
  const onWheel = (e: WheelEvent) => { e.preventDefault(); goal = null; zoom = Math.min(6, Math.max(0.6, zoom * Math.exp(-e.deltaY * 0.0015))); };
  cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove);
  cv.addEventListener("pointerup", onUp); cv.addEventListener("pointercancel", onUp);
  cv.addEventListener("wheel", onWheel, { passive: false });

  return {
    draw,
    zoomBy(f: number) { goal = null; zoom = Math.min(6, Math.max(0.6, zoom * f)); },
    /** Move the camera to a stage: the feed point (signal), the cable (feed), the antenna, or wide (path). */
    focus(stage: string, mono: boolean) {
      goal = stage === "feed" ? { zoom: 2.2, at: mono ? [0, 0, -0.45] : [0.4, 0, -0.55], az: 0.35 }
        : stage === "signal" ? { zoom: 1.6, at: mono ? [0, 0, -0.3] : [0.2, 0, -0.2] }
        : stage === "path" ? { zoom: 0.72, at: [0, 0, 0] } : { zoom: 1, at: [0, 0, 0] };
    },
    reset() { zoom = 1; az = 0.7; el = 0.42; probe = null; },
    spin(d: number) { if (!dragging) az += d; },
    get zoom() { return zoom; },
    get probe() { return probe; },
    metrics: (s: View3DState) => dipole(s.monopole ? 2 * s.lWl : s.lWl, s.monopole),
    destroy() { cv.removeEventListener("pointerdown", onDown); cv.removeEventListener("pointermove", onMove); cv.removeEventListener("pointerup", onUp); cv.removeEventListener("pointercancel", onUp); cv.removeEventListener("wheel", onWheel); },
  };
}
