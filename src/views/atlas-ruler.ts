// The Atlas ruler: the whole radio spectrum on one log axis. Scroll or pinch to zoom, drag to pan, click a band or a
// service. Bands on a thin strip, services as bars in lanes, a minimap below. Every position comes from the tree.
import { bands, familyOf, uses } from "../atlas/data";
import { centre, clampView, FULL, fitRange, packLanes, ticks, zoomView, type View } from "../atlas/spectrum-math";
import type { AtlasNode } from "../curate/types";
import { fmtHz, still, themeColours } from "./format";

const LANE0 = 50, LANE_H = 24, STRIP_H = 28;
const lanes = packLanes(uses.map((u) => ({ lo: u.range![0], hi: u.range![1] })));
const laneOf = new Map(uses.map((u, i) => [u.id, lanes[i]]));
export const RULER_HEIGHT = LANE0 + (Math.max(...lanes) + 1) * LANE_H + 34;

export interface RulerHandle { select(n: AtlasNode | null): void; destroy(): void }

export function createRuler(host: HTMLElement, onPick: (n: AtlasNode) => void, initial: AtlasNode | null): RulerHandle {
  host.classList.add("at-ruler");
  host.innerHTML = `<canvas class="at-cv" tabindex="0" role="img" aria-label="Radio spectrum on a logarithmic frequency axis, 3 kHz to 300 GHz. Scroll to zoom, drag to pan, arrow keys to pan, plus and minus to zoom. The services are also listed in the Services tab."></canvas>
    <canvas class="at-mini" aria-hidden="true"></canvas><div class="at-tip" role="status"></div>
    <div class="at-zoom"><button class="btn" data-z="in" aria-label="Zoom in">+</button><button class="btn" data-z="out" aria-label="Zoom out">−</button><button class="btn" data-z="fit">Fit</button><button class="btn" data-z="all">All</button></div>`;
  const cv = host.querySelector<HTMLCanvasElement>(".at-cv")!, mini = host.querySelector<HTMLCanvasElement>(".at-mini")!, tip = host.querySelector<HTMLElement>(".at-tip")!;
  const g = cv.getContext("2d")!, mg = mini.getContext("2d")!;
  let W = 0, view: View = FULL, sel: AtlasNode | null = initial, anim = 0;
  const hit = new Map<string, [number, number, number, number]>();
  const css = () => themeColours(host, ["ink", "mut", "line", "panel", "surf", "bg", "trace"]) as { ink: string; mut: string; line: string; panel: string; surf: string; bg: string; trace: string };
  const x = (lf: number) => ((lf - view[0]) / (view[1] - view[0])) * W, inv = (px: number) => view[0] + (px / W) * (view[1] - view[0]);
  const selBand = () => (sel ? (sel.kind === "band" ? sel : bands.find((b) => b.id === sel!.parent)) : undefined);

  function size() {
    const r = host.getBoundingClientRect(), d = devicePixelRatio || 1; W = r.width;
    cv.style.height = `${RULER_HEIGHT}px`; cv.width = W * d; cv.height = RULER_HEIGHT * d; g.setTransform(d, 0, 0, d, 0, 0);
    mini.style.height = "26px"; mini.width = W * d; mini.height = 26 * d; mg.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  function draw() {
    const c = css(), H = RULER_HEIGHT, band = selBand();
    g.clearRect(0, 0, W, H); g.font = '12px "IBM Plex Sans", system-ui, sans-serif'; g.textBaseline = "middle";
    bands.forEach((b, i) => { // band strip
      const a = x(Math.log10(b.range![0])), z = x(Math.log10(b.range![1])); if (z < 0 || a > W) return;
      g.fillStyle = band?.id === b.id ? c.surf : i % 2 ? c.panel : c.surf; g.fillRect(a, 6, z - a - 1, STRIP_H);
      if (band?.id === b.id) { g.fillStyle = c.trace; g.fillRect(a, 6 + STRIP_H - 2, z - a - 1, 2); }
      const w = z - a; g.fillStyle = band?.id === b.id ? c.ink : c.mut;
      g.fillText(w > 170 ? `${b.name}  ${fmtHz(b.range![0])} to ${fmtHz(b.range![1])}` : w > 36 ? b.name : "", Math.max(a, 0) + 8, 21);
      hit.set(b.id, [a, 6, z - a, STRIP_H]);
    });
    const tk = ticks(view, W); g.strokeStyle = c.line; g.lineWidth = 1; // grid
    for (const t of tk) { const px = Math.round(x(t.lf)) + 0.5; g.beginPath(); g.moveTo(px, 38); g.lineTo(px, H - 24); g.stroke(); }
    const boxes: [number, number, number, number][] = []; // services
    for (const u of uses) {
      const a = x(Math.log10(u.range![0])), z = x(Math.log10(u.range![1])), y = LANE0 - 8 + laneOf.get(u.id)! * LANE_H, w = Math.max(z - a, 3);
      if (z < -80 || a > W + 80) { hit.delete(u.id); continue; }
      const inBand = !band || u.parent === band.id, on = sel?.id === u.id, col = familyOf(u).colour;
      g.globalAlpha = inBand ? 1 : 0.28; g.fillStyle = col + "40"; g.fillRect(a, y, w, 18); g.fillStyle = col; g.fillRect(a, y, w, 3);
      if (on) { g.strokeStyle = c.trace; g.lineWidth = 2; g.strokeRect(a - 1, y - 1, w + 2, 20); g.lineWidth = 1; }
      g.globalAlpha = 1; hit.set(u.id, [a, y, w, 18]);
    }
    const order = [...uses].filter((u) => hit.has(u.id)).sort((p, q) => hit.get(q.id)![2] - hit.get(p.id)![2]); // labels, widest first, no overlaps
    for (const u of order) {
      const [a, y, w] = hit.get(u.id)!, tw = g.measureText(u.name).width, inside = w > tw + 12, x0 = inside ? a + 6 : a + w + 5;
      if (x0 < 2 || x0 + tw > W - 2) continue; const box: [number, number, number, number] = [x0 - 3, y, x0 + tw + 3, y + 18];
      if (boxes.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue; boxes.push(box);
      g.globalAlpha = !band || u.parent === band.id ? 1 : 0.4; g.fillStyle = c.ink; g.fillText(u.name, x0, y + 10); g.globalAlpha = 1;
    }
    g.strokeStyle = c.mut; g.beginPath(); g.moveTo(0, H - 22.5); g.lineTo(W, H - 22.5); g.stroke(); g.fillStyle = c.mut; g.textBaseline = "top"; // axis
    for (const t of tk) { const px = x(t.lf); g.beginPath(); g.moveTo(px + 0.5, H - 22); g.lineTo(px + 0.5, H - (t.major ? 15 : 18)); g.stroke(); if (t.major || tk.length < 14) g.fillText(fmtHz(t.f), px + 3, H - 16); }
    g.textBaseline = "middle";
    const mx = (lf: number) => ((lf - FULL[0]) / (FULL[1] - FULL[0])) * W; // minimap
    mg.clearRect(0, 0, W, 26);
    bands.forEach((b, i) => { mg.fillStyle = i % 2 ? c.panel : c.surf; const a = mx(Math.log10(b.range![0])); mg.fillRect(a, 3, mx(Math.log10(b.range![1])) - a - 1, 20); });
    for (const u of uses) { mg.fillStyle = familyOf(u).colour; const a = mx(Math.log10(u.range![0])); mg.fillRect(a, 22 - (laneOf.get(u.id)! % 3) * 4, Math.max(2, mx(Math.log10(u.range![1])) - a), 2); }
    mg.strokeStyle = c.trace; mg.lineWidth = 1.5; mg.strokeRect(mx(view[0]) + 0.5, 1.5, mx(view[1]) - mx(view[0]), 23);
  }
  function fly(to: View) {
    cancelAnimationFrame(anim); const from = view, t0 = performance.now(); to = clampView(to);
    const step = (t: number) => { const p = still.matches ? 1 : Math.min(1, (t - t0) / 450), e = 1 - (1 - p) ** 3; view = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]; draw(); if (p < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  const fitNode = (n: AtlasNode) => fly(fitRange(n.range![0], n.range![1]));
  const pick = (e: { offsetX: number; offsetY: number }) => {
    for (const u of uses) { const h = hit.get(u.id); if (h && e.offsetX >= h[0] - 2 && e.offsetX <= h[0] + h[2] + 2 && e.offsetY >= h[1] && e.offsetY <= h[1] + h[3]) return u; }
    if (e.offsetY >= 6 && e.offsetY <= 6 + STRIP_H) { const f = 10 ** inv(e.offsetX); return bands.find((b) => f >= b.range![0] && f < b.range![1]); }
    return undefined;
  };

  let drag: { x: number; v: View } | null = null, moved = 0;
  const onWheel = (e: WheelEvent) => { e.preventDefault(); view = zoomView(view, inv(e.offsetX), e.deltaY > 0 ? 1.2 : 1 / 1.2); draw(); };
  const onDown = (e: PointerEvent) => { drag = { x: e.clientX, v: view }; moved = 0; cv.setPointerCapture(e.pointerId); };
  const onMove = (e: PointerEvent) => {
    if (drag) { const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx)); if (moved > 3) { cv.classList.add("drag"); const s = (drag.v[1] - drag.v[0]) / W; view = clampView([drag.v[0] - dx * s, drag.v[1] - dx * s]); draw(); } return; }
    const h = pick(e); if (!h) { tip.style.display = "none"; return; }
    tip.style.display = "block"; tip.style.left = `${Math.min(e.offsetX + 12, W - 240)}px`; tip.style.top = `${e.offsetY + 18}px`; tip.textContent = `${h.name}: ${fmtHz(h.range![0])} to ${fmtHz(h.range![1])}`;
  };
  const onUp = () => { cv.classList.remove("drag"); drag = null; };
  const onClick = (e: MouseEvent) => { if (moved >= 4) return; const h = pick(e); if (h) { sel = h; fitNode(h); onPick(h); } };
  const onKey = (e: KeyboardEvent) => {
    const span = view[1] - view[0], mid = (view[0] + view[1]) / 2;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const d = (e.key === "ArrowLeft" ? -1 : 1) * span * 0.2; view = clampView([view[0] + d, view[1] + d]); }
    else if (e.key === "+" || e.key === "=") view = zoomView(view, mid, 1 / 1.5); else if (e.key === "-") view = zoomView(view, mid, 1.5); else return;
    e.preventDefault(); draw();
  };
  cv.addEventListener("wheel", onWheel, { passive: false }); cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove);
  cv.addEventListener("pointerup", onUp); cv.addEventListener("click", onClick); cv.addEventListener("keydown", onKey); cv.addEventListener("pointerleave", () => { tip.style.display = "none"; });
  mini.addEventListener("pointerdown", (e) => { const sp = view[1] - view[0], c = FULL[0] + (e.offsetX / W) * (FULL[1] - FULL[0]); view = clampView([c - sp / 2, c + sp / 2]); draw(); });
  host.querySelector<HTMLElement>(".at-zoom")!.addEventListener("click", (e) => {
    const z = (e.target as HTMLElement).dataset.z, mid = (view[0] + view[1]) / 2; if (!z) return;
    if (z === "in") fly(zoomView(view, mid, 1 / 1.5)); else if (z === "out") fly(zoomView(view, mid, 1.5)); else if (z === "all") fly(FULL); else { const n = sel; if (n?.range) fitNode(n); else fly(FULL); }
  });
  const ro = new ResizeObserver(size); ro.observe(host);
  if (initial?.range) view = fitRange(initial.range[0], initial.range[1]);
  size();
  return {
    select(n) { sel = n; if (n?.range) fitNode(n); else fly(FULL); },
    destroy() { cancelAnimationFrame(anim); ro.disconnect(); },
  };
}

export { centre };
