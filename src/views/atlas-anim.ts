// Three small animations for the Atlas. Each is computed from tested maths in src/atlas/waves.ts and holds still
// under prefers-reduced-motion. They never use the E, H or power colours (those belong to the field animations).
import { centre, niceLength } from "../atlas/spectrum-math";
import { fmtLength, halfWavePattern, lambdaM, lineVoltage, matchFromVswr } from "../atlas/waves";
import type { AtlasNode } from "../curate/types";
import { familyOf } from "../atlas/data";
import { loop, still, themeColours } from "./format";

type Ctx = CanvasRenderingContext2D;
interface Colours { ink: string; mut: string; line: string; panel: string }
export interface Anim { redraw(): void; stop(): void }

function animate(canvas: HTMLCanvasElement, draw: (g: Ctx, w: number, h: number, t: number, c: Colours) => void): Anim {
  const h = Number(canvas.dataset.h ?? 120), g = canvas.getContext("2d")!;
  let t = 0;
  const paint = () => {
    const d = devicePixelRatio || 1, w = canvas.clientWidth; if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = h * d; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); draw(g, w, h, t, themeColours(canvas.parentElement!, ["ink", "mut", "line", "panel"]) as unknown as Colours);
  };
  paint();
  const stop = still.matches ? () => {} : loop((dt) => { t += dt; paint(); });
  return { redraw: paint, stop };
}

/** One wavelength of the selected range's centre frequency, drawn to scale in a round-numbered window. */
export function waveStrip(canvas: HTMLCanvasElement, n: AtlasNode, caption: HTMLElement): Anim {
  const f = centre(n.range![0], n.range![1]), lam = lambdaM(f), win = niceLength(lam * 3), col = n.kind === "use" ? familyOf(n).colour : "";
  const m = fmtLength;
  caption.textContent = `One wavelength at ${n.name}'s centre frequency, drawn to scale. Window ${m(win)}. Slowed down.`;
  return animate(canvas, (g, w, h, t, c) => {
    g.strokeStyle = c.line; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.strokeStyle = col || c.ink; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= w; i++) { const y = h / 2 - Math.sin(2 * Math.PI * ((i / w) * win / lam - t * 0.35)) * (h / 2 - 12); i ? g.lineTo(i, y) : g.moveTo(i, y); }
    g.stroke(); g.lineWidth = 1;
    const L = (lam / win) * w; g.strokeStyle = c.mut; g.beginPath(); g.moveTo(6, h - 8); g.lineTo(6 + L, h - 8); g.moveTo(6, h - 12); g.lineTo(6, h - 4); g.moveTo(6 + L, h - 12); g.lineTo(6 + L, h - 4); g.stroke();
    g.font = '11px "IBM Plex Sans", system-ui, sans-serif'; const lab = `λ = ${m(lam)}`, lx = Math.min(12 + L, w - 80); g.fillStyle = c.panel; g.fillRect(lx - 3, h - 22, g.measureText(lab).width + 6, 14); g.fillStyle = c.mut; g.fillText(lab, lx, h - 14);
  });
}

/** Cross-section of a half-wave dipole (or quarter-wave monopole) pattern, with wavefronts leaving, shaped by it. */
export function patternPlot(canvas: HTMLCanvasElement, monopole: boolean): Anim {
  return animate(canvas, (g, w, h, t, c) => {
    const cx = w / 2, cy = monopole ? h - 24 : h / 2, R = Math.min(w / 2, monopole ? h - 36 : h / 2) - 14;
    g.strokeStyle = c.line; g.lineWidth = 1; for (const r of [0.33, 0.66, 1]) { g.beginPath(); g.arc(cx, cy, R * r, monopole ? Math.PI : 0, monopole ? 2 * Math.PI : 7); g.stroke(); }
    const pts = (scale: number) => { g.beginPath(); let first = true; for (let i = 0; i <= 360; i++) { const a = (i / 360) * 2 * Math.PI, th = Math.acos(Math.max(-1, Math.min(1, Math.sin(a)))), e = halfWavePattern(th, monopole);
      if (monopole && Math.sin(a) < 0) { first = true; continue; } const px = cx + Math.cos(a) * e * R * scale, py = cy - Math.sin(a) * e * R * scale; first ? g.moveTo(px, py) : g.lineTo(px, py); first = false; } g.stroke(); };
    for (let k = 0; k < 3; k++) { const ph = (t * 0.25 + k / 3) % 1; g.globalAlpha = 1 - ph; g.strokeStyle = c.mut; pts(ph); } g.globalAlpha = 1;
    g.strokeStyle = c.ink; g.lineWidth = 2; pts(1); g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - R * 0.2); g.lineTo(cx, monopole ? cy : cy + R * 0.2); g.stroke();
    if (monopole) { g.lineWidth = 1; g.strokeStyle = c.mut; g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.stroke(); g.fillStyle = c.mut; g.font = '11px "IBM Plex Sans", system-ui, sans-serif'; g.fillText("ground", cx + R - 44, cy + 14); }
  });
}

/** Standing wave on a line for a given VSWR: the wave, and the dashed envelope it fills. */
export function swrPlot(canvas: HTMLCanvasElement, vswr: () => number): Anim {
  return animate(canvas, (g, w, h, t, c) => {
    const m = matchFromVswr(vswr()), top = 1 + m.gamma, y = (v: number) => h / 2 - (v / top) * (h / 2 - 18), L = 2; // two wavelengths, generator on the left, load on the right
    g.strokeStyle = c.line; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.strokeStyle = c.mut; g.setLineDash([4, 4]);
    for (const sg of [1, -1]) { g.beginPath(); for (let i = 0; i <= w; i++) { const d = L - (i / w) * L, yy = h / 2 - sg * (m.envelope(d) / top) * (h / 2 - 18); i ? g.lineTo(i, yy) : g.moveTo(i, yy); } g.stroke(); }
    g.setLineDash([]); g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= w; i++) { const d = L - (i / w) * L, v = lineVoltage(m.gamma, d, -t * 3); i ? g.lineTo(i, y(v)) : g.moveTo(i, y(v)); }
    g.stroke(); g.lineWidth = 1; g.fillStyle = c.mut; g.font = '11px "IBM Plex Sans", system-ui, sans-serif'; g.fillText("generator", 6, 12); g.textAlign = "right"; g.fillText("load", w - 6, 12); g.textAlign = "left";
  });
}
