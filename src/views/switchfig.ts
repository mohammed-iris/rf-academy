// "Switching on" figure for story chapter 4: the switch-on simulation (src/switchon.ts) drives the 3D cable and
// antenna, a scope shows the waves meeting at the feed, and the numbered steps from the chapter's
// "## Switching on" section light up as the simulation reaches them.
import { marked } from "marked";
import { Pane } from "tweakpane";
import * as Essentials from "@tweakpane/plugin-essentials";
import type { ButtonGridApi, RadioGridApi } from "@tweakpane/plugin-essentials";
import { world, legendStrip, LENSES, type Driver, type Lens, type Layers } from "../core/world";
import { colour } from "../animations/common";
import { SwitchOn, steady } from "../switchon";
import { loop, still } from "./format";
import * as THREE from "three";

const PERIOD = 3; // seconds per cycle at speed 1, as in the other figures
// 2D graph colours: kept apart from the field colours (E, H, power), which mean one thing only
export const GRAPH = { a: "#ff6f91", b: "#7bd88f" };

/** The View folder every core-scene figure shares: lens, then what to show. */
export function viewFolder(pane: Pane, sc: ReturnType<typeof world>, start: Lens) {
  const view = pane.addFolder({ title: "View", expanded: false });
  (view.addBlade({ view: "radiogrid", groupName: `look-${Math.random().toString(36).slice(2, 6)}`, size: [2, Math.ceil(LENSES.length / 2)], label: "look", value: start,
    cells: (x: number, y: number) => { const l = LENSES[y * 2 + x]; return { title: l ? l.label : "", value: l ? l.id : start }; } }) as RadioGridApi<Lens>)
    .on("change", (ev) => { sc.setLens(ev.value); Object.assign(show, sc.layers); pane.refresh(); });
  const show: Layers = { ...sc.layers };
  const names: Record<keyof Layers, string> = { e: "electric field E", h: "magnetic field H", s: "power flow S", glow: "average power", charge: "charge + −", electrons: "electrons", cable: "cable", space: "fields in space", pattern: "pattern surface", patternMesh: "pattern mesh", eShell: "E shells" };
  (Object.keys(names) as (keyof Layers)[]).forEach((k) => view.addBinding(show, k, { label: names[k] }).on("change", (ev) => sc.setLayer(k, ev.value)));
  return view;
}
const CABLE_LEN = 0.8; // wavelengths: 10 cm at 2.4 GHz, short so the antenna fills more of the picture

/** The numbered items of the chapter's "Switching on" section. */
export function switchSteps(text: string): string[] {
  return (text ?? "").split(/^\s*\d+\.\s+/m).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
}

export function switchFigure(steps: string[]) {
  return `<figure class="rc-fig rc-labfig rc-switch">
    <div class="rc-fighead"><span class="rc-k hot">Watch it happen</span><b>Switching on</b><span>From the first wave leaving the radio to a steady standing wave on the antenna. The simulation pauses at each step; press Continue.</span></div>
    <div class="rc-labbody"><div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of the radio, the cable and the antenna as the transmitter switches on. Drag to turn, scroll to zoom."></div>
      ${legendStrip()}
      <canvas class="rc-ray rc-scope" aria-hidden="true"></canvas><canvas class="rc-ray rc-armplot" aria-hidden="true"></canvas><div class="rc-stagenav"><button class="rc-btn hot sm" data-go>Switch on</button></div></div>
      <div class="rc-side"><div class="rc-now" aria-live="polite"><p data-now>${marked.parseInline(steps[0] ?? "", { async: false }) as string}</p></div><div class="rc-pane"></div></div></div>
    <div class="rc-steps"><span class="rc-k">All steps</span><ol>${steps.map((s, i) => `<li data-step="${i}">${marked.parseInline(s, { async: false }) as string}</li>`).join("")}</ol></div>
    <div class="rc-try"><p class="rc-real">A time-domain simulation of the cable and the antenna (the telegrapher's equations). The antenna is drawn as its two arms opened into a line λ/4 long, with the radiation spread along it so it looks like 73 Ω at the feed; Za ≈ 450 Ω is Schelkunoff's average for a thin 2.4 GHz dipole. The radio absorbs any wave that comes back. Electric field lines, magnetic loops and power flow around the antenna are computed from its simulated current with the light-speed delay included (src/fieldlines.ts); more lines means a stronger field. One cycle takes 3 s here; at 2.4 GHz it takes 0.42 ns. Electron motion is magnified.</p></div></figure>`;
}

