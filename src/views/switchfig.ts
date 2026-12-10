// "Switching on" figure for story chapter 4: the switch-on simulation (src/switchon.ts) drives the 3D cable and
// antenna, a scope shows the waves meeting at the feed, and the numbered steps from the chapter's
// "## Switching on" section light up as the simulation reaches them.
import { marked } from "marked";
import { Pane } from "tweakpane";
import * as Essentials from "@tweakpane/plugin-essentials";
import type { ButtonGridApi, RadioGridApi } from "@tweakpane/plugin-essentials";
import { dipole3d, PALETTES, type Drive, type Focus, type Palette } from "../animations/dipole3d";
import { colour } from "../animations/common";
import { SwitchOn, steady } from "../switchon";
import { loop, still } from "./format";

const PERIOD = 3; // seconds per cycle at speed 1, as in the other figures
const CABLE_LEN = 0.8; // wavelengths: 10 cm at 2.4 GHz, short so the antenna fills more of the picture

/** The numbered items of the chapter's "Switching on" section. */
export function switchSteps(text: string): string[] {
  return (text ?? "").split(/^\s*\d+\.\s+/m).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
}

export function switchFigure(steps: string[]) {
  return `<figure class="rc-fig rc-labfig rc-switch">
    <div class="rc-fighead"><span class="rc-k hot">Watch it happen</span><b>Switching on</b><span>From the first wave leaving the radio to a steady standing wave on the antenna. The simulation pauses at each step; press Continue.</span></div>
    <div class="rc-labbody"><div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of the radio, the cable and the antenna as the transmitter switches on. Drag to turn, scroll to zoom."></div>
      <div class="rc-cap"><span class="d3e">■ electric field</span> (and positive charge) · <span class="d3h">■ magnetic field</span> (and crowded electrons) · dots: electrons</div>
      <div class="rc-now" aria-live="polite"><p data-now>${marked.parseInline(steps[0] ?? "", { async: false }) as string}</p><button class="rc-btn hot sm" data-go>Switch on</button></div>
      <canvas class="rc-ray rc-scope" aria-hidden="true"></canvas><canvas class="rc-ray rc-armplot" aria-hidden="true"></canvas></div><div class="rc-pane"></div></div>
    <div class="rc-steps"><span class="rc-k">All steps</span><ol>${steps.map((s, i) => `<li data-step="${i}">${marked.parseInline(s, { async: false }) as string}</li>`).join("")}</ol></div>
    <div class="rc-try"><p class="rc-real">A time-domain simulation of the cable and the antenna (the telegrapher's equations). The antenna is drawn as its two arms opened into a line λ/4 long, with the radiation spread along it so it looks like 73 Ω at the feed; Za ≈ 450 Ω is Schelkunoff's average for a thin 2.4 GHz dipole. The radio absorbs any wave that comes back. One cycle takes 3 s here; at 2.4 GHz it takes 0.42 ns. Electron motion is magnified.</p></div></figure>`;
}

