// Small formatting and DOM helpers shared by the views.
export const fmtHz = (f: number) => (f >= 1e9 ? `${+(f / 1e9).toPrecision(3)} GHz` : f >= 1e6 ? `${+(f / 1e6).toPrecision(3)} MHz` : `${+(f / 1e3).toPrecision(3)} kHz`);
export const fmtWave = (f: number) => {
  const m = 3e8 / f;
  return m >= 1000 ? `${+(m / 1000).toPrecision(2)} km` : m >= 1 ? `${+m.toPrecision(2)} m` : m >= 0.01 ? `${+(m * 100).toPrecision(2)} cm` : `${+(m * 1000).toPrecision(2)} mm`;
};
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", html = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
export const still = matchMedia("(prefers-reduced-motion: reduce)");

/** requestAnimationFrame loop that stops when the returned function is called. */
export function loop(frame: (dt: number) => void): () => void {
  let id = 0, last = performance.now(), on = true;
  const step = (ms: number) => { if (!on) return; frame(Math.min(0.1, (ms - last) / 1000)); last = ms; id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  return () => { on = false; cancelAnimationFrame(id); };
}
