// Story chapter 1: one electron and its field lines, in perspective.
// Each field line is drawn the way Purcell draws it: a point at distance r from the charge carries news from the
// retarded time t − r/c, so it points away from where the charge would be now if it had kept that earlier velocity:
//   P(r) = x(t_r) + v(t_r)·r/c + r·n̂,   t_r = t − r/c.
// A charge at rest or gliding steadily gives straight lines; a change of motion leaves a shell of bent lines that
// travels outward at c. The speed of light is slowed so the shell is visible.
export type Motion = "still" | "shake" | "glide" | "wiggle";
type Col = (name: string, a?: number) => string;

const TAU = Math.PI * 2, C = 1.1; // scene units per second (slowed light)

export function electron(cv: HTMLCanvasElement, col: Col) {
  const g = cv.getContext("2d")!;
  let az = 0.55, el = 0.32, t = 0, start = 0, motion: Motion = "shake", rate = 0.6, plane = true, repeat = true;
  const dirs: [number, number, number][] = [];
  const n = 26, golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) { const z = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - z * z), a = golden * i; dirs.push([r * Math.cos(a), r * Math.sin(a), z]); }
  const flat: [number, number, number][] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.1; flat.push([Math.cos(a), 0, Math.sin(a)]); }

  /** Position and velocity of the charge along x at time s (seconds since the motion started). */
  function xv(s: number): [number, number] {
    if (s < 0 || motion === "still") return [0, 0];
    if (motion === "shake") { // one smooth out-and-back of 0.08 units in 0.8 s; top speed stays near 0.3 c
      const d = 0.8, a = 0.04; if (s > d) return [0, 0];
      const p = (TAU * s) / d; return [a * (1 - Math.cos(p)), (a * TAU * Math.sin(p)) / d];
    }
    if (motion === "glide") { const v = 0.3 * C, x0 = -0.6; return [x0 + v * s, v]; }
    const w = TAU * rate, A = Math.min(0.1, (0.3 * C) / w); // keep the top speed under a third of the speed of light
    return [A * Math.sin(w * s), A * w * Math.cos(w * s)];
  }

  function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 300, H = cv.clientHeight || 200;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el), F = Math.min(W, H) * 2.1, D = 6;
    const pr = (x: number, y: number, z: number): [number, number, number] => {
      const x1 = x * ca - y * sa, y1 = x * sa + y * ca, dep = D + y1 * ce - z * se, k = F / dep;
      return [W / 2 + x1 * k, H / 2 - (y1 * se + z * ce) * k, dep];
    };
    const s = t - start;
    // floor rings for depth
    g.strokeStyle = col("--line"); g.lineWidth = 1;
    for (const rr of [1.2, 2, 2.8]) { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, p = pr(rr * Math.cos(a), rr * Math.sin(a), -1.3); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
    // field lines, far ones fainter
    const set = plane ? flat : dirs;
    const lines = set.map((d) => {
      const pts: [number, number, number][] = [];
      for (let r = 0.1; r <= 4; r += 0.025) { const [x, v] = xv(s - r / C); pts.push(pr(x + (v * r) / C + r * d[0], r * d[1], r * d[2])); }
      return { pts, dep: pts[10][2] };
    }).sort((a, b) => b.dep - a.dep);
    for (const L of lines) {
      g.beginPath(); L.pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.strokeStyle = col("--b-obs", Math.min(0.95, Math.max(0.25, 1.4 - (L.dep - 5) * 0.6))); g.lineWidth = 1.6; g.stroke();
    }
    // the travelling shell after a single shake
    if (motion === "shake" && s > 0) {
      const r = C * (s - 0.4); // the shell sits where the news of the mid-shake has reached
      if (r > 0.1 && r < 4) { const c0 = pr(0, 0, 0), e = pr(r * ca, -r * sa, 0); g.beginPath(); g.arc(c0[0], c0[1], Math.hypot(e[0] - c0[0], e[1] - c0[1]), 0, TAU); g.setLineDash([5, 6]); g.strokeStyle = col("--b-ctl", 0.6); g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); }
    }
    // the electron
    const [x] = xv(s), e = pr(x, 0, 0);
    g.beginPath(); g.arc(e[0], e[1], 9, 0, TAU); g.fillStyle = col("--b-ctl"); g.fill();
    g.fillStyle = col("--bg"); g.fillRect(e[0] - 4, e[1] - 1, 8, 2);
  }

  // drag to orbit
  let drag: [number, number] | null = null;
  const down = (e: PointerEvent) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture?.(e.pointerId); };
  const move = (e: PointerEvent) => { if (!drag) return; az += (e.clientX - drag[0]) * 0.01; el = Math.min(1.4, Math.max(-0.2, el + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; draw(); };
  const up = () => { drag = null; };
  cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

  return {
    tick(dt: number, spin: boolean) { t += dt; if (spin && !drag) az += dt * 0.08; if ((motion === "glide" || (motion === "shake" && repeat)) && t - start > 4.5) start = t; draw(); },
    draw,
    set(m: Motion, again = false) { motion = m; repeat = again; start = t; draw(); },
    setRate(r: number) { rate = r; },
    setPlane(p: boolean) { plane = p; draw(); },
    side(on: boolean) { el = on ? 0 : 0.32; az = on ? 0 : 0.55; draw(); },
    destroy() { cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); },
  };
}
