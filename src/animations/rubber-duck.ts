// Rubber duck antenna animation: six views of the same physics, drawn from src/antenna.ts.
import { pieceSum, shortMonopole } from "../antenna";
import { colour, type Animation, type Params } from "./common";

type G = CanvasRenderingContext2D;
type V3 = [number, number, number];
export const VIEWS = ["Field and pattern", "Pattern only", "Antenna only", "Single wave", "All pieces added", "Electron view"] as const;
const FONT = '13px "IBM Plex Sans",system-ui,sans-serif';

export function rubberDuck(canvas: HTMLCanvasElement, params: () => Params): Animation {
  const g = canvas.getContext("2d")!, col = colour(canvas);
  let W = 0, H = 0, dpr = 1, t = 0, view = 0, perspective = true, yaw = 0.6, pitch = 0.32;
  let drag: [number, number, number, number] | null = null;
  const calc = () => { const p = params(); return { ...p, ...shortMonopole(p.mhz, p.heightM, p.lossOhm) }; };
  const begin = () => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.font = FONT; };
  const text = (s: string, x: number, y: number, c: string, align: CanvasTextAlign = "left") => { g.fillStyle = c; g.textAlign = align; g.fillText(s, x, y); };

  function side() {
    const c = calc(); begin();
    const cx = W / 2, base = H * 0.9, bodyH = H * 0.34, top = base - bodyH, ant = Math.min(H * 0.3, 40 + c.heightM * H * 0.5);
    const tipY = top - ant, fy = top - ant * 0.55, amp = Math.sqrt(c.eta), R0 = Math.min(W * 0.46, H * 0.5) * (0.25 + 0.75 * amp);
    if (view < 2) {
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.03; a += 0.03) { const r = R0 * 1.5 * Math.abs(Math.sin(a)); g.lineTo(cx + Math.sin(a) * r, fy - Math.cos(a) * r); }
      const grad = g.createRadialGradient(cx, fy, 0, cx, fy, R0 * 1.5); grad.addColorStop(0, col("--trace", 0.4)); grad.addColorStop(1, col("--trace", 0.05));
      g.fillStyle = grad; g.fill(); g.strokeStyle = col("--trace", 0.8); g.lineWidth = 1.5; g.stroke();
    }
    if (view === 0) {
      const lamPx = Math.max(26, Math.min(160, c.lam * 60)), n = Math.ceil(Math.max(W, H) / lamPx) + 1, ph = (t * lamPx) % lamPx;
      for (let i = 0; i < n; i++) {
        const r = ph + i * lamPx, a = Math.max(0, 1 - r / (Math.max(W, H) * 0.75)) * amp;
        g.strokeStyle = col("--trace", a * 0.55); g.lineWidth = 1.6; g.beginPath();
        for (let q = 0; q <= Math.PI * 2 + 0.05; q += 0.05) { const s = 0.12 + 0.88 * Math.abs(Math.sin(q)); g.lineTo(cx + Math.sin(q) * r * s, fy - Math.cos(q) * r * s); }
        g.stroke();
      }
    }
    sparks(c.eta, (k, i) => [cx + Math.sin(t * 3 + i * 2) * 9, fy - k * 50]);
    const bw = Math.min(W * 0.22, 120);
    g.fillStyle = col("--body"); g.strokeStyle = col("--line"); g.lineWidth = 1.5; g.beginPath(); g.roundRect(cx - bw / 2, top, bw, bodyH, 10); g.fill(); g.stroke();
    g.fillStyle = col("--trace", 0.8); g.fillRect(cx - bw * 0.3, top + bodyH * 0.14, bw * 0.6, bodyH * 0.2);
    g.fillStyle = "rgba(0,0,0,.35)";
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(cx - bw * 0.3 + i * bw * 0.22, top + bodyH * 0.45 + j * bodyH * 0.15, bw * 0.16, bodyH * 0.09);
    const aw = Math.min(14, W * 0.03);
    g.fillStyle = "#333"; g.fillRect(cx - aw * 0.8, top - 6, aw * 1.6, 8);
    const sleeve = g.createLinearGradient(cx - aw, 0, cx + aw, 0); sleeve.addColorStop(0, "#1b1f22"); sleeve.addColorStop(0.35, "#4a545a"); sleeve.addColorStop(1, "#14181a");
    g.fillStyle = sleeve; g.beginPath(); g.moveTo(cx - aw, top - 6); g.lineTo(cx - aw * 0.7, tipY + aw); g.quadraticCurveTo(cx, tipY - aw * 0.6, cx + aw * 0.7, tipY + aw); g.lineTo(cx + aw, top - 6); g.closePath(); g.fill();
    g.strokeStyle = col("--trace", 0.55 + 0.35 * Math.sin(t * 6)); g.lineWidth = 1.2;
    for (let y = top - 10; y > tipY + aw; y -= 5) { g.beginPath(); g.moveTo(cx - aw * 0.7, y); g.lineTo(cx + aw * 0.7, y - 2.5); g.stroke(); }
    text("Antenna", cx + aw + 12, tipY + aw * 2, col("--mut"));
    if (W > 480) text("Radio and hand: lossy ground", cx + bw / 2 + 10, base - bodyH * 0.4, col("--mut"));
    text("Weak toward the tip and the base, strongest sideways", cx, H - 8, col("--mut"), "center");
  }

  function sparks(eta: number, at: (k: number, i: number) => [number, number]) {
    const heat = 1 - eta;
    for (let i = 0; i < 6 && heat > 0.02; i++) { const k = (t * 0.8 + i / 6) % 1, [x, y] = at(k, i); g.fillStyle = col("--hot", heat * 0.6 * (1 - k)); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  }

  function persp() {
    const c = calc(); begin();
    const u = Math.min(W * 0.8, H) / 8.2, amp = Math.sqrt(c.eta), R0 = u * 3.6 * (0.25 + 0.75 * amp), bw = u * 1.1, bd = u * 0.55, bh = u * 2.4;
    const ah = Math.min(u * 2.6, u * 0.9 + c.heightM * u * 5), fy = ah * 0.55;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = u * 22;
    const P = ([x, y0, z]: V3): [number, number, number, number] => {
      const y = y0 + bh * 0.2, X = x * cy - z * sy, Z = x * sy + z * cy, Y = y * cp - Z * sp, Z2 = y * sp + Z * cp, k = F / (F + Z2);
      return [W / 2 + X * k, H * 0.5 - Y * k, Z2, k];
    };
    const L = (pts: V3[], st: string, w = 1) => { g.strokeStyle = st; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
    const gy = -bh - u * 0.25;
    for (let i = -6; i <= 6; i++) { L([[i * u, gy, -6 * u], [i * u, gy, 6 * u]], col("--grid")); L([[-6 * u, gy, i * u], [6 * u, gy, i * u]], col("--grid")); }
    const surf = (rf: (th: number) => number, al: number, lat: number, mer: number, w: number) => {
      const pt = (th: number, ph: number): V3 => { const r = rf(th); return [r * Math.sin(th) * Math.cos(ph), fy + r * Math.cos(th), r * Math.sin(th) * Math.sin(ph)]; };
      for (let i = 1; i < lat; i++) { const th = (Math.PI * i) / lat, a: V3[] = []; for (let j = 0; j <= 48; j++) a.push(pt(th, (j / 48) * Math.PI * 2)); L(a, col("--trace", al), w); }
      for (let j = 0; j < mer; j++) { const ph = (j / mer) * Math.PI * 2, a: V3[] = []; for (let i = 0; i <= 40; i++) a.push(pt((Math.PI * i) / 40, ph)); L(a, col("--trace", al), w); }
    };
    const pattern = (th: number) => R0 * Math.sin(th) * 1.5;
    if (view === 3) {
      const th = (c.thetaDeg * Math.PI) / 180, sn = Math.sin(th), cs = Math.cos(th), len = u * 3.4;
      const lam = Math.max(u * 1.1, Math.min(u * 2.6, c.lam * u * 1.2)), A = u * (0.35 + 0.65 * amp) * sn, N = 90;
      surf(pattern, 0.2, 8, 8, 1);
      const at = (x: number): V3 => [sn * x, fy + cs * x, 0];
      L([at(0), at(len)], col("--mut", 0.8));
      const [tx, ty] = P(at(R0 * 1.5 * sn)); g.fillStyle = col("--hot"); g.beginPath(); g.arc(tx, ty, 4, 0, 7); g.fill();
      const E: V3[] = [], B: V3[] = [];
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * len, f = Math.sin(2 * Math.PI * (x / lam - t * 1.2)) * A * Math.min(1, x / (u * 0.8)) / (1 + x / (u * 4)), q = at(x);
        E.push([q[0] + cs * f, q[1] - sn * f, 0]); B.push([q[0], q[1], f * 0.8]);
        if (i % 3 === 0) { L([q, E[i]], col("--trace", 0.35)); L([q, B[i]], col("--hot", 0.3)); }
      }
      L(E, col("--trace"), 2.4); L(B, col("--hot", 0.9), 2);
      g.fillStyle = col("--trace"); g.fillRect(14, 17, 14, 3); text("Electric field E, along the antenna", 36, 26, col("--trace"));
      g.fillStyle = col("--hot"); g.fillRect(14, 39, 14, 3); text("Magnetic field B, sideways", 36, 48, col("--hot"));
      text(`Wavelength ${c.lam.toFixed(2)} m. Strength this way: ${Math.round(100 * sn)}% of sideways`, 36, 70, col("--mut"));
    }
    if (view < 2) {
      surf(pattern, 0.55, 8, 8, 1.2);
      if (view === 0) {
        const lamPx = Math.max(u * 0.9, Math.min(u * 5, c.lam * u * 2)), ph = (t * lamPx) % lamPx;
        for (let i = 0; i < 5; i++) { const r = ph + i * lamPx, a = Math.max(0, 1 - r / (u * 7)) * amp; if (a > 0) surf((th) => r * (0.12 + 0.88 * Math.sin(th)), a * 0.45, 6, 0, 1.4); }
      }
    }
    // radio body: six faces, far ones first
    const hx = bw / 2, hz = bd / 2, Vt: V3[] = [];
    for (const x of [-hx, hx]) for (const y of [-bh, 0]) for (const z of [-hz, hz]) Vt.push([x, y, z]);
    const faces = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
    faces.map((f) => ({ f, d: f.reduce((a, i) => a + P(Vt[i])[2], 0) / 4 })).sort((a, b) => b.d - a.d).forEach(({ f }) => {
      g.beginPath(); f.forEach((i, j) => { const [x, y] = P(Vt[i]); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
      g.fillStyle = col("--body"); g.fill(); g.strokeStyle = col("--line"); g.lineWidth = 1.2; g.stroke();
    });
    const aw = u * 0.16, helix: V3[] = [];
    for (let i = 0; i <= 120; i++) { const k = i / 120, a = k * Math.PI * 28, r = aw * (1 - 0.35 * k); helix.push([Math.cos(a) * r, k * ah, Math.sin(a) * r]); }
    L([[0, 0, 0], [0, ah, 0]], "#2b3338", aw * 2 * P([0, 0, 0])[3]); L(helix, col("--trace", 0.85), 1.4);
    if (view < 2) surf(pattern, 0.2, 8, 8, 1.2);
    sparks(c.eta, (k, i) => { const [x, y] = P([Math.sin(t * 3 + i * 2) * u * 0.2, fy + k * u * 1.2, 0]); return [x, y]; });
    const [lx, ly] = P([0, ah + u * 0.3, 0]); text("Antenna", lx + 14, ly, col("--mut"));
    text(view === 3 ? "One ray, moving outward. Try the direction slider" : "Rings are wave crests, not lost energy. Drag to orbit", W / 2, H - 8, col("--mut"), "center");
  }

  function pieces() {
    const c = calc(); begin();
    const th = (c.thetaDeg * Math.PI) / 180, N = 24, k = (2 * Math.PI) / c.lam, cs = Math.cos(th), mut = col("--mut"), ph0 = -t * 2 * Math.PI * 1.2;
    const I = (i: number) => 1 - (i + 0.5) / N, z = (i: number) => ((i + 0.5) / N) * c.heightM;
    const sumI = Array.from({ length: N }, (_, i) => I(i)).reduce((a, b) => a + b);
    const top = H * 0.06, bot = H * 0.47, ax = W * 0.17, hpx = (bot - top - 30) * (0.5 + 0.5 * Math.min(1, c.heightM / 0.6));
    text("Pieces of the antenna", 10, 18, mut);
    for (let i = 0; i < N; i++) {
      const y = bot - ((i + 0.5) / N) * hpx, v = Math.cos(k * z(i) * cs + ph0), w = 4 + 9 * I(i);
      g.fillStyle = v > 0 ? col("--trace", 0.25 + 0.75 * v) : col("--hot", 0.25 - 0.75 * v); g.fillRect(ax - w / 2, y - hpx / N / 2 + 0.5, w, hpx / N - 1);
    }
    text("tip", ax + 14, bot - hpx + 8, mut); text("base", ax + 14, bot, mut); text("thicker = more current", ax + 14, bot - hpx / 2, mut);
    const cx = W * 0.68, cy = H * 0.27, sc = Math.min(W * 0.3, H * 0.2) / Math.max(1, sumI * 0.55), ox = cx - sumI * sc * 0.28;
    text("Their waves added", W * 0.42, 18, mut);
    let x = 0, y = 0;
    for (let i = 0; i < N; i++) {
      const a = k * z(i) * cs + ph0, dx = Math.cos(a) * I(i) * sc * 0.55, dy = -Math.sin(a) * I(i) * sc * 0.55;
      g.strokeStyle = col("--trace", 0.8); g.lineWidth = 1.6; g.beginPath(); g.moveTo(ox + x, cy + y); g.lineTo(ox + x + dx, cy + y + dy); g.stroke(); x += dx; y += dy;
    }
    g.strokeStyle = col("--hot"); g.lineWidth = 3; g.beginPath(); g.moveTo(ox, cy); g.lineTo(ox + x, cy + y); g.stroke();
    const px = W / 2, py = H * 0.75, pr = Math.min(W * 0.4, H * 0.23);
    text("Strength by direction", 10, H * 0.5 + 10, mut);
    g.strokeStyle = col("--grid"); g.lineWidth = 1;
    for (const f of [0.5, 1]) { g.beginPath(); g.arc(px, py, pr * f, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(px, py - pr * 1.1); g.lineTo(px, py + pr * 1.1); g.moveTo(px - pr * 1.1, py); g.lineTo(px + pr * 1.1, py); g.stroke();
    const polar = (f: (a: number) => number, st: string, w: number, dash: number[] = []) => {
      g.setLineDash(dash); g.strokeStyle = st; g.lineWidth = w; g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.03; a += 0.03) { const r = pr * f(a); g.lineTo(px + Math.sin(a) * r, py - Math.cos(a) * r); }
      g.closePath(); g.stroke(); g.setLineDash([]);
    };
    polar((a) => Math.abs(Math.sin(a)), col("--mut", 0.8), 1.2, [4, 4]);
    polar((a) => pieceSum(a, c.heightM, c.lam, 24).amp, col("--trace"), 2.4);
    const amp = pieceSum(th, c.heightM, c.lam, 24).amp, sn = Math.sin(th);
    g.strokeStyle = col("--hot"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + sn * pr * 1.05, py - cs * pr * 1.05); g.stroke();
    g.fillStyle = col("--hot"); g.beginPath(); g.arc(px + sn * pr * amp, py - cs * pr * amp, 5, 0, 7); g.fill();
    text(`Direction ${Math.round(c.thetaDeg)}°: ${Math.round(100 * amp)}% of a tiny source`, W - 10, H * 0.5 + 10, mut, "right");
    text("dashed: tiny antenna (sin)", 10, H - 26, mut); text("solid: this antenna, all pieces added", 10, H - 8, col("--trace"));
  }

  function electron() {
    const c = calc(); begin();
    const cx = W * 0.5, cy = H * 0.46, rmax = Math.hypot(W, H) * 0.6, lamPx = Math.max(70, Math.min(W * 0.5, c.lam * 70)), A = Math.min(18, W * 0.035);
    const ph = t * 2 * Math.PI * 1.1, mut = col("--mut"), lines = W < 420 ? 16 : 24;
    for (let j = 0; j < lines; j++) {
      const th = ((j + 0.5) / lines) * Math.PI * 2, sx = Math.sin(th), sy = Math.cos(th);
      g.strokeStyle = col("--trace", 0.75); g.lineWidth = 1.4; g.beginPath();
      for (let r = 8; r < rmax; r += 3) { const d = A * Math.sin(ph - (2 * Math.PI * r) / lamPx) * Math.min(2.2, 1 + (r / lamPx) * 0.45), x = cx + sx * r, y = cy - sy * r - d; r === 8 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    const ey = cy - A * Math.sin(ph);
    g.strokeStyle = col("--mut", 0.5); g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(cx, cy - A * 2.2); g.lineTo(cx, cy + A * 2.2); g.stroke(); g.setLineDash([]);
    const glow = g.createRadialGradient(cx, ey, 0, cx, ey, 16); glow.addColorStop(0, col("--hot")); glow.addColorStop(1, col("--hot", 0));
    g.fillStyle = glow; g.beginPath(); g.arc(cx, ey, 16, 0, 7); g.fill(); g.fillStyle = col("--hot"); g.beginPath(); g.arc(cx, ey, 5, 0, 7); g.fill();
    g.fillStyle = col("--panel", 0.88); g.fillRect(0, 0, W, 48); g.fillRect(0, H - 26, W, 26);
    text("One electron in the antenna, shaken up and down by the radio", 12, 20, mut);
    text(W < 460 ? "Each shake sends a kink outward: the wave." : "Each shake puts a kink in its field. The kink runs outward: that is the wave.", 12, 38, mut);
    const iw = Math.min(150, W * 0.32), ih = Math.min(110, H * 0.22), ix = W - iw - 12, iy = H - ih - 30;
    g.fillStyle = col("--panel", 0.92); g.strokeStyle = col("--line"); g.lineWidth = 1; g.beginPath(); g.roundRect(ix, iy, iw, ih, 8); g.fill(); g.stroke();
    g.fillStyle = col("--body"); g.fillRect(ix + iw * 0.3, iy + 8, iw * 0.4, ih - 16);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const y = iy + 16 + (j * (ih - 28)) / 3, x = ix + iw * 0.36 + i * iw * 0.07;
      g.fillStyle = col("--mut", 0.5); g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill();
      g.fillStyle = col("--hot", 0.9); g.beginPath(); g.arc(x + iw * 0.035, y - 4 * Math.sin(ph), 1.8, 0, 7); g.fill();
    }
    text("Inside the wire", ix + iw / 2, iy - 6, mut, "center");
    text(W < 460 ? "Biggest kinks sideways: the doughnut again" : "Kinks are biggest sideways, none along the shake: the doughnut again", W / 2, H - 8, mut, "center");
  }

  const render = () => (view === 5 ? electron : view === 4 ? pieces : perspective ? persp : side)();
  const resize = () => { dpr = devicePixelRatio || 1; W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; render(); };
  canvas.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY, yaw, pitch]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!drag) return; yaw = drag[2] + (e.clientX - drag[0]) * 0.008; pitch = Math.max(-0.2, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * 0.006)); });
  canvas.addEventListener("pointerup", () => (drag = null));
  canvas.style.touchAction = "none";
  return {
    views: [...VIEWS], cameraViews: [0, 1, 2, 3], directionViews: [3, 4],
    setView(i) { view = i; if (i === 3) { yaw = 0.25; pitch = 0.3; } render(); },
    setPerspective(on) { perspective = on; render(); },
    tick(dt) { t += dt; if (perspective && !drag && view !== 3) yaw += dt * 0.25; render(); },
    render, resize,
  };
}
