// Writes the radar parameter figure into pages/matched-filter.md, between the figure tags. Everything is to scale.
// Run after changing a value: node scripts/timing-figure.mjs
import { readFileSync, writeFileSync } from "node:fs";
const c = 3e8, T = 20e-6, PRI = 1000e-6, B = 150e6, R = 60e3, GAP = 10;
const X0 = 20, X1 = 340, Y = 158; // plot edges and base line in a 360 x 200 panel
const n = (v) => +v.toFixed(1);
const text = (x, y, s, o = {}) => `<text x="${n(x)}" y="${y}" text-anchor="${o.at ?? "start"}" fill="var(--${o.c ?? "mut"})" font-size="${o.size ?? 12}" font-weight="${o.w ?? 400}">${s}</text>`;
const line = (x1, y1, x2, y2, col = "mut", w = 1.25, dash = "") => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="var(--${col})" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`;
const span = (a, b, y) => line(a, y, b, y, "ink", 1) + line(a, y - 4, a, y + 4, "ink", 1) + line(b, y - 4, b, y + 4, "ink", 1);
const box = (x, y, w, h, col = "trace", op = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="var(--${col})" opacity="${op}"/>`;
const panel = (title, body) => `<svg viewBox="0 0 360 200" role="img" aria-label="${title}">${text(X0, 18, title, { c: "ink", size: 14, w: 600 })}${body}</svg>`;

// 1. Two pulses, one interval apart
const t = (s) => X0 + (s / (PRI + 3 * T)) * (X1 - X0), H = 70;
const cycle = panel("One cycle: PRI 1,000 µs", [
  line(X0, Y, X1, Y), box(t(0), Y - H, t(T) - t(0), H), box(t(PRI), Y - H, t(PRI + T) - t(PRI), H),
  span(t(0), t(PRI), 52), text((t(0) + t(PRI)) / 2, 44, "PRI = 1 / PRF", { at: "middle", c: "ink" }),
  span(t(T), t(PRI), 128), text((t(T) + t(PRI)) / 2, 120, "listening, 980 µs", { at: "middle", c: "ink" }),
  text(t(T) + 6, 92, "pulse width, 20 µs", { c: "ink" }),
  text(X0, 176, "0"), text(t(PRI), 176, "1,000 µs", { at: "middle" }), text(X0, 194, "Duty cycle 20 / 1,000 = 2%"),
].join(""));

// 2. The same interval read as distance
const RU = (c * PRI) / 2, RB = (c * T) / 2, r = (m) => X0 + (m / RU) * (X1 - X0);
const range = panel("What the timing allows in range", [
  box(r(0), 88, r(RB) - r(0), 70, "mut", 0.55), box(r(RB), 88, r(RU) - r(RB), 70, "trace", 0.14), line(X0, Y, X1, Y),
  line(r(R), 88, r(R), Y, "trace", 2.5), text(r(R), 80, "jets, 60 km", { at: "middle", c: "ink" }),
  text(X0, 60, "blind, 0 to 3 km", { c: "ink" }), line(r(RB / 2), 65, r(RB / 2), 86, "ink", 1),
  text(X1, 80, "unambiguous to 150 km", { at: "end", c: "ink" }),
  text(X0, 176, "0"), text(r(R), 176, "60", { at: "middle" }), text(X1, 176, "150 km", { at: "end" }), text(X0, 194, "Range = c × delay / 2"),
].join(""));

// 3. Frequency during the pulse
const cx0 = 84, cx1 = 270, fy = (f) => Y - 14 - (f / B) * 78;
const chirp = panel("Inside the pulse: the chirp", [
  line(cx0, 48, cx0, Y), line(cx0, Y, X1, Y), line(cx0, fy(0), 290, fy(0), "line", 1), line(cx0, fy(B), 290, fy(B), "line", 1),
  line(cx0, fy(0), cx1, fy(B), "trace", 2.5),
  text(cx0 - 6, fy(B) + 4, "10.150 GHz", { at: "end" }), text(cx0 - 6, fy(0) + 4, "10.000 GHz", { at: "end" }),
  line(290, fy(0), 290, fy(B), "ink", 1), line(286, fy(0), 294, fy(0), "ink", 1), line(286, fy(B), 294, fy(B), "ink", 1),
  text(298, 102, "B =", { c: "ink" }), text(298, 117, "150 MHz", { c: "ink" }),
  text(cx0, 176, "0"), text(cx1, 176, "T = 20 µs", { at: "middle" }), text(X0, 194, "Chirp rate B / T = 7.5 MHz per µs"),
].join(""));

// 4. Matched filter output: |(1 - |s|/T) sinc(B s (1 - |s|/T))| for each echo, summed
const one = (s) => { const k = 1 - Math.abs(s) / T, a = Math.PI * B * s * k; return k * (Math.abs(a) < 1e-9 ? 1 : Math.sin(a) / a); };
const dt = (2 * GAP) / c, s0 = -30e-9, s1 = dt + 30e-9, sx = (s) => X0 + ((s - s0) / (s1 - s0)) * (X1 - X0), HS = 78;
const pts = Array.from({ length: 521 }, (_, i) => { const s = s0 + ((s1 - s0) * i) / 520; return `${n(sx(s))} ${n(Y - HS * Math.abs(one(s) + one(s - dt)))}`; });
const half = 0.5 / B, yw = Y - HS * one(half);
const spikes = panel("After the filter: two spikes", [
  line(X0, Y, X1, Y), `<path d="M${pts.join("L")}" fill="none" stroke="var(--trace)" stroke-width="1.75"/>`,
  span(sx(0), sx(dt), 62), text((sx(0) + sx(dt)) / 2, 54, "67 ns = 10 m between jets", { at: "middle", c: "ink" }),
  span(sx(-half), sx(half), yw), text(sx(half) + 8, n(yw) + 4, "1 / B = 6.7 ns = 1 m", { c: "ink" }),
  text(sx(0), 176, "400 µs", { at: "middle" }), text(sx(dt), 176, "+ 67 ns", { at: "middle" }), text(X0, 194, "Compression B × T = 3,000"),
].join(""));

const fig = `<figure class="panels">${cycle}${range}${chirp}${spikes}<figcaption>The example radar, each panel to scale. The spikes are calculated without noise.</figcaption></figure>`;
const file = new URL("../pages/matched-filter.md", import.meta.url), md = readFileSync(file, "utf8");
const intro = "The example column is the radar above, with a typical solid-state peak power of 200 W.\n\n";
const out = /<figure class="panels">.*<\/figure>/.test(md) ? md.replace(/<figure class="panels">.*<\/figure>/, () => fig) : md.replace(intro, () => `${fig}\n\n${intro}`);
if (!out.includes(fig)) throw new Error("place for the figure not found");
writeFileSync(file, out);