export function mountSwitch(fig: HTMLElement): () => void {
  const host = fig.querySelector<HTMLElement>(".rc-gl")!, col = colour(host);
  const hex = (n: string) => { const m = col(n).match(/[\d.]+/g)!.map(Number); return `#${m.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`; };
  let sc: ReturnType<typeof dipole3d>;
  try { sc = dipole3d(host, { e: hex("--b-ctl"), h: hex("--b-obs"), ink: hex("--ink"), bg: hex("--bg"), mut: hex("--mut") }, { cableLen: CABLE_LEN }); }
  catch { host.innerHTML = '<p class="rc-real" style="padding:20px">This view needs WebGL, which this browser has turned off.</p>'; return () => {}; }
  let pal: Palette = "ember"; try { const v = localStorage.getItem("rc-palette"); if (v && v in PALETTES) pal = v as Palette; } catch { /* fine */ }
  sc.setPalette(pal);
  sc.focus("line");

  // ---- simulation and what the scene reads from it ----
  const cfg = { z0: 50, radiating: true, cableLen: CABLE_LEN };
  const refs = new Map<number, ReturnType<typeof steady>>();
  const ref = () => { let r = refs.get(cfg.z0); if (!r) { r = steady({ z0: cfg.z0, cableLen: CABLE_LEN }); refs.set(cfg.z0, r); } return r; }; // the radiating antenna's steady values set the scale
  let sim = new SwitchOn(cfg), tArr = -1, stepNow = -1, held = -1, playing = false, speed = 0.5, pauseAtSteps = true;
  const at = (k: number) => Math.max(0, Math.min(sim.V.length - 1, k));
  const drive: Drive = {
    time: () => sim.t,
    cable(x) { const k = at(Math.round(sim.nC + x / (sim.vf * sim.dt))), z = sim.z0; return { v: sim.V[k] / 2, i: (sim.I[Math.min(k, sim.I.length - 1)] * z) / 2, q: (sim.Q[Math.min(k, sim.I.length - 1)] * z * Math.PI) }; },
    ant(u) { const r = ref(), j = Math.min(sim.nA - 1, Math.round(u / sim.dt)), k = sim.nC + j; return { v: sim.V[k + 1] / r.vAntMax, i: sim.I[k] / r.iAntMax, q: (sim.Q[k] * 2 * Math.PI) / r.iAntMax }; },
    shell: (r) => (sim.radiating ? Math.min(1, sim.envAt(sim.t - r) / ref().iFeed) : 0),
    get phase() { return ref().phi; },
  };
  sc.setDrive(drive);

  // ---- which step the simulation has reached ----
  const items = [...fig.querySelectorAll<HTMLElement>(".rc-steps li")], go = fig.querySelector<HTMLButtonElement>("[data-go]")!;
  function stepOf(): number {
    if (tArr < 0) return 0;
    const dt = sim.t - tArr;
    // the soft start smears the arrival over about a third of a cycle; pause once each part can be seen
    if (dt < 0.35) return 0; if (dt < 0.6) return 1; if (dt < 0.95) return 2; if (dt < 1.7) return 3;
    const g = sim.amp("back") / Math.max(1e-6, sim.amp("fwd")), gEnd = sim.radiating ? ref().gamma : 1;
    return Math.abs(g - gEnd) < 0.03 && dt > 2 ? (sim.radiating ? 5 : 6) : 4;
  }
  const now = fig.querySelector<HTMLElement>("[data-now]")!;
  function showStep(n: number) {
    if (items[n]) now.innerHTML = items[n].innerHTML;
    if (n > 0 || sim.t > 0) go.textContent = "Continue";
    items.forEach((li, i) => { li.classList.toggle("now", i === n); li.classList.toggle("done", i < n && !(i === 5 && n === 6)); li.hidden = (i === 6 && sim.radiating) || (i === 5 && !sim.radiating); });
  }
  go.addEventListener("click", () => { held = -1; go.hidden = true; go.textContent = "Continue"; playing = true; });

  // ---- control panel ----
  const pane = new Pane({ container: fig.querySelector<HTMLElement>(".rc-pane")! });
  pane.registerPlugin(Essentials);
  const R: Record<string, string> = { "time": "", // time at 2.4 GHz
 "goes back": "", "radiated": "", "antenna current": "" };
  const run = pane.addFolder({ title: "Switch on" });
  (run.addBlade({ view: "buttongrid", size: [3, 1], cells: (x: number) => ({ title: ["Again", "Pause / play", "+1 cycle"][x] }) }) as ButtonGridApi).on("click", (ev) => {
    const x = ev.index[0];
    if (x === 0) restart(); else if (x === 1) { playing = !playing; held = -1; go.hidden = true; } else { playing = false; advance(1); draw(); }
  });
  const ui = { speed, pauseAtSteps };
  run.addBinding(ui, "speed", { label: "speed", min: 0.1, max: 1.5, step: 0.05, format: (v) => `${v.toFixed(2)}×` }).on("change", (ev) => { speed = ev.value; });
  run.addBinding(ui, "pauseAtSteps", { label: "pause at steps" }).on("change", (ev) => { pauseAtSteps = ev.value; });
  (run.addBlade({ view: "radiogrid", groupName: `sw-cable-${Math.random().toString(36).slice(2, 6)}`, size: [2, 1], label: "cable", value: 50,
    cells: (x: number) => ({ title: ["50 Ω", "73 Ω"][x], value: [50, 73][x] }) }) as RadioGridApi<number>).on("change", (ev) => { cfg.z0 = ev.value; restart(); });
  (run.addBlade({ view: "radiogrid", groupName: `sw-rad-${Math.random().toString(36).slice(2, 6)}`, size: [2, 1], label: "antenna", value: 1,
    cells: (x: number) => ({ title: ["radiates", "no radiation"][x], value: [1, 0][x] }) }) as RadioGridApi<number>).on("change", (ev) => { cfg.radiating = ev.value === 1; restart(); });
  const out = pane.addFolder({ title: "Readouts" });
  Object.keys(R).forEach((k) => out.addBinding(R, k, { readonly: true, interval: 0 }));
  const view = pane.addFolder({ title: "View", expanded: false });
  const looks: [Focus, string][] = [["line", "Whole line"], ["cable", "Cable"], ["antenna", "Antenna"], ["space", "Space"]];
  (view.addBlade({ view: "radiogrid", groupName: `sw-look-${Math.random().toString(36).slice(2, 6)}`, size: [2, 2], label: "look", value: "line",
    cells: (x: number, y: number) => ({ title: looks[y * 2 + x][1], value: looks[y * 2 + x][0] }) }) as RadioGridApi<Focus>).on("change", (ev) => sc.focus(ev.value));
  const show = { electrons: true, cable: true, shells: true, cut: true };
  (Object.keys(show) as (keyof typeof show)[]).forEach((k) => view.addBinding(show, k, { label: { electrons: "electrons", cable: "cable fields", shells: "wave", cut: "cut away" }[k] }).on("change", (ev) => sc.set(k, ev.value)));
  const colours = { pal };
  view.addBinding(colours, "pal", { label: "colours", options: Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [p.label, k])) })
    .on("change", (ev) => { pal = ev.value as Palette; sc.setPalette(pal); try { localStorage.setItem("rc-palette", pal); } catch { /* fine */ } });

  function restart() { sim = new SwitchOn(cfg); tArr = -1; stepNow = -1; held = -1; go.hidden = true; playing = !still.matches; trace.length = 0; ref(); showStep(0); }
  // the scope keeps the last few cycles of the waves at the feed
  const trace: { t: number; b: number; l: number; s: number; f: number }[] = [];
  function advance(cycles: number) {
    const n = Math.round(cycles / sim.dt);
    for (let k = 0; k < n; k++) {
      sim.step();
      if (tArr < 0 && Math.abs(sim.V[sim.nC]) > 0.02) tArr = sim.t;
      if (k % 2 === 0) { const f = sim.feed; trace.push({ t: sim.t, b: f.bounce, l: f.leak, s: f.back, f: f.fwd }); }
      const st = stepOf();
      if (st !== stepNow) { stepNow = st; showStep(st); if (pauseAtSteps && st > 0) { held = st; playing = false; go.hidden = false; break; } }
    }
    while (trace.length && trace[0].t < sim.t - 3) trace.shift();
  }

  const scope = fig.querySelector<HTMLCanvasElement>(".rc-scope")!, g = scope.getContext("2d")!;
  function drawScope() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = scope.clientWidth, H = scope.clientHeight;
    if (scope.width !== Math.round(W * dpr)) { scope.width = Math.round(W * dpr); scope.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = col("--panel", 0.9); g.fillRect(0, 0, W, H); g.strokeStyle = col("--line"); g.strokeRect(0.5, 0.5, W - 1, H - 1);
    const P = PALETTES[pal], top = 30, mid = top + (H - top - 8) / 2, A = (H - top - 12) / 2 / 1.9, X = (t: number) => 8 + ((t - (sim.t - 3)) / 3) * (W - 16);
    g.font = "11px system-ui"; g.fillStyle = col("--mut"); g.fillText("At the feed, waves heading back to the radio · last 3 cycles", 8, 13);
    const key: [string, string][] = [[P.e, "bounce off the feed"], [P.h, "leak from the antenna"], [col("--ink"), "sum: goes back"]];
    let kx = 8; key.forEach(([c, t]) => { g.fillStyle = c; g.fillRect(kx, 19, 10, 3); g.fillStyle = col("--mut"); g.fillText(t, kx + 13, 24); kx += g.measureText(t).width + 26; });
    g.strokeStyle = col("--line"); g.beginPath(); g.moveTo(8, mid); g.lineTo(W - 8, mid); g.stroke();
    const line = (fn: (p: (typeof trace)[0]) => number, c: string, w: number) => { g.beginPath(); trace.forEach((p, i) => { const y = mid - fn(p) * A; i ? g.lineTo(X(p.t), y) : g.moveTo(X(p.t), y); }); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    line((p) => p.b, P.e, 1.4); line((p) => p.l, P.h, 1.4); line((p) => p.s, col("--ink"), 2.2); g.lineWidth = 1;
  }
  function readouts() {
    const back = sim.amp("back"), fwd = Math.max(1e-6, sim.amp("fwd")), iA = sim.amp("I"), r = ref();
    R.time = `${sim.t.toFixed(1)} cycles · ${(sim.t / 2.4).toFixed(2)} ns`;
    R["goes back"] = tArr < 0 ? "nothing yet" : `${Math.round((100 * back) / fwd)}% · ${Math.round((100 * back * back) / (fwd * fwd))}% of power`;
    R.radiated = !sim.radiating ? "none" : tArr < 0 ? "0%" : `${Math.round(Math.min(100, (100 * iA * iA * 73 * sim.z0) / (fwd * fwd)))}% of power sent`; // P = I²R/2 against the incoming 1/(2 Z0)
    R["antenna current"] = `${Math.round((100 * iA) / r.iFeed)}% of steady`;
    out.refresh();
  }
  // current along one arm, feed to tip: now (solid), its recent peak (dashed), and the steady standing wave (faint)
  const armc = fig.querySelector<HTMLCanvasElement>(".rc-armplot")!, ga = armc.getContext("2d")!;
  function drawArm() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = armc.clientWidth, H = armc.clientHeight, r = ref();
    if (armc.width !== Math.round(W * dpr)) { armc.width = Math.round(W * dpr); armc.height = Math.round(H * dpr); }
    ga.setTransform(dpr, 0, 0, dpr, 0, 0); ga.clearRect(0, 0, W, H);
    ga.fillStyle = col("--panel", 0.9); ga.fillRect(0, 0, W, H); ga.strokeStyle = col("--line"); ga.strokeRect(0.5, 0.5, W - 1, H - 1);
    ga.font = "11px system-ui"; ga.fillStyle = col("--mut"); ga.fillText("Current along one arm", 8, 13);
    const x0 = 10, x1 = W - 10, mid = 18 + (H - 34) / 2, A = (H - 40) / 2, n = sim.nA, X = (j: number) => x0 + (j / (n - 1)) * (x1 - x0);
    ga.fillText("feed", x0, H - 4); ga.fillText("tip", x1 - 14, H - 4);
    ga.strokeStyle = col("--line"); ga.beginPath(); ga.moveTo(x0, mid); ga.lineTo(x1, mid); ga.stroke();
    const path = (f: (j: number) => number, c: string, w: number, dash: number[] = []) => { ga.beginPath(); for (let j = 0; j < n; j++) { const y = mid - Math.max(-1.2, Math.min(1.2, f(j))) * A; j ? ga.lineTo(X(j), y) : ga.moveTo(X(j), y); } ga.setLineDash(dash); ga.strokeStyle = c; ga.lineWidth = w; ga.stroke(); ga.setLineDash([]); ga.lineWidth = 1; };
    if (sim.radiating) { path((j) => r.ienv[j] / r.iAntMax, col("--mut", 0.6), 1, [2, 3]); path((j) => -r.ienv[j] / r.iAntMax, col("--mut", 0.6), 1, [2, 3]); }
    path((j) => sim.Ienv[sim.nC + j] / r.iAntMax, col("--ink", 0.7), 1, [5, 3]); path((j) => -sim.Ienv[sim.nC + j] / r.iAntMax, col("--ink", 0.7), 1, [5, 3]);
    path((j) => sim.I[sim.nC + j] / r.iAntMax, PALETTES[pal].h, 2);
  }
  function draw() { sc.step(0); drawScope(); drawArm(); readouts(); }

  ref(); showStep(0);
  const onResize = () => sc.resize(); addEventListener("resize", onResize);
  const end = () => { pane.dispose(); sc.destroy(); removeEventListener("resize", onResize); };
  if (still.matches) { pauseAtSteps = false; go.hidden = true; advance(12); draw(); return end; }
  const stop = loop((dt) => { if (playing) advance((Math.min(dt, 0.1) * speed) / PERIOD); draw(); });
  return () => { stop(); end(); };
}
