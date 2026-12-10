// Bench side-column graphs: waveform, spectrum, constellation, wave on the feed line, received power vs distance,
// and the antenna's side pattern. Canvas 2D; draws what src/chain.ts returns. Waveforms are illustrative: the carrier
// is slowed so a few cycles fit the window, and symbols are a fixed pseudo-random sequence.
import { constellation, dipolePattern, standingEnvelope, type Scheme } from "./chain";
type Col = (name: string, a?: number) => string;

function setup(cv: HTMLCanvasElement) {
  const g = cv.getContext("2d")!, dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 300, H = cv.clientHeight || 80;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  return { g, W, H };
}
const SEQ = [3, 1, 6, 2, 7, 0, 5, 4, 1, 6, 3, 7, 2, 5, 0, 4, 6, 1, 3, 5];
const sym = (i: number) => SEQ[((i % SEQ.length) + SEQ.length) % SEQ.length];

/** Signal value at display time u (one window = 1) for a scheme; t0 scrolls it with the shared clock. */
export function sample(scheme: Scheme, u: number, t0: number, mod: boolean): number {
  const cyc = 18, ph = (u + t0) * cyc * Math.PI * 2;
  if (!mod || scheme === "CW") return Math.cos(ph);
  const sIdx = Math.floor((u + t0) * 6), m = Math.sin((u + t0) * Math.PI * 2 * 1.5);
  switch (scheme) {
    case "AM": return (1 + 0.6 * m) / 1.6 * Math.cos(ph);
    case "FM": return Math.cos(ph + 6 * Math.sin((u + t0) * Math.PI * 2 * 1.5));
    case "OFDM": { let v = 0; for (let k = 1; k <= 12; k++) v += Math.cos((u + t0) * Math.PI * 2 * (cyc + k - 6) + sym(k + sIdx) * 0.9); return v / 4; }
    default: { const pts = constellation(scheme), p = pts[sym(sIdx) % pts.length]; return (p[0] * Math.cos(ph) - p[1] * Math.sin(ph)) / 1.4; }
  }
}

export function drawWave(cv: HTMLCanvasElement, col: Col, scheme: Scheme, mod: boolean, t0: number) {
  const { g, W, H } = setup(cv);
  g.strokeStyle = col("--line"); g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  g.strokeStyle = col("--b-ctl"); g.lineWidth = 1.5; g.beginPath();
  for (let x = 0; x <= W; x++) { const y = H / 2 - sample(scheme, x / W, t0, mod) * (H / 2 - 4); x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
}

/** Spectrum around the carrier, ±1.5 bandwidths wide, in dB (0 at the top, −60 at the bottom). */
export function drawSpectrum(cv: HTMLCanvasElement, col: Col, scheme: Scheme, mod: boolean) {
  const { g, W, H } = setup(cv);
  const db = (x: number) => { // x: offset from carrier in bandwidths
    if (!mod || scheme === "CW") return Math.abs(x) < 0.01 ? 0 : -60;
    if (scheme === "AM") return Math.abs(x) < 0.01 ? 0 : Math.abs(Math.abs(x) - 0.3) < 0.012 ? -9 : -60;
    if (scheme === "FM") return Math.abs(x) <= 0.5 ? -6 - 4 * Math.abs(Math.sin(x * 40)) : Math.max(-60, -6 - 120 * (Math.abs(x) - 0.5));
    if (scheme === "OFDM") return Math.abs(x) <= 0.48 ? -3 : Math.max(-60, -3 - 200 * (Math.abs(x) - 0.48));
    const s = x === 0 ? 1 : Math.sin(Math.PI * x * 1.25) / (Math.PI * x * 1.25); return Math.max(-60, 20 * Math.log10(Math.abs(s) + 1e-6));
  };
  g.strokeStyle = col("--line"); g.setLineDash([3, 3]); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x++) g.lineTo(x, 4 + (-db(((x - W / 2) / W) * 3) / 60) * (H - 8));
  g.lineTo(W, H); g.closePath(); g.fillStyle = col("--b-obs", 0.22); g.fill(); g.strokeStyle = col("--b-obs"); g.lineWidth = 1.5; g.stroke();
}

export function drawConstellation(cv: HTMLCanvasElement, col: Col, scheme: Scheme, t0: number) {
  const { g, W, H } = setup(cv), pts = constellation(scheme), r = Math.min(W, H) / 2 - 8, cx = W / 2, cy = H / 2;
  g.strokeStyle = col("--line"); g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
  if (!pts.length) { g.fillStyle = col("--mut"); g.font = "12px system-ui"; g.textAlign = "center"; g.fillText("analogue", cx, cy + 4); g.textAlign = "left"; return; }
  const k = r / 1.5, now = sym(Math.floor(t0 * 6)) % pts.length;
  pts.forEach(([i, q], n) => { g.beginPath(); g.arc(cx + i * k, cy - q * k, n === now ? 4 : 2, 0, Math.PI * 2); g.fillStyle = n === now ? col("--b-ctl") : col("--b-obs", 0.8); g.fill(); });
}