export function mountSwitch(fig: HTMLElement): () => void {
  const host = fig.querySelector<HTMLElement>(".rc-gl")!, col = colour(host);
  // ---- simulation, and the driver that lets the core scene read it ----
  const cfg = { z0: 50, radiating: true, cableLen: CABLE_LEN };
  const refs = new Map<number, ReturnType<typeof steady>>();
  const ref = () => { let r = refs.get(cfg.z0); if (!r) { r = steady({ z0: cfg.z0, cableLen: CABLE_LEN }); refs.set(cfg.z0, r); } return r; }; // the radiating antenna's settled values set the scale
  let sim = new SwitchOn(cfg), tArr = -1, stepNow = -1, held = -1, playing = false, speed = 0.5, pauseAtSteps = true;
  // smooth motion: the picture is drawn between the last two simulation steps (acc of the way) and between
  // neighbouring cells, so the wave glides instead of jumping a cell at a time
  let prev = { V: new Float64Array(sim.V.length), I: new Float64Array(sim.I.length), Q: new Float64Array(sim.Q.length) }, acc = 0;
  const pick = (cur: Float64Array, old: Float64Array, f: number) => {
    const n = cur.length, x = Math.max(0, Math.min(n - 1, f)), k = Math.min(n - 2, Math.floor(x)), w = x - k;
    const a = old[k] + (cur[k] - old[k]) * acc, b = old[k + 1] + (cur[k + 1] - old[k + 1]) * acc;
    return a + (b - a) * w;
  };
  // normalised as the core scene expects: the radio's wave has amplitude 1, the settled feed current amplitude 1
  const driver: Driver = {
    dt: sim.dt, cells: sim.nA,
    cable(x) { const f = sim.nC + x / (sim.vf * sim.dt), z = sim.z0; return { v: pick(sim.V, prev.V, f), i: pick(sim.I, prev.I, f - 0.5) * z, q: pick(sim.Q, prev.Q, f - 0.5) * z }; },
    ant(u) { const r = ref(), f = sim.nC + u / sim.dt; return { i: pick(sim.I, prev.I, f - 0.5) / r.iFeed, q: pick(sim.Q, prev.Q, f - 0.5) / r.iFeed }; },
  };
  let sc: ReturnType<typeof world>;
  try { sc = world(host, { driver, cableLen: CABLE_LEN }); }
  catch { host.innerHTML = '<p class="rc-real" style="padding:20px">This view needs WebGL, which this browser has turned off.</p>'; return () => {}; }
  sc.setLens("line");
  const nI = new Float32Array(sim.nA), nQ = new Float32Array(sim.nA);
  const feedWorld = () => { const r = ref().iFeed; for (let j = 0; j < sim.nA; j++) { nI[j] = sim.I[sim.nC + j] / r; nQ[j] = sim.Qx[sim.nC + j] / r; } sc.feed(nI, nQ, sim.t); };

  // ---- which step the simulation has reached ----
  const items = [...fig.querySelectorAll<HTMLElement>(".rc-steps li")], go = fig.querySelector<HTMLButtonElement>("[data-go]")!;
  function stepOf(): number {
    if (tArr < 0) return 0;
    // times after the first wave reaches the feed (cycles): the arm takes 0.25 to cross, a round trip 0.5
    const dt = sim.t - tArr;
    if (dt < 0.12) return 0;   // still arriving
    if (dt < 0.17) return 1;   // the first bounce is on its way back
    if (dt < 0.32) return 2;   // the front is running up the arms
    if (dt < 0.55) return 3;   // it has turned at the tips
    if (dt < 1.05) return 4;   // the return has reached the feed
    if (dt < 1.8) return 5;    // a second round trip has added in step
    const g = sim.amp("back") / Math.max(1e-6, sim.amp("fwd")), gEnd = sim.radiating ? ref().gamma : 1;
    return Math.abs(g - gEnd) < 0.03 && dt > 2.5 ? (sim.radiating ? 7 : 8) : 6;
  }
  // where the story is happening: the camera goes there and a pointer marks it
  const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const frontX = () => { const k = sc.scales; return Math.min(-0.02, k.x0 + sim.vf * sim.t); };
  const armFront = () => Math.min(sc.scales.arm0, Math.max(0.02, sim.t - tArr));
  const PLACES: { at: () => THREE.Vector3; cam?: [[number, number, number], [number, number, number]] }[] = [
    { at: () => V3(frontX(), 0.04 * sc.scales.cable, 0) },                                                // 0 front in the cable (camera tracks it)
    { at: () => V3(-0.05, 0.04 * sc.scales.cable, 0), cam: [[-0.3, 0.06, 0.45], [-0.08, -0.06, 0]] },        // 1 feed
    { at: () => V3(0, armFront(), 0), cam: [[0.32, 0.2, 0.5], [0, 0.12, 0]] },                           // 2 front on the arm
    { at: () => V3(0, sc.scales.arm0, 0), cam: [[0.32, 0.22, 0.5], [0, 0.13, 0]] },                      // 3 tip
    { at: () => V3(0, 0.01, 0), cam: [[-0.22, 0.1, 0.55], [-0.02, -0.08, 0]] },                         // 4 feed, both sides
    { at: () => V3(0, sc.scales.arm0 * 0.5, 0), cam: [[0.36, 0.1, 0.62], [0, -0.04, 0]] },                  // 5 the arm, growing
    { at: () => V3(-0.05, 0.04 * sc.scales.cable, 0) },                                                  // 6 feed, from the whole line
    { at: () => V3(0, sc.scales.arm0 * 0.3, 0) },                                                        // 7 steady
    { at: () => V3(-0.05, 0.04 * sc.scales.cable, 0) },                                                  // 8 no radiation
  ];
  let follow = true, userMoved = false;
  host.addEventListener("pointerdown", () => { userMoved = true; });
  host.addEventListener("wheel", () => { userMoved = true; }, { passive: true });
  function aim(n: number) {
    const title = items[n]?.querySelector("strong")?.textContent?.replace(/\.$/, "") ?? null;
    sc.setCallout(title, PLACES[n]?.at);
    if (!follow) return;
    userMoved = false;
    const c = PLACES[n]?.cam;
    if (c) sc.goTo(c[0], c[1]); else if (n >= 6) sc.setLens("line");
  }
  const now = fig.querySelector<HTMLElement>("[data-now]")!;
  function showStep(n: number) {
    if (items[n]) now.innerHTML = items[n].innerHTML;
    if (n > 0 || sim.t > 0) go.textContent = "Continue";
    items.forEach((li, i) => { li.classList.toggle("now", i === n); li.classList.toggle("done", i < n && !(i === 7 && n === 8)); li.hidden = (i === 8 && sim.radiating) || (i === 7 && !sim.radiating); });
    aim(n);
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
  const fol = { follow };
  run.addBinding(fol, "follow", { label: "camera follows" }).on("change", (ev) => { follow = ev.value; if (follow) aim(stepNow < 0 ? 0 : stepNow); });
  (run.addBlade({ view: "radiogrid", groupName: `sw-cable-${Math.random().toString(36).slice(2, 6)}`, size: [2, 1], label: "cable", value: 50,
    cells: (x: number) => ({ title: ["50 Ω", "73 Ω"][x], value: [50, 73][x] }) }) as RadioGridApi<number>).on("change", (ev) => { cfg.z0 = ev.value; restart(); });
  (run.addBlade({ view: "radiogrid", groupName: `sw-rad-${Math.random().toString(36).slice(2, 6)}`, size: [2, 1], label: "antenna", value: 1,
    cells: (x: number) => ({ title: ["radiates", "no radiation"][x], value: [1, 0][x] }) }) as RadioGridApi<number>).on("change", (ev) => { cfg.radiating = ev.value === 1; restart(); });
  const out = pane.addFolder({ title: "Readouts" });
  Object.keys(R).forEach((k) => out.addBinding(R, k, { readonly: true, interval: 0 }));
  viewFolder(pane, sc, "line");

  function restart() { sc.reset(); sim = new SwitchOn(cfg); prev = { V: new Float64Array(sim.V.length), I: new Float64Array(sim.I.length), Q: new Float64Array(sim.Q.length) }; acc = 0; tArr = -1; stepNow = -1; held = -1; playing = !still.matches; go.hidden = playing; go.textContent = "Switch on"; trace.length = 0; ref(); showStep(0); }
  // the scope keeps the last few cycles of the waves at the feed
  const trace: { t: number; b: number; l: number; s: number; f: number }[] = [];
  function advance(cycles: number) {
    acc += cycles / sim.dt;
    for (let k = 0; acc >= 1; k++) {
      acc -= 1;
      prev.V.set(sim.V); prev.I.set(sim.I); prev.Q.set(sim.Q);
      sim.step(); feedWorld();
      if (tArr < 0 && Math.abs(sim.V[sim.nC]) > 0.02) tArr = sim.t;
      if (k % 2 === 0) { const f = sim.feed; trace.push({ t: sim.t, b: f.bounce, l: f.leak, s: f.back, f: f.fwd }); }
      const st = stepOf();
      if (st !== stepNow) { stepNow = st; showStep(st); if (pauseAtSteps && st > 0) { held = st; playing = false; go.hidden = false; acc = 1; break; } }
    }
    while (trace.length && trace[0].t < sim.t - 3) trace.shift();
  }

  const scope = fig.querySelector<HTMLCanvasElement>(".rc-scope")!, g = scope.getContext("2d")!;
  function drawScope() {
    const dpr = Math.min(2, devicePixelRatio || 1), W = scope.clientWidth, H = scope.clientHeight;
    if (scope.width !== Math.round(W * dpr)) { scope.width = Math.round(W * dpr); scope.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = col("--panel", 0.9); g.fillRect(0, 0, W, H); g.strokeStyle = col("--line"); g.strokeRect(0.5, 0.5, W - 1, H - 1);
    const P = GRAPH, top = 30, mid = top + (H - top - 8) / 2, A = (H - top - 12) / 2 / 1.9, X = (t: number) => 8 + ((t - (sim.t - 3)) / 3) * (W - 16);
    g.font = "11px system-ui"; g.fillStyle = col("--mut"); g.fillText("At the feed, waves heading back to the radio · last 3 cycles", 8, 13);
    const key: [string, string][] = [[P.a, "bounce off the feed"], [P.b, "leak from the antenna"], [col("--ink"), "sum: goes back"]];
    let kx = 8; key.forEach(([c, t]) => { g.fillStyle = c; g.fillRect(kx, 19, 10, 3); g.fillStyle = col("--mut"); g.fillText(t, kx + 13, 24); kx += g.measureText(t).width + 26; });
    g.strokeStyle = col("--line"); g.beginPath(); g.moveTo(8, mid); g.lineTo(W - 8, mid); g.stroke();
    const line = (fn: (p: (typeof trace)[0]) => number, c: string, w: number) => { g.beginPath(); trace.forEach((p, i) => { const y = mid - fn(p) * A; i ? g.lineTo(X(p.t), y) : g.moveTo(X(p.t), y); }); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    line((p) => p.b, P.a, 1.4); line((p) => p.l, P.b, 1.4); line((p) => p.s, col("--ink"), 2.2); g.lineWidth = 1;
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
    path((j) => sim.I[sim.nC + j] / r.iAntMax, col("--ink"), 2);
  }
  function draw() {
    // step 1: the camera rides along with the wave front, unless the reader has taken the camera
    if (follow && !userMoved && stepNow <= 0 && sim.t > 0) { const x = frontX(); sc.goTo([x + 0.06, 0.1, 0.5], [x - 0.05, 0, 0]); }
    sc.render(Math.max(0, sim.t - (1 - acc) * sim.dt)); drawScope(); drawArm(); readouts();
  }

  ref(); showStep(0);
  const onResize = () => sc.resize(); addEventListener("resize", onResize);
  const end = () => { pane.dispose(); sc.destroy(); removeEventListener("resize", onResize); };
  // reduced motion: nothing moves until Switch on is pressed (playing starts false); it still pauses at each step
  const stop = loop((dt) => { const r = fig.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (playing) advance((Math.min(dt, 0.1) * speed) / PERIOD); draw(); });
  return () => { stop(); end(); };
}
