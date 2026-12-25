// Writes the figures into experiments/pulsed-fmcw.md, each between its own marks. Plots are calculated and to scale unless their caption says otherwise.
// Run after changing a value: node scripts/compare-figures.mjs
import { readFileSync, writeFileSync } from "node:fs";
const c = 3e8, TP = 20e-6, PRI = 1e-3, BP = 150e6, FP = 10e9, PP = 200; // pulsed
const T = 1e-3, B = 250e6, F0 = 10.25e9, P = 4; // FMCW
const X0 = 20, X1 = 340, Y = 158;
const n = (v) => +v.toFixed(1);
const text = (x, y, s, o = {}) => `<text x="${n(x)}" y="${n(y)}" text-anchor="${o.at ?? "start"}" fill="var(--${o.c ?? "mut"})" font-size="${o.size ?? 12}" font-weight="${o.w ?? 400}">${s}</text>`;
const line = (x1, y1, x2, y2, col = "mut", w = 1.25, dash = "") => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="var(--${col})" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`;
const span = (a, b, y) => line(a, y, b, y, "ink", 1) + line(a, y - 4, a, y + 4, "ink", 1) + line(b, y - 4, b, y + 4, "ink", 1);
const rect = (x, y, w, h, col = "trace", op = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="var(--${col})" opacity="${op}"/>`;
const panel = (title, body, h = 200) => `<svg viewBox="0 0 360 ${h}" role="img" aria-label="${title}">${text(X0, 18, title, { c: "ink", size: 14, w: 600 })}${body.join("")}</svg>`;
const fig = (caption, ...panels) => `<figure class="panels">${panels.join("")}<figcaption>${caption}</figcaption></figure>`;
const mid = { at: "middle", c: "ink" }, ink = { c: "ink" };
const figs = {};

// 1. Frequency against time. Delays are drawn longer than real.
const slope = (x, w, col) => line(x, Y - 10, x + w, Y - 84, col, 2.5);
figs.timing = fig("Frequency against time. Sent signals are green. The delays and the pulse are drawn wider than real.",
  panel("Pulsed: send, stop, listen", [
    line(X0, 44, X0, Y), line(X0, Y, X1, Y), slope(30, 16, "trace"), slope(130, 16, "ink"), slope(260, 16, "trace"),
    span(30, 130, 60), text(80, 52, "delay = range", mid), text(200, 120, "listening", { at: "middle" }),
    text(34, 176, "sent", ink), text(138, 176, "echo", mid), text(X1, 176, "time", { at: "end" })]),
  panel("FMCW: always sending", [
    line(X0, 44, X0, Y), line(X0, Y, X1, Y), line(X0, Y - 10, 220, Y - 100, "trace", 2.5), line(220, Y - 10, X1, Y - 64, "trace", 2.5),
    line(60, Y - 10, 260, Y - 100, "ink", 2.5), line(260, Y - 10, X1, Y - 46, "ink", 2.5),
    line(150, Y - 10 - 58.5, 150, Y - 10 - 40.5, "ink", 4), text(158, 116, "beat = range", ink),
    text(92, 92, "sent", mid), text(92, 150, "echo", mid), text(X1, 176, "time", { at: "end" })]));

// 2. Power against time, over 1.06 ms. Both to the same scale.
const tx = (s) => X0 + (s / 1.06e-3) * (X1 - X0), py = (w) => (w / PP) * 84;
figs.energy = fig("Transmitted power, both panels to the same scale. The shaded areas are equal: 4 mJ.",
  panel("Pulsed: 200 W for 20 µs", [line(X0, Y, X1, Y), rect(tx(0), Y - py(PP), tx(TP) - tx(0), py(PP)), rect(tx(PRI), Y - py(PP), tx(TP) - tx(0), py(PP)),
    text(tx(TP) + 8, 84, "200 W peak", ink), text(tx(TP) + 8, 102, "200 W × 20 µs = 4 mJ", ink), text(X0, 176, "0"), text(tx(PRI), 176, "1,000 µs", { at: "middle" })]),
  panel("FMCW: 4 W all the time", [line(X0, Y, X1, Y), rect(tx(0), Y - py(P), tx(PRI) - tx(0), py(P)), rect(tx(PRI) + 1.5, Y - py(P), X1 - tx(PRI) - 1.5, py(P)),
    text(tx(TP) + 8, 124, "4 W", ink), text(tx(TP) + 8, 142, "4 W × 1,000 µs = 4 mJ", ink), text(X0, 176, "0"), text(tx(PRI), 176, "1,000 µs", { at: "middle" })]));