/** Voltage along the last few wavelengths of the line: forward, reflected, their sum and the standing-wave envelope. */
export function drawLine(cv: HTMLCanvasElement, col: Col, gamma: number, phase: number, waves: number, wt: number, mode: "travel" | "stand" | "both") {
  const { g, W, H } = setup(cv), mid = H / 2 - 8, A = (H / 2 - 14) / (1 + gamma);
  const span = Math.min(waves, 3);
  const at = (x: number) => { const d = (1 - x / W) * span; return { f: Math.cos(wt + 2 * Math.PI * d), r: gamma * Math.cos(wt - 2 * Math.PI * d + phase), e: standingEnvelope(gamma, phase, d, 1) }; };
  const path = (fn: (x: number) => number, c: string, w: number, dash: number[] = []) => { g.beginPath(); for (let x = 0; x <= W; x++) { const y = mid - fn(x) * A; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
  g.strokeStyle = col("--line"); g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke();
  if (mode !== "stand") { path((x) => at(x).f, col("--b-ctl", 0.9), 1.5); path((x) => at(x).r, col("--b-obs", 0.9), 1.5); }
  if (mode !== "travel") { path((x) => at(x).f + at(x).r, col("--ink"), 2); path((x) => at(x).e, col("--ink", 0.45), 1, [4, 3]); path((x) => -at(x).e, col("--ink", 0.45), 1, [4, 3]); }
  // ripple strip: brightness follows the instantaneous voltage
  const y0 = H - 12;
  for (let x = 0; x < W; x += 2) { const v = at(x); g.fillStyle = col((v.f + v.r) >= 0 ? "--b-ctl" : "--b-obs", Math.min(1, Math.abs(v.f + v.r) / (1 + gamma))); g.fillRect(x, y0, 2, 10); }
}

/** Received power from 1 m to 10 km (log axis) with the sensitivity line and the chosen distance. */
export function drawPath(cv: HTMLCanvasElement, col: Col, rxAt: (m: number) => number, sens: number, metres: number) {
  const { g, W, H } = setup(cv), lo = 0, hi = 4, top = -10, bot = -140;
  const X = (m: number) => ((Math.log10(m) - lo) / (hi - lo)) * W, Y = (dbm: number) => ((top - dbm) / (top - bot)) * (H - 14);
  g.fillStyle = col("--mut"); g.font = "10px system-ui";
  ["1 m", "10 m", "100 m", "1 km", "10 km"].forEach((t, i) => { const x = (i / 4) * W; g.fillRect(x, H - 14, 1, 4); g.fillText(t, Math.min(x + 2, W - 30), H - 2); });
  g.strokeStyle = col("--bad"); g.setLineDash([4, 3]); g.beginPath(); g.moveTo(0, Y(sens)); g.lineTo(W, Y(sens)); g.stroke(); g.setLineDash([]);
  g.strokeStyle = col("--b-ctl"); g.lineWidth = 2; g.beginPath();
  for (let x = 0; x <= W; x += 2) { const m = 10 ** (lo + (x / W) * (hi - lo)), y = Math.min(H - 14, Math.max(0, Y(rxAt(m)))); x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  g.fillStyle = col("--b-ctl"); g.beginPath(); g.arc(X(metres), Math.min(H - 14, Math.max(0, Y(rxAt(metres)))), 4, 0, Math.PI * 2); g.fill();
}

/** Side (E-plane) polar pattern of a dipole L wavelengths long; for a monopole only the upper half is real. */
export function drawPolar(cv: HTMLCanvasElement, col: Col, lWl: number, monopole: boolean) {
  const { g, W, H } = setup(cv), r = Math.min(W, H) / 2 - 6, cx = W / 2, cy = H / 2, L = monopole ? 2 * lWl : lWl;
  g.strokeStyle = col("--line"); [1, 0.5].forEach((k) => { g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2); g.stroke(); });
  g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
  let fm = 0; for (let i = 0; i <= 180; i++) fm = Math.max(fm, Math.abs(dipolePattern((i * Math.PI) / 180, L)));
  g.beginPath();
  for (let i = 0; i <= 360; i++) {
    const a = (i * Math.PI) / 180, th = a <= Math.PI ? a : 2 * Math.PI - a, v = Math.abs(dipolePattern(th, L)) / (fm || 1);
    const x = cx + Math.sin(a) * v * r, y = cy - Math.cos(a) * v * r; i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.fillStyle = col("--b-ctl", 0.2); g.fill(); g.strokeStyle = col("--b-ctl"); g.lineWidth = 1.5; g.stroke();
  if (monopole) { g.fillStyle = col("--panel", 0.75); g.fillRect(0, cy, W, H - cy); g.strokeStyle = col("--mut"); g.beginPath(); g.moveTo(0, cy); g.lineTo(W, cy); g.stroke(); }
}
