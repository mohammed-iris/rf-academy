// Pure helpers for the Atlas ruler: a log frequency axis you can zoom and pan. No DOM.
export type View = [number, number]; // log10 of the left and right frequency
export const FULL: View = [Math.log10(3e3), Math.log10(3e11)];
export const MIN_SPAN = 0.15; // decades: about 1.4x between the edges at most zoom

/** Greedy lane packing in log space: sorted by start, each item takes the first lane that is free. Returns lanes in input order. */
export function packLanes(items: { lo: number; hi: number }[], gap = 0.04): number[] {
  const order = items.map((_, i) => i).sort((a, b) => items[a].lo - items[b].lo);
  const ends: number[] = [], out = new Array<number>(items.length).fill(0);
  for (const i of order) {
    const s = Math.log10(items[i].lo), e = Math.log10(items[i].hi);
    let lane = ends.findIndex((x) => x < s - gap);
    if (lane < 0) { lane = ends.length; ends.push(e); } else ends[lane] = e;
    out[i] = lane;
  }
  return out;
}

export function clampView(v: View, full: View = FULL): View {
  const span = Math.min(Math.max(v[1] - v[0], MIN_SPAN), full[1] - full[0]);
  let a = v[0], b = a + span;
  if (a < full[0]) { a = full[0]; b = a + span; }
  if (b > full[1]) { b = full[1]; a = b - span; }
  return [a, b];
}

/** Zoom by factor k (<1 zooms in) keeping the frequency under the cursor (log value c) where it is. */
export function zoomView(v: View, c: number, k: number, full: View = FULL): View {
  return clampView([c - (c - v[0]) * k, c + (v[1] - c) * k], full);
}

/** View that frames a frequency range with some air around it. */
export function fitRange(lo: number, hi: number, full: View = FULL): View {
  const a = Math.log10(lo), b = Math.log10(hi), pad = Math.max((b - a) * 0.35, 0.05);
  return clampView([a - pad, b + pad], full);
}

/** Tick marks for the visible span: decades always, 2-9 or 1-2-5 when there is room. */
export function ticks(v: View, widthPx: number): { f: number; lf: number; major: boolean }[] {
  const perDecade = widthPx / (v[1] - v[0]);
  const steps = perDecade > 260 ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : perDecade > 110 ? [1, 2, 5] : [1];
  const out: { f: number; lf: number; major: boolean }[] = [];
  for (let k = Math.floor(v[0]); k <= Math.ceil(v[1]); k++)
    for (const m of steps) { const f = m * 10 ** k, lf = Math.log10(f); if (lf >= v[0] && lf <= v[1]) out.push({ f, lf, major: m === 1 }); }
  return out;
}

/** A round window length (1, 2 or 5 times a power of ten) near x. */
export function niceLength(x: number): number {
  const p = 10 ** Math.floor(Math.log10(x)), m = x / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Geometric centre of a range: the natural "middle" on a log axis. */
export const centre = (lo: number, hi: number) => Math.sqrt(lo * hi);