// 3. What the receiver does
const block = (x, y, w, s, on = false) => `<rect x="${x}" y="${y}" width="${w}" height="34" rx="6" fill="none" stroke="var(--${on ? "trace" : "mut"})" stroke-width="${on ? 2 : 1.25}"/>${text(x + w / 2, y + 21, s, mid)}`;
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = (d) => `${n(x2 - 7 * Math.cos(a + d))} ${n(y2 - 7 * Math.sin(a + d))}`; return line(x1, y1, x2, y2, "ink", 1.25) + `<path d="M${h(0.45)}L${n(x2)} ${n(y2)}L${h(-0.45)}" fill="none" stroke="var(--ink)" stroke-width="1.25"/>`; };
figs.chain = fig("From antenna to range. The green blocks turn the echo into a peak.",
  panel("Pulsed", [block(20, 40, 92, "Transmitter"), block(134, 40, 70, "Switch"), block(248, 40, 92, "One antenna"), arrow(112, 57, 134, 57), arrow(204, 52, 248, 52), arrow(248, 62, 204, 62),
    block(116, 104, 106, "Matched filter", true), arrow(169, 74, 169, 104), block(20, 164, 92, "Copy of pulse"), arrow(66, 164, 116, 130), line(66, 74, 66, 164, "mut", 1, "4 4"),
    block(248, 104, 92, "Peak in time"), arrow(222, 121, 248, 121), text(294, 156, "R = c × t ÷ 2", mid)], 210),
  panel("FMCW", [block(20, 40, 92, "Transmitter"), block(248, 40, 92, "TX antenna"), arrow(112, 57, 248, 57), block(20, 104, 92, "RX antenna"),
    block(134, 104, 70, "Mixer", true), arrow(112, 121, 134, 121), line(169, 57, 169, 94, "ink", 1.25), arrow(169, 92, 169, 104), text(177, 86, "copy of sweep", { c: "mut" }),
    block(226, 104, 48, "Filter"), arrow(204, 121, 226, 121), block(292, 104, 48, "FFT", true), arrow(274, 121, 292, 121),
    block(216, 164, 124, "Peak in frequency"), arrow(316, 138, 316, 164), text(200, 185, "R = c × f × T ÷ 2B", { at: "end", c: "ink" })], 210));

// 4. Two boats 3 m apart, seen by both. Echo phases from the range, no noise.
const R1 = 10500, R2 = 10497, HS = 84, sinc = (a) => (Math.abs(a) < 1e-9 ? 1 : Math.sin(a) / a);
const add = (parts) => Math.hypot(parts.reduce((s, [a, p]) => s + a * Math.cos(p), 0), parts.reduce((s, [a, p]) => s + a * Math.sin(p), 0));
const pulsed = (r) => add([R1, R2].map((q) => { const s = (2 * (r - q)) / c, k = 1 - Math.abs(s) / TP; return [k * sinc(Math.PI * BP * s * k), -2 * Math.PI * (((FP + BP / 2) * 2 * q / c) % 1)]; }));
const fmcw = (r) => add([R1, R2].map((q) => { const d = (2 * q) / c, w = (B / T) * (d - (2 * r) / c), l = T - d; return [(l / T) * sinc(Math.PI * w * l), 2 * Math.PI * ((F0 * d - (B / T) * d * d / 2 + w * (d + l / 2)) % 1)]; }));
const rx = (r) => X0 + ((r - (R2 - 4)) / 11) * (X1 - X0);
const curve = (f) => `<path d="M${Array.from({ length: 441 }, (_, i) => { const r = R2 - 4 + (i / 440) * 11; return `${n(rx(r))} ${n(Y - HS * f(r))}`; }).join("L")}" fill="none" stroke="var(--trace)" stroke-width="1.75"/>`;
const boats = (a, b, foot) => [text(rx(R2), 52, "10,497 m", mid), text(rx(R1), 52, "10,500 m", mid), text(rx(R2), 176, a, { at: "middle" }), text(rx(R1), 176, b, { at: "middle" }), text(X0, 194, foot)];
figs.peaks = fig("Two equal boats, 3 m apart. Calculated without noise.",
  panel("Pulsed: matched filter output", [line(X0, Y, X1, Y), curve(pulsed), ...boats("69.98 µs", "70.00 µs", "Axis: delay. 20 ns between the peaks")]),
  panel("FMCW: FFT output", [line(X0, Y, X1, Y), curve(fmcw), ...boats("17.495 MHz", "17.500 MHz", "Axis: beat frequency. 5 kHz between the peaks")]));

// 5. Close in, 0 to 20 km
const kx = (km) => X0 + (km / 20) * (X1 - X0), steps = Array.from({ length: 12 }, (_, i) => rect(kx(i / 4), 84, kx(0.25) - X0 + 0.3, Y - 84, "mut", 0.6 * (1 - i / 12) ** 2)).join("");
const axis = [line(X0, Y, X1, Y), text(X0, 176, "0"), text(kx(10), 176, "10", { at: "middle" }), text(X1, 176, "20 km", { at: "end" })];
figs.close = fig("The first 20 km. The blind zone is to scale. How far leakage reaches depends on the radar, so its shading is only a sketch.",
  panel("Pulsed: blind while sending", [rect(kx(0), 84, kx(3) - X0, Y - 84, "mut", 0.55), rect(kx(3), 84, X1 - kx(3), Y - 84, "trace", 0.14), text(X0, 74, "blind to 3 km", ink), text(X1, 74, "can detect", { at: "end", c: "ink" }), ...axis]),
  panel("FMCW: leakage near zero", [rect(kx(0), 84, X1 - X0, Y - 84, "trace", 0.14), steps, text(X0, 74, "leakage hides weak targets", ink), text(X1, 74, "can detect", { at: "end", c: "ink" }), ...axis]));

const file = new URL("../experiments/pulsed-fmcw.md", import.meta.url);
let md = readFileSync(file, "utf8");
for (const [id, svg] of Object.entries(figs)) {
  const re = new RegExp(`<!-- fig:${id} -->[^]*?<!-- /fig -->`);
  if (!re.test(md)) throw new Error(`no place for ${id}`);
  md = md.replace(re, () => `<!-- fig:${id} -->\n${svg}\n<!-- /fig -->`);
}
writeFileSync(file, md);
