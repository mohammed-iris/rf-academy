// Canvas animations: link scene, oscilloscope, spectrum analyser, constellation.
import type { Values, View } from "./lessons";

type G = CanvasRenderingContext2D;
const noise = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
const txt = (g: G, s: string, x: number, y: number, c = "#9aa7b4", a: CanvasTextAlign = "center") => { g.fillStyle = c; g.font = "13px system-ui"; g.textAlign = a; g.fillText(s, x, y); };
const grid = (g: G) => { const { width: w, height: h } = g.canvas; g.clearRect(0, 0, w, h); g.strokeStyle = "#17202a"; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 10; i++) { g.moveTo((i * w) / 10, 0); g.lineTo((i * w) / 10, h); } for (let i = 1; i < 6; i++) { g.moveTo(0, (i * h) / 6); g.lineTo(w, (i * h) / 6); } g.stroke(); };
const line = (g: G, c: string, pts: [number, number][], w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const dot = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

export function scene(g: G, kind: string, v: Values, view: View, t: number) {
  const { width: w, height: h } = g.canvas;
  g.clearRect(0, 0, w, h);
  const colour = !view.up ? "#ff6b6b" : "#4cc9f0";
  let a: [number, number] = [90, 120], b: [number, number] = [w - 90, 120];
  line(g, "#2a3442", [[0, h - 30], [w, h - 30]]);
  if (kind === "satellite") {
    const el = (Number(v.elevation) * Math.PI) / 180, leo = v.orbit === "LEO";
    a = [120, h - 45]; b = [w - 120, h - 45];
    const sx = w / 2 + (leo ? Math.cos(el) * 260 : 0), sy = leo ? 130 - Math.sin(el) * 90 : 40;
    for (const [from, to, off] of [[a, [sx, sy], 0], [[sx, sy], b, 0.5]] as [[number, number], [number, number], number][]) {
      line(g, "#2a3442", [from, to], 1);
      for (let i = 0; i < 6; i++) { const p = (t * (leo ? 0.9 : 0.3) + i / 6 + off) % 1; if (view.up || p < 0.35) dot(g, from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p, 4, colour); }
    }
    g.fillStyle = "#b892ff"; g.fillRect(sx - 10, sy - 10, 20, 20); g.fillRect(sx - 42, sy - 5, 28, 10); g.fillRect(sx + 14, sy - 5, 28, 10);
    txt(g, `${v.orbit} satellite`, sx, sy - 18);
  } else {
    for (let i = 0; i < 8; i++) {
      const p = (t * 0.35 + i / 8) % 1, x = a[0] + (b[0] - a[0]) * p;
      if (!view.up && p > 0.5) continue;
      g.globalAlpha = 1 - p * 0.7; g.strokeStyle = colour; g.lineWidth = 2; g.beginPath();
      const r = kind === "wifi" ? 14 + p * 55 : 12 + Math.sin(p * Math.PI) * 28;
      g.ellipse(x, 120, r * 0.3, r, 0, -1.4, 1.4); g.stroke(); g.globalAlpha = 1;
    }
    if (kind === "wifi") {
      for (let i = 0; i < Number(v.walls); i++) { g.fillStyle = v.wallType === "concrete" ? "#6f7c8a" : "#3b4654"; g.fillRect(w * (0.3 + i * 0.1), 50, v.wallType === "concrete" ? 14 : 7, h - 80); }
      for (let i = 0; i < Number(v.neighbours); i++) { const x = 220 + i * 120; dot(g, x, 28, 5, "#f4a261"); g.strokeStyle = "#f4a261"; g.beginPath(); g.arc(x, 28, 8 + ((t * 20 + i * 5) % 18), 0, 7); g.stroke(); }
    } else {
      line(g, "#6f7c8a", [[a[0], h - 30], [a[0], 120]]); line(g, "#6f7c8a", [[b[0], h - 30], [b[0], 120]]);
      g.strokeStyle = "#2a3442"; g.beginPath(); g.ellipse(w / 2, 120, (b[0] - a[0]) / 2, 42, 0, 0, 7); g.stroke();
      const c = Number(v.clearance), top = 120 + c * 42;
      if (c < 1) { g.fillStyle = "#f4a261"; g.fillRect(w / 2 - 22, Math.min(top, h - 30), 44, Math.max(0, h - 30 - top)); }
    }
  }
  for (const [p, label] of [[a, kind === "wifi" ? "Access point" : "Transmitter"], [b, kind === "wifi" ? "Client" : "Receiver"]] as [[number, number], string][]) { dot(g, p[0], p[1], 12, "#5bd69a"); txt(g, label, p[0], h - 10); }
  if (view.rain > 0) for (let i = 0; i < view.rain * 1.5; i++) { const x = (i * 97) % w, y = (i * 53 + t * 260) % (h - 40); line(g, "#378add", [[x, y], [x - 3, y + 10]], 1); }
  txt(g, view.up ? "Link up" : "Link down", w / 2, h - 10, view.up ? "#5bd69a" : "#ff6b6b");
}

export function scope(g: G, view: View, t: number) {
  grid(g);
  const { width: w, height: h } = g.canvas, sd = Math.min(1.5, 10 ** (-view.snr / 20));
  const amp = Math.max(0.12, Math.min(1, (view.levelDbm - view.noiseDbm + 10) / 60));
  const pts: [number, number][] = [];
  for (let x = 0; x < w; x += 2) {
    const s = x / 110 + t * 0.8, k = Math.floor(s), levels = 2 ** Math.ceil(view.bits / 2);
    const pick = (seed: number) => ((Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) * levels | 0) / (levels - 1) * 2 - 1;
    const y = (pick(k + 1) * Math.cos(s * 12.566) - pick(k + 77) * Math.sin(s * 12.566)) * 0.7 + noise() * sd * 0.7;
    pts.push([x, h / 2 - y * amp * h * 0.42]);
  }
  line(g, "#5bd69a", pts, 1.5);
}

export function spectrum(g: G, view: View) {
  grid(g);
  const { width: w, height: h } = g.canvas, top = view.levelDbm > -20 ? 0 : -20, bottom = -120;
  const Y = (d: number) => ((top - d) / (top - bottom)) * h;
  const shape = (offset: number, level: number) => { const pts: [number, number][] = []; for (let x = 0; x < w; x += 2) { const f = (x / w - 0.5) * view.spanMHz - offset, half = view.widthMHz / 2, edge = view.ofdm ? 0.03 : 0.15; const k = Math.max(0, Math.min(1, (half * (1 + edge) - Math.abs(f)) / (2 * edge * half))); const p = k * 10 ** (level / 10) + 10 ** (view.noiseDbm / 10); pts.push([x, Y(10 * Math.log10(p) + noise() * (view.ofdm ? 1.4 : 0.7))]); } return pts; };
  if (view.interferer) line(g, "#f4a261", shape(view.widthMHz * 0.35, Math.max(view.noiseDbm + 6, view.levelDbm - 18 + view.interferer * 2)), 1);
  line(g, "#4cc9f0", shape(0, view.levelDbm), 1.5);
  txt(g, view.centre, w / 2, h - 6); txt(g, `span ${view.spanMHz} MHz`, w - 6, h - 6, "#9aa7b4", "right"); if (!view.relative) txt(g, `top ${top} dBm`, 6, 16, "#9aa7b4", "left");
}

export function constellation(g: G, view: View) {
  grid(g);
  const { width: w } = g.canvas, bits = view.bits, sd = Math.sqrt(10 ** (-view.snr / 10) / 2), pts: [number, number][] = [];
  // 8PSK and APSK sit on rings; QAM sits on a square grid, or a cross when the bit count is odd
  const ring = (n: number, r: number) => { for (let i = 0; i < n; i++) pts.push([r * Math.cos((2 * Math.PI * (i + 0.5)) / n), r * Math.sin((2 * Math.PI * (i + 0.5)) / n)]); };
  if (bits === 3) ring(8, 1);
  else if (view.apsk && bits === 4) { ring(4, 0.42); ring(12, 1.13); }
  else if (view.apsk && bits === 5) { ring(4, 0.28); ring(12, 0.75); ring(16, 1.27); }
  else {
    const cross = bits % 2 === 1, side = cross ? 3 * 2 ** ((bits - 3) / 2) : 2 ** (bits / 2), cut = cross ? side / 6 : 0;
    for (let i = 0; i < side; i++) for (let q = 0; q < side; q++) if (!((i < cut || i >= side - cut) && (q < cut || q >= side - cut))) pts.push([2 * i - side + 1, 2 * q - side + 1]);
    const k = 1 / Math.sqrt(pts.reduce((sum, [x, y]) => sum + x * x + y * y, 0) / pts.length);
    pts.forEach((p) => { p[0] *= k; p[1] *= k; });
  }
  const scale = w * 0.34;
  for (let i = 0; i < Math.max(900, pts.length); i++) { const [x, y] = pts[i % pts.length]; g.fillStyle = "#b892ff"; g.fillRect(w / 2 + (x + noise() * sd) * scale, w / 2 - (y + noise() * sd) * scale, 2, 2); }
}
