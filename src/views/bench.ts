// Transmit Chain Bench: Signal -> Feed Line -> Antenna -> Path & Receiver, with a live 3D view of the radiation.
// Layout and behaviour: docs/DESIGN.md, "Transmit Chain Bench". All numbers come from src/chain.ts.
import { CABLES, CARRIERS, SCHEMES, bitsPerSymbol, cableLossDb, dipole, lineMatch, link, placeFrequency, suits, type AntennaKind, type Scheme } from "../chain";
import { colour } from "../animations/common";
import { world, steadyDriver, legendStrip, type Lens } from "../core/world";
import { drawConstellation, drawLine, drawPath, drawPolar, drawSpectrum, drawWave } from "../bench-draw";
import { el, esc, fmtHz, loop, still } from "./format";
import { BENCH_TOUR, markSeen, mode, runTour, seen } from "../tour";
import { Pane, type FolderApi } from "tweakpane";
import * as Essentials from "@tweakpane/plugin-essentials";
import type { RadioGridApi } from "@tweakpane/plugin-essentials";

/** Plain names shown first in Beginner mode; the technical name stays beside them. */
const PLAIN: Record<string, string> = {
  "Frequency f": "Waves per second", "Power": "Transmit power", "Wavelength λ": "Wave length", "Phase φ": "Starting point of the wave",
  "Length": "Cable length", "Antenna load R": "Antenna resistance", "Impedance Z₀": "Cable impedance", "Velocity factor": "Speed in the cable", "Reactance X": "Antenna out of tune",
  "Electrical length": "Antenna length in waves", "Distance": "Distance to your phone", "Walls": "Walls in between", "Loss per wall": "Loss per wall", "Rx antenna gain": "Phone antenna gain", "Rx sensitivity": "Weakest signal the phone hears",
  "VSWR": "Bounce-back", "|Γ| reflection": "Share reflected", "Return loss": "Echo strength", "Mismatch loss": "Lost to bounce-back", "Line loss": "Lost in the cable", "Delivered": "Reaches the antenna",
  "Feed impedance": "Antenna resistance", "Peak gain": "Focus (gain)", "Beamwidth": "Beam width", "Polarisation": "Orientation", "Lobes": "Strong directions", "Peak direction": "Strongest direction",
  "Free-space loss": "Lost on the way", "Received": "Reaches your phone", "Link margin": "Spare signal",
};
/** Label for a Tweakpane control: the plain name in Beginner mode, the technical one in Engineer mode. */
const tpl = (t: string) => (mode() === "beginner" ? PLAIN[t] ?? t : t);
const lbl = (t: string) => (PLAIN[t] && PLAIN[t] !== t ? `<span class="pl">${PLAIN[t]}</span> <span class="te">${t}</span>` : t);

type Stage = "signal" | "feed" | "antenna" | "path";
const C0 = 299_792_458;

interface S {
  stage: Stage; carrier: string; hz: number; dbm: number; phaseDeg: number; mod: boolean; scheme: Scheme; bwHz: number;
  cable: string; z0: number; lenM: number; vf: number; db100: number; linked: boolean; r: number; x: number; lineMode: "travel" | "stand" | "both";
  antenna: string; kind: AntennaKind; lWl: number;
  env: string; metres: number; walls: number; wallDb: number; rxGain: number; sens: number;
  layers: { e: boolean; h: boolean; s: boolean; glow: boolean; pattern: boolean; patternMesh: boolean; eShell: boolean; charge: boolean }; explain: boolean;
}

const ANTENNAS: { id: string; label: string; kind: AntennaKind; lWl: number; note: string }[] = [
  { id: "dip2", label: "Half-wave dipole", kind: "dipole", lWl: 0.5, note: "Router and FM antennas" },
  { id: "whip4", label: "Quarter-wave whip", kind: "monopole", lWl: 0.25, note: "Ground plane, car roof" },
  { id: "duck", label: "Rubber duck", kind: "rubber-duck", lWl: 0.25, note: "Handheld; modelled as a λ/4 whip" },
  { id: "whip58", label: "5/8-wave whip", kind: "monopole", lWl: 0.625, note: "Mobile, low-angle gain" },
  { id: "dip1", label: "Full-wave dipole", kind: "dipole", lWl: 1, note: "Very high feed resistance" },
  { id: "edz", label: "Extended double Zepp", kind: "dipole", lWl: 1.25, note: "1.25 λ, narrow main lobe" },
  { id: "mast", label: "Broadcast mast", kind: "mast", lWl: 0.25, note: "λ/4 tower for MF AM" },
  { id: "yagi", label: "Yagi-Uda", kind: "yagi", lWl: 0.5, note: "Coming later" },
  { id: "patch", label: "Patch", kind: "patch", lWl: 0.5, note: "Coming later" },
];
const ENVS = [
  { id: "free", label: "Free space", walls: 0, wallDb: 0 },
  { id: "office", label: "Office", walls: 1, wallDb: 4 },
  { id: "urban", label: "Urban", walls: 2, wallDb: 10 },
  { id: "rural", label: "Rural", walls: 0, wallDb: 0 },
];
const isMono = (k: AntennaKind) => k !== "dipole";
const fmtLen = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : m >= 1 ? `${m.toFixed(2)} m` : m >= 0.01 ? `${(m * 100).toFixed(1)} cm` : `${(m * 1000).toFixed(1)} mm`);
const fmtDb = (v: number, d = 1) => (isFinite(v) ? `${v >= 0 ? "+" : ""}${v.toFixed(d)}` : "∞");
const fmtR = (r: number) => (!isFinite(r) || r > 2000 ? "> 2 kΩ" : `${r >= 100 ? r.toFixed(0) : r.toFixed(1)} Ω`);

export function benchView(main: HTMLElement, startStage?: string): () => void {
  const wifi = CARRIERS.find((c) => c.id === "wifi24")!;
  const s: S = {
    stage: (["signal", "feed", "antenna", "path"].includes(startStage ?? "") ? startStage : "signal") as Stage,
    carrier: wifi.id, hz: wifi.hz, dbm: 20, phaseDeg: 0, mod: true, scheme: wifi.mod.scheme, bwHz: wifi.mod.bandwidthHz,
    cable: "lmr400", z0: 50, lenM: 1.2, vf: 0.85, db100: 22, linked: true, r: 73, x: 0, lineMode: "both",
    antenna: "dip2", kind: "dipole", lWl: 0.5,
    env: "office", metres: 50, walls: 1, wallDb: 4, rxGain: 2.15, sens: wifi.mod.sensDbm,
    layers: { e: true, h: true, s: true, glow: true, pattern: false, patternMesh: false, eShell: false, charge: true }, explain: false,
  };
  let snapA: { label: string; vals: Record<string, string> } | null = null, compare = false;
  let phase = 0, playing = !still.matches, speed = 1, follow = true;

  const root = el("div", "bench");
  root.innerHTML = `
  <div class="bx-chain" role="tablist" aria-label="Transmit chain stages">
    ${(["signal", "feed", "antenna", "path"] as Stage[]).map((k, i) => `${i ? '<span class="bx-hop" data-dot="' + i + '"><i></i><b data-hop="' + i + '"></b></span>' : ""}
    <button class="bx-stage" role="tab" data-stage="${k}"><span class="bx-k">${i + 1}&nbsp; ${["Signal", "Feed Line", "Antenna", "Path &amp; Receiver"][i]}</span><span class="bx-t"><span class="pl">${["Make the wave", "Cable to antenna", "Into the air", "To your phone"][i]}</span><span class="te">${["Source", "Transmission line", "Radiator", "Link"][i]}</span></span><b data-sum="${k}"></b><small data-sub="${k}"></small></button>`).join("")}
    <div class="bx-check"><span class="bx-k">Chain check</span><b data-o="verdict"></b><small data-o="eirpTop"></small></div>
  </div>
  <div class="bx-body">
    <div class="bx-view">
      <div class="bx-gl" aria-label="3D view of the radio, the cable and the antenna with its electric field E, magnetic field H and power flow S. Drag to turn, scroll to zoom."></div>${legendStrip()}
      <details class="bx-float bx-layers"><summary>Layers</summary>
        ${([["e", "Electric field E"], ["eShell", "E shells (3D)"], ["h", "Magnetic field H"], ["s", "Power flow S"], ["glow", "Average power"], ["pattern", "Pattern surface"], ["patternMesh", "Pattern mesh"], ["charge", "Charge and electrons"]] as const).map(([k, t]) => `<label><input type="checkbox" data-layer="${k}"> ${t}</label>`).join("")}
        <div class="bx-chips"><button class="chip" data-a="patonly" title="Only the radiation pattern, as in a textbook">Pattern only</button><button class="chip" data-a="allfields">Everything</button></div>
      </details>
      <div class="bx-float bx-tools"><button class="btn sm" data-a="zout" aria-label="Zoom out">−</button><span data-o="zoom">1.0×</span><button class="btn sm" data-a="zin" aria-label="Zoom in">+</button><button class="btn sm" data-a="tour">Tour</button><button class="btn sm" data-a="follow" aria-pressed="true" title="Move the camera to the stage you are editing">Follow stage</button><button class="btn sm" data-a="saveA" title="Remember this setup as A">Save A</button><button class="btn sm" data-a="compare" aria-pressed="false" title="Compare A with the current setup">A vs now</button></div>
      <div class="bx-float bx-compare" data-o="compare" hidden></div>
      <div class="bx-float bx-hello" hidden><b>New here?</b> A 2-minute tour shows what to click first.<div><button class="rc-btn hot" data-a="tour">Take the tour</button><button class="btn sm" data-a="hello-no">No thanks</button></div></div>
      <div class="bx-clock" title="One clock drives the signal graphs, the feed-line ripple and the 3D view. Everything is slowed down so you can see it."><button class="btn sm" data-a="play">Pause</button>
        <input type="range" min="0" max="360" step="1" data-in="clock" aria-label="Phase of the wave">
        <button class="btn sm" data-a="speed">1×</button><span data-o="clock"></span></div>
    </div>
    <aside class="bx-side" aria-live="polite"></aside>
  </div>
`;
  main.replaceChildren(root);
  const q = <T extends HTMLElement = HTMLElement>(sel: string, r: ParentNode = root) => r.querySelector<T>(sel)!;
  const qa = <T extends HTMLElement = HTMLElement>(sel: string, r: ParentNode = root) => [...r.querySelectorAll<T>(sel)];
  const side = q(".bx-side"), col = colour(side);
  // the core scene (src/core/world.ts): same radio, cable, antenna and fields as the story chapters
  const DT = 1 / 100, view = world(q(".bx-gl"), { cableLen: 0.9, vf: 0.85, maxArm: 1 });

  // ---------- derived numbers ----------
  function calc() {
    const lam = C0 / s.hz, mono = isMono(s.kind), ant = dipole(mono ? 2 * s.lWl : s.lWl, mono);
    if (s.linked) s.r = Math.min(ant.rFeed, 5000), s.x = 0;
    const m = lineMatch(s.z0, s.r, s.x), lineLoss = cableLossDb(s.db100, s.lenM, s.hz), lamLine = s.vf * lam;
    const ln = link({ txDbm: s.dbm, lineLossDb: lineLoss, mismatchLossDb: m.mismatchLossDb, txGainDbi: ant.gainDbi, hz: s.hz, metres: s.metres, extraLossDb: s.walls * s.wallDb, rxGainDbi: s.rxGain, sensitivityDbm: s.sens });
    const place = placeFrequency(s.hz), fit = suits(s.kind, s.hz), A = ANTENNAS.find((a) => a.id === s.antenna);
    const physM = s.lWl * lam * (s.kind === "dipole" ? 0.95 : 0.95);
    return { lam, ant, m, lineLoss, lamLine, ln, place, fit, A, physM, mono };
  }
  type K = ReturnType<typeof calc>;

  // ---------- side column per stage: controls in a Tweakpane panel, verdicts and graphs as cards ----------
  const scope = (o: string, title: string, h = 64) => `<div class="bx-scope"><span class="bx-k">${title}</span><canvas data-c="${o}" style="height:${h}px" aria-hidden="true"></canvas></div>`;
  const chips = (group: string, items: [string, string, string?][]) => `<div class="bx-chips">${items.map(([v, t, tip]) => `<button class="chip" data-${group}="${v}" ${tip ? `title="${esc(tip)}"` : ""}>${t}</button>`).join("")}</div>`;
  const PANELS: Record<Stage, string> = {
    signal: `<div class="bx-tp"></div><div class="bx-card" data-o="place"></div><div data-mod-only><div class="bx-card" data-o="modnote"></div></div>
      <div class="bx-two">${scope("wave", "Waveform · time")}${scope("const", "Symbols", 64)}</div>
      ${scope("spec", "Spectrum · frequency")}<p class="cap" data-o="specnote"></p>`,
    feed: `<div class="bx-tp"></div>
      <div class="bx-head"><div><span class="bx-k">${lbl("VSWR")}</span><b data-o="vswrBig"></b></div><div data-o="feedverdict"></div></div>
      <div class="bx-scope"><span class="bx-k">Wave on the line</span>${chips("lineMode", [["travel", "Travelling"], ["stand", "Standing"], ["both", "Both"]])}<canvas data-c="line" style="height:96px" aria-hidden="true"></canvas>
      <p class="cap" data-o="linenote"></p></div><div class="bx-tpr"></div>`,
    antenna: `<h4 class="bx-k">Popular antennas <span data-o="forband"></span></h4><div class="bx-list" data-o="antlist"></div><div class="bx-tp"></div>
      <div class="bx-head"><div><span class="bx-k">${lbl("Peak gain")}</span><b data-o="gainBig"></b></div><div data-o="antsum"></div></div><div class="bx-tpr"></div>
      <div class="bx-two">${scope("polar", "Side pattern (E-plane)", 120)}<div class="bx-scope"><span class="bx-k">Top pattern (H-plane)</span><div class="bx-circle" aria-hidden="true"></div><p class="cap">Same in every direction around the wire</p></div></div>`,
    path: `<div class="bx-tp"></div>
      <div class="bx-head"><div><span class="bx-k">${lbl("Link margin")}</span><b data-o="marginBig"></b></div><div data-o="pathverdict"></div></div><div class="bx-tpr"></div>
      ${scope("path", "Received power vs distance", 120)}<p class="cap">Dot: your distance. Red line: sensitivity. Free space plus walls; real links also fade.</p>`,
  };

  // the panel edits s through these accessors; each setter also clears the preset it breaks away from
  const ui = {
    get logf() { return Math.log10(s.hz); }, set logf(v: number) { s.hz = 10 ** v; s.carrier = ""; },
    get loglam() { return Math.log10(C0 / s.hz); }, set loglam(v: number) { s.hz = C0 / 10 ** v; s.carrier = ""; },
    get dbm() { return s.dbm; }, set dbm(v: number) { s.dbm = v; },
    get phaseDeg() { return s.phaseDeg; }, set phaseDeg(v: number) { s.phaseDeg = v; },
    get lenM() { return s.lenM; }, set lenM(v: number) { s.lenM = v; },
    get r() { return s.r; }, set r(v: number) { s.r = v; s.linked = false; },
    get x() { return s.x; }, set x(v: number) { s.x = v; s.linked = false; },
    get z0() { return s.z0; }, set z0(v: number) { s.z0 = v; s.cable = ""; },
    get vf() { return s.vf; }, set vf(v: number) { s.vf = v; s.cable = ""; },
    get linked() { return s.linked; }, set linked(v: boolean) { s.linked = v; },
    get lWl() { return s.lWl; }, set lWl(v: number) { s.lWl = v; s.antenna = ""; },
    get logm() { return Math.log10(s.metres); }, set logm(v: number) { s.metres = 10 ** v; },
    get walls() { return s.walls; }, set walls(v: number) { s.walls = v; },
    get wallDb() { return s.wallDb; }, set wallDb(v: number) { s.wallDb = v; },
    get rxGain() { return s.rxGain; }, set rxGain(v: number) { s.rxGain = v; },
    get sens() { return s.sens; }, set sens(v: number) { s.sens = v; },
  };
  type NumKey = Exclude<keyof typeof ui, "linked">;
  const R: Record<string, string> = {}; // readouts shown by the panel
  let panes: Pane[] = [], grids: { api: RadioGridApi<string>; get: () => string }[] = [], schemeGrid: RadioGridApi<string> | null = null, syncing = false;
  const changed = () => { if (!syncing) update(); };
  function newPane(slot: Element | null) { if (!slot) return null; const p = new Pane({ container: slot as HTMLElement }); p.registerPlugin(Essentials); panes.push(p); return p; }
  function num(f: FolderApi, key: NumKey, label: string, min: number, max: number, step: number, fmt: (v: number) => string, tip = "", id = "") {
    const b = f.addBinding(ui, key, { label: tpl(label), min, max, step, format: fmt }); b.on("change", changed);
    if (tip) b.element.title = tip;
    if (id) b.element.id = `bx-${id}`;
    return b;
  }
  function grid(f: FolderApi, label: string, cells: [string, string][], cols: number, get: () => string, set: (v: string) => void, attr = "") {
    const rows = Math.ceil(cells.length / cols);
    const api = f.addBlade({ view: "radiogrid", groupName: `bx-${attr}-${Math.random().toString(36).slice(2, 7)}`, size: [cols, rows], label: label ? tpl(label) : undefined, value: get(),
      cells: (x: number, y: number) => { const c = cells[y * cols + x]; return { title: c ? c[1] : "", value: c ? c[0] : "" }; } }) as RadioGridApi<string>;
    api.on("change", (ev) => { if (syncing || ev.value === get() || !ev.value) return; set(ev.value); update(); });
    grids.push({ api, get });
    // the tour finds cells by data attribute, as it did with the old chips
    if (attr) api.element.querySelectorAll("label").forEach((l, i) => { if (cells[i]) l.setAttribute(`data-${attr}`, cells[i][0]); });
    return api;
  }
  function reads(f: FolderApi, items: [string, string, string][]) {
    items.forEach(([k, label, tip]) => { R[k] ??= ""; const b = f.addBinding(R, k, { readonly: true, label: tpl(label), interval: 0 }); b.element.title = tip; });
  }

  function buildPanes() {
    panes.forEach((p) => p.dispose()); panes = []; grids = []; schemeGrid = null;
    const eng = mode() === "engineer", top = newPane(side.querySelector(".bx-tp")), rd = newPane(side.querySelector(".bx-tpr"));
    if (!top) return;
    if (s.stage === "signal") {
      const c = top.addFolder({ title: "Carrier" });
      grid(c, "", CARRIERS.map((x) => [x.id, x.label]), 2, () => s.carrier, (v) => { const x = CARRIERS.find((y) => y.id === v)!; Object.assign(s, { carrier: x.id, hz: x.hz, scheme: x.mod.scheme, bwHz: x.mod.bandwidthHz, sens: x.mod.sensDbm }); }, "carrier");
      num(c, "logf", "Frequency f", 5, 10.6, 0.001, (v) => fmtHz(10 ** v), "f = c / λ");
      num(c, "dbm", "Power", -10, 50, 0.5, (v) => `${fmtDb(v)} dBm`, "dBm = 10 log₁₀(P / 1 mW). 20 dBm = 100 mW, a typical Wi-Fi router");
      const m = top.addFolder({ title: "Modulation" });
      grid(m, "", [["0", "Carrier only"], ["1", "Modulated"]], 2, () => (s.mod ? "1" : "0"), (v) => { s.mod = v === "1"; }, "mod");
      schemeGrid = grid(m, "", SCHEMES.filter((x) => x !== "CW").map((x) => [x, x]), 3, () => s.scheme, (v) => { s.scheme = v as Scheme; }, "scheme");
      schemeGrid.hidden = !s.mod;
      if (eng) {
        const more = top.addFolder({ title: "More settings", expanded: false });
        num(more, "loglam", "Wavelength λ", -2.1, 3.5, 0.001, (v) => fmtLen(10 ** v), "λ = c / f");
        num(more, "phaseDeg", "Phase φ", 0, 360, 1, (v) => `${v.toFixed(0)}°`, "Starting angle of the carrier; it shifts the whole wave");
      }
    } else if (s.stage === "feed") {
      const c = top.addFolder({ title: "Cable and load" });
      grid(c, "", CABLES.map((x) => [x.id, `${x.label} · ${x.z0} Ω`]), 2, () => s.cable, (v) => { const x = CABLES.find((y) => y.id === v)!; Object.assign(s, { cable: x.id, z0: x.z0, vf: x.vf, db100: x.db100 }); }, "cable");
      num(c, "lenM", "Length", 0.1, 30, 0.1, (v) => `${v.toFixed(1)} m`);
      num(c, "r", "Antenna load R", 1, 1000, 1, (v) => `${v.toFixed(0)} Ω`, "The antenna's feed resistance. Linked to the Antenna stage unless you move it", "r");
      if (eng) {
        const more = top.addFolder({ title: "More settings", expanded: false });
        more.addBinding(ui, "linked", { label: "linked to antenna" }).on("change", changed);
        num(more, "z0", "Impedance Z₀", 25, 600, 1, (v) => `${v.toFixed(0)} Ω`, "Characteristic impedance: the line's voltage-to-current ratio");
        num(more, "vf", "Velocity factor", 0.5, 1, 0.01, (v) => v.toFixed(2), "Wave speed in the cable as a share of light speed");
        num(more, "x", "Reactance X", -500, 500, 1, (v) => `${fmtDb(v, 0)} jΩ`, "The j part of R + jX: an antenna cut a little long (+) or short (−)");
      }
      if (rd) reads(rd.addFolder({ title: "All readouts", expanded: false }), [["vswr", "VSWR", "(1 + |Γ|) / (1 − |Γ|)"], ["gamma", "|Γ| reflection", "Γ = (Z_L − Z₀) / (Z_L + Z₀)"], ["rl", "Return loss", "−20 log₁₀ |Γ|"],
        ["ml", "Mismatch loss", "−10 log₁₀ (1 − |Γ|²)"], ["ll", "Line loss", "Cable loss at this frequency and length (typical, scaled with √f)"], ["deliv", "Delivered", "1 − |Γ|², before line loss"]]);
    } else if (s.stage === "antenna") {
      const g = top.addFolder({ title: "Geometry" }), mono = isMono(s.kind);
      grid(g, "", [["dipole", "Dipole"], ["monopole", "Monopole + ground"]], 2, () => (isMono(s.kind) ? "monopole" : "dipole"), (v) => { s.kind = v as AntennaKind; s.antenna = ""; if (s.kind !== "dipole" && s.lWl > 1) s.lWl = 1; setTimeout(() => { buildPanes(); update(); }); }, "kind");
      num(g, "lWl", "Electrical length", 0.05, mono ? 1 : 2, 0.001, (v) => `${v.toFixed(3)} λ`, "Length in wavelengths; for a monopole, its height");
      R.phys ??= "";
      g.addBinding(R, "phys", { readonly: true, label: tpl("Physical length"), interval: 0 }).element.title = "About 5% shorter than the free-space length (end effect, typical)";
      const lens: [string, string][] = mono ? [["0.1", "λ/10"], ["0.25", "λ/4"], ["0.5", "λ/2"], ["0.625", "5λ/8"], ["1", "λ"]] : [["0.1", "λ/10"], ["0.5", "λ/2"], ["1", "λ"], ["1.5", "3λ/2"], ["2", "2λ"]];
      grid(g, "", lens, 5, () => lens.find(([v]) => Math.abs(Number(v) - s.lWl) < 0.004)?.[0] ?? "", (v) => { s.lWl = Number(v); s.antenna = ""; }, "len");
      if (rd) reads(rd.addFolder({ title: "All readouts", expanded: false }), [["rin", "Feed impedance", "R = 60 ∫F² sinθ dθ / sin²(πL), thin wire, at the feed"], ["gain", "Peak gain", "D = 2 Fmax² / ∫F² sinθ dθ, lossless"], ["bw", "Beamwidth", "Half-power width of the main lobe, side view"],
        ["pol", "Polarisation", "Along the wire, mounted vertically"], ["lobes", "Lobes", "Separate lobes in the side view"], ["peak", "Peak direction", "Angle of the strongest lobe from square to the wire"]]);
    } else {
      const e = top.addFolder({ title: "Path" });
      grid(e, "", ENVS.map((x) => [x.id, x.label]), 4, () => s.env, (v) => { const x = ENVS.find((y) => y.id === v)!; Object.assign(s, { env: x.id, walls: x.walls, wallDb: x.wallDb }); }, "env");
      num(e, "logm", "Distance", 0, 4, 0.001, (v) => fmtLen(10 ** v), "", "logm");
      num(e, "walls", "Walls", 0, 6, 1, (v) => String(v));
      if (eng) {
        const more = top.addFolder({ title: "More settings", expanded: false });
        num(more, "wallDb", "Loss per wall", 0, 20, 0.5, (v) => `${v.toFixed(1)} dB`, "Typical: drywall 3–4 dB, brick 8–10 dB, concrete 10–15 dB at 2.4 GHz");
        num(more, "rxGain", "Rx antenna gain", -5, 20, 0.05, (v) => `${v.toFixed(2)} dBi`);
        num(more, "sens", "Rx sensitivity", -140, -40, 1, (v) => `${v.toFixed(0)} dBm`, "Weakest signal the receiver can decode at this modulation (typical)");
      }
      if (rd) reads(rd.addFolder({ title: "Readouts" }), [["fspl", "Free-space loss", "32.44 + 20 log₁₀(d km) + 20 log₁₀(f MHz)"], ["rx", "Received", "EIRP − path loss − walls + Rx gain"], ["margin", "Link margin", "Received − sensitivity"]]);
    }
  }
  /** Bring the panel up to date after a preset, the tour or another stage changed the numbers. */
  function syncPanes() {
    syncing = true;
    for (const g of grids) { const v = g.get(); if (g.api.value.rawValue !== v) g.api.value.rawValue = v; }
    panes.forEach((p) => p.refresh());
    syncing = false;
  }

  // ---------- inputs on the 3D view (cut rails, clock) ----------
  function buildSide() { side.innerHTML = PANELS[s.stage]; buildPanes(); }
  function get(id: string): number {
    if (id === "logf") return Math.log10(s.hz);
    if (id === "loglam") return Math.log10(C0 / s.hz);
    if (id === "logm") return Math.log10(s.metres);
    return (s as unknown as Record<string, number>)[id];
  }
  function bindInput(inp: HTMLInputElement) {
    const id = inp.dataset.in!;
    inp.addEventListener("input", () => {
      const v = Number(inp.value);
      if (id === "linked") s.linked = inp.checked;
      else if (id === "logf") { s.hz = 10 ** v; s.carrier = ""; }
      else if (id === "loglam") { s.hz = C0 / 10 ** v; s.carrier = ""; }
      else if (id === "logm") s.metres = 10 ** v;
      else if (id === "clock") { phase = (v * Math.PI) / 180; }
      else if (id === "r" || id === "x") { (s as unknown as Record<string, number>)[id] = v; s.linked = false; }
      else if (id === "lWl") { s.lWl = v; s.antenna = ""; }
      else if (id === "z0" || id === "vf") { (s as unknown as Record<string, number>)[id] = v; s.cable = ""; }
      else (s as unknown as Record<string, number>)[id] = v;
      update();
    });
  }
  qa<HTMLInputElement>(".bx-view input[data-in]").forEach(bindInput);
  qa<HTMLInputElement>("input[data-layer]").forEach((inp) => inp.addEventListener("change", () => { s.layers[inp.dataset.layer as keyof S["layers"]] = inp.checked; applyLayers(); }));
  function applyLayers() { const L = s.layers; view.setLayer("e", L.e); view.setLayer("h", L.h); view.setLayer("s", L.s); view.setLayer("glow", L.glow); view.setLayer("pattern", L.pattern); view.setLayer("patternMesh", L.patternMesh); view.setLayer("eShell", L.eShell); view.setLayer("charge", L.charge); view.setLayer("electrons", L.charge); view.setLayer("space", true); view.setLayer("cable", true); }

  function onClick(ev: Event) {
    const b = (ev.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    const d = b.dataset;
    if (d.stage) { s.stage = d.stage as Stage; buildSide(); history.replaceState(null, "", `#bench/${s.stage}`); }
    else if (d.lineMode) s.lineMode = d.lineMode as S["lineMode"];
    else if (d.ant) { const a = ANTENNAS.find((x) => x.id === d.ant)!; if (b.hasAttribute("aria-disabled")) return; const kindChanged = isMono(a.kind) !== isMono(s.kind); Object.assign(s, { antenna: a.id, kind: a.kind, lWl: a.lWl, linked: true }); if (kindChanged) buildPanes(); }
    else if (d.a === "patonly" || d.a === "allfields") { const on = d.a === "allfields"; Object.assign(s.layers, { e: on, h: on, s: on, glow: on, charge: on, eShell: false, pattern: true, patternMesh: true }); qa<HTMLInputElement>("input[data-layer]").forEach((i) => (i.checked = s.layers[i.dataset.layer as keyof S["layers"]])); applyLayers(); if (!on) { follow = false; view.zoomBy(0.7); } }
    else if (d.a === "zin") { follow = false; view.zoomBy(1.25); }
    else if (d.a === "zout") { follow = false; view.zoomBy(0.8); }
    else if (d.a === "play") { playing = !playing; b.textContent = playing ? "Pause" : "Play"; }
    else if (d.a === "speed") { speed = speed === 1 ? 0.25 : speed === 0.25 ? 2 : 1; b.textContent = `${speed}×`; }
    else if (d.a === "tour") { q(".bx-hello").hidden = true; markSeen("bench"); startTour(); return; }
    else if (d.a === "hello-no") { q(".bx-hello").hidden = true; markSeen("bench"); return; }
    else if (d.a === "follow") { follow = !follow; b.setAttribute("aria-pressed", String(follow)); }
    else if (d.a === "saveA") { snapA = snapshot(calc()); }
    else if (d.a === "compare") { compare = !compare; b.setAttribute("aria-pressed", String(compare)); }
    else return;
    update();
  }
  root.addEventListener("click", onClick);

  function snapshot(k: K): { label: string; vals: Record<string, string> } {
    return { label: `${k.A?.label ?? (k.mono ? "Monopole" : "Dipole")} · ${s.lWl.toFixed(2)} λ · ${fmtHz(s.hz)}`,
      vals: { Gain: `${k.ant.gainDbi.toFixed(2)} dBi`, VSWR: k.m.vswr.toFixed(2), EIRP: `${fmtDb(k.ln.eirp)} dBm`, Received: `${fmtDb(k.ln.rx)} dBm`, Margin: `${fmtDb(k.ln.margin)} dB` } };
  }

  // ---------- render values ----------
  const setO = (o: string, html: string) => qa(`[data-o="${o}"]`).forEach((e) => (e.innerHTML = html));
  function update() {
    const k = calc(), mono = k.mono;
    // inputs and selected states
    qa<HTMLInputElement>("input[data-in]").forEach((i) => { const id = i.dataset.in!; if (id === "linked") i.checked = s.linked; else if (id === "clock") i.value = String(Math.round(((phase * 180) / Math.PI) % 360)); else if (document.activeElement !== i) i.value = String(get(id)); });
    qa<HTMLInputElement>("input[data-layer]").forEach((i) => (i.checked = s.layers[i.dataset.layer as keyof S["layers"]]));
    const sel = (attr: string, v: string) => qa(`[data-${attr}]`).forEach((e) => e.setAttribute("aria-pressed", String(e.dataset[attr.replace(/-./g, (m) => m[1].toUpperCase())] === v)));
    sel("stage", s.stage); sel("carrier", s.carrier); sel("mod", s.mod ? "1" : "0"); sel("scheme", s.scheme); sel("cable", s.cable); sel("line-mode", s.lineMode);
    sel("kind", mono ? "monopole" : "dipole"); sel("env", s.env);
    qa("[data-stage]").forEach((e) => e.setAttribute("aria-selected", String(e.dataset.stage === s.stage)));
    qa("[data-mod-only]").forEach((e) => (e.hidden = !s.mod));
    if (schemeGrid) schemeGrid.hidden = !s.mod;

    // chain bar
    setO("logf", fmtHz(s.hz)); setO("loglam", fmtLen(k.lam)); setO("dbm", `${fmtDb(s.dbm, 1)} dBm`); setO("phaseDeg", `${s.phaseDeg.toFixed(0)}°`);
    const q1 = (o: string, t: string) => { const e = root.querySelector(o); if (e) e.innerHTML = t; };
    q1('[data-sum="signal"]', `${fmtHz(s.hz)} · ${s.mod ? esc(s.scheme) : "CW"}`);
    q1('[data-sub="signal"]', `${s.mod ? `${fmtHz(s.bwHz)} wide · ` : ""}${fmtDb(s.dbm)} dBm (${(10 ** (s.dbm / 10)).toPrecision(3)} mW)`);
    q1('[data-sum="feed"]', `${esc(CABLES.find((c) => c.id === s.cable)?.label ?? "Custom")} · ${s.z0.toFixed(0)} Ω · ${s.lenM.toFixed(1)} m`);
    q1('[data-sub="feed"]', `VSWR ${k.m.vswr.toFixed(2)} : 1 · ${(k.m.delivered * 100).toFixed(1)}% delivered`);
    q1('[data-sum="antenna"]', `${esc(k.A?.label ?? (mono ? "Monopole" : "Dipole"))} · ${fmtLen(k.physM)}`);
    q1('[data-sub="antenna"]', `${fmtR(k.ant.rFeed)} · ${k.ant.gainDbi.toFixed(2)} dBi · vertical`);
    q1('[data-sum="path"]', `${fmtLen(s.metres)} · ${esc(ENVS.find((e) => e.id === s.env)?.label ?? "Custom")}`);
    q1('[data-sub="path"]', `Rx ${fmtDb(k.ln.rx)} dBm · margin ${fmtDb(k.ln.margin)} dB`);
    const dots: ("good" | "warn" | "bad")[] = [k.m.vswr < 2 ? "good" : k.m.vswr < 3 ? "warn" : "bad", k.fit.ok ? "good" : "bad", k.ln.margin > 10 ? "good" : k.ln.margin > 0 ? "warn" : "bad"];
    dots.forEach((d, i) => q(`[data-dot="${i + 1}"]`).className = `bx-hop ${d}`);
    const hop = (i: number, t: string, tip: string) => { const h = q(`[data-hop="${i}"]`); h.textContent = t; h.parentElement!.title = tip; };
    hop(1, `−${k.lineLoss.toFixed(2)} dB`, "Cable loss on the way to the antenna");
    hop(2, `−${k.m.mismatchLossDb.toFixed(2)} dB`, "Mismatch loss: power the antenna reflects back, −10 log₁₀(1 − |Γ|²)");
    hop(3, `${fmtDb(k.ant.gainDbi, 2)} dBi`, `Antenna gain. EIRP = ${fmtDb(k.ln.eirp)} dBm`);
    const problems = [!k.fit.ok && `${k.A?.label ?? "This antenna"} does not suit ${fmtHz(s.hz)}`, k.m.vswr >= 3 && `poor match (VSWR ${k.m.vswr.toFixed(1)})`, k.lineLoss > 3 && `line loses ${k.lineLoss.toFixed(1)} dB`, k.ln.margin <= 0 && "receiver out of range"].filter(Boolean) as string[];
    setO("verdict", problems.length ? `<span class="bad">${esc(problems[0])}</span>` : k.m.vswr >= 2 || k.ln.margin < 10 ? '<span class="warn">Works, with a weak spot</span>' : '<span class="good">All stages compatible</span>');
    setO("eirpTop", `EIRP ${fmtDb(k.ln.eirp)} dBm · ${(10 ** (k.ln.eirp / 10)).toPrecision(3)} mW`);
    setO("budget", `<span class="bx-k">Power budget</span> <span title="Transmitter output">Tx ${fmtDb(s.dbm)}</span> → <span title="Cable loss">line −${k.lineLoss.toFixed(2)}</span> → <span title="−10 log₁₀(1 − |Γ|²): power reflected back by the antenna">mismatch −${k.m.mismatchLossDb.toFixed(2)}</span> → <span class="good" title="Antenna peak gain">antenna ${fmtDb(k.ant.gainDbi, 2)}</span> → <b title="Effective isotropic radiated power">EIRP ${fmtDb(k.ln.eirp)} dBm</b>`);
    const cmp = q("[data-o=compare]"); cmp.hidden = !compare;
    if (compare) {
      const now = snapshot(k);
      cmp.innerHTML = snapA ? `<span class="bx-k">A vs now</span><table><tr><th></th><th>A</th><th>Now</th></tr>${Object.keys(now.vals).map((n) => `<tr><th>${n}</th><td>${snapA!.vals[n]}</td><td>${now.vals[n]}</td></tr>`).join("")}</table><p class="cap">A: ${esc(snapA.label)}</p>` : '<p class="cap">Save a setup as A first, then change something.</p>';
    }
    setO("status", `Editing ${["Signal: carrier and modulation", "Feed Line: cable, load and standing wave", "Antenna: type, length and pattern", "Path & Receiver: distance, environment and link margin"][["signal", "feed", "antenna", "path"].indexOf(s.stage)]}`);

    // stage values
    if (s.stage === "signal") {
      setO("place", `<b class="hot">${esc(k.place.band ?? "Out of range")}${k.place.uses.length ? ` · ${esc(k.place.uses.join(", "))}` : ""}.</b> ${esc(k.place.about)}. λ = ${fmtLen(k.lam)}.`);
      const preset = CARRIERS.find((c) => c.id === s.carrier);
      setO("modnote", preset ? `Recommended for ${esc(preset.label)}: <b class="hot">${esc(preset.mod.scheme)}</b>, ${fmtHz(preset.mod.bandwidthHz)} channel. ${esc(preset.mod.note)}. ${bitsPerSymbol(s.scheme) ? `${s.scheme} carries ${bitsPerSymbol(s.scheme)} bit${bitsPerSymbol(s.scheme) > 1 ? "s" : ""} per symbol.` : ""}` : `Custom frequency. ${bitsPerSymbol(s.scheme) ? `${s.scheme} carries ${bitsPerSymbol(s.scheme)} bits per symbol.` : ""}`);
      setO("specnote", `Centre ${fmtHz(s.hz)}, window ${fmtHz(s.bwHz * 3)} wide. Waveform slowed for display.`);
      const sp = q<HTMLCanvasElement>('[data-c="spec"]', side); if (sp) drawSpectrum(sp, col, s.scheme, s.mod);
    } else if (s.stage === "feed") {
      setO("z0", `${s.z0.toFixed(0)} Ω`); setO("lenM", `${s.lenM.toFixed(1)} m`); setO("vf", s.vf.toFixed(2));
      setO("r", `${s.r.toFixed(0)} Ω`); setO("x", `${fmtDb(s.x, 0)} jΩ`);
      setO("vswrBig", `${isFinite(k.m.vswr) ? k.m.vswr.toFixed(2) : "∞"} : 1`);
        Object.assign(R, { vswr: isFinite(k.m.vswr) ? k.m.vswr.toFixed(2) : "∞", gamma: k.m.gamma.toFixed(3), rl: `${isFinite(k.m.returnLossDb) ? k.m.returnLossDb.toFixed(1) : "∞"} dB`,
        ml: `${k.m.mismatchLossDb.toFixed(2)} dB`, ll: `${k.lineLoss.toFixed(2)} dB`, deliv: `${(k.m.delivered * 100).toFixed(1)}%` });
      setO("linenote", `Line is ${(s.lenM / k.lamLine).toFixed(1)} wavelengths long (λ in cable = ${fmtLen(k.lamLine)}); showing the last ${Math.min(3, s.lenM / k.lamLine).toFixed(1)} before the antenna. Left: toward the radio. Right: antenna.`);
      setO("feedverdict", k.m.vswr < 1.5 ? '<b class="good">Good match.</b> Under 2 : 1 suits most radios.' : k.m.vswr < 2 ? '<b class="good">Acceptable.</b> Most radios are happy under 2 : 1.' : k.m.vswr < 3 ? '<b class="warn">Marginal.</b> Some radios reduce power above 2 : 1; add a matching network.' : '<b class="bad">Poor match.</b> Much of the power comes back; a matching network or a better antenna length is needed.');
      const extra = `${s.kind === "dipole" && s.z0 < 100 ? " A dipole is balanced and coax is not: fit a 1 : 1 balun at the feed." : ""}${s.linked ? " Antenna reactance is not modelled yet when linked (shown as 0)." : ""}`;
      qa('[data-o="linenote"]').forEach((e) => (e.innerHTML += extra));
    } else if (s.stage === "antenna") {
      setO("forband", `for ${fmtHz(s.hz)}`);
      setO("antlist", ANTENNAS.map((a) => { const f = suits(a.kind, s.hz), soon = a.note === "Coming later", dis = soon || !f.ok;
        return `<button class="bx-item" data-ant="${a.id}" aria-pressed="${s.antenna === a.id}" ${dis ? `aria-disabled="true" title="${esc(soon ? "Coming later" : f.why)}"` : ""}><span>${esc(a.label)}</span><small>${esc(dis && !soon ? f.why : a.note)}</small></button>`; }).join(""));
      R.phys = fmtLen(k.physM);
      setO("gainBig", `${k.ant.gainDbi.toFixed(2)} dBi`); setO("antsum", `${fmtR(k.ant.rFeed)} at the feed · beamwidth ${k.ant.beamwidthDeg.toFixed(0)}° · ${k.ant.lobes} lobe${k.ant.lobes > 1 ? "s" : ""}`);
      Object.assign(R, { rin: fmtR(k.ant.rFeed), gain: `${k.ant.gainDbi.toFixed(2)} dBi`, bw: `${k.ant.beamwidthDeg.toFixed(0)}°`, pol: "Vertical",
        lobes: String(k.ant.lobes), peak: k.ant.peakTiltDeg < 1.5 ? (mono ? "Horizon" : "Square") : `${k.ant.peakTiltDeg.toFixed(0)}° ${mono ? "up" : "off"}` });
      const pc = q<HTMLCanvasElement>('[data-c="polar"]', side); if (pc) drawPolar(pc, col, s.lWl, mono);
    } else {
      setO("logm", fmtLen(s.metres)); setO("walls", String(s.walls)); setO("wallDb", `${s.wallDb.toFixed(1)} dB`); setO("rxGain", `${s.rxGain.toFixed(2)} dBi`); setO("sens", `${s.sens} dBm`);
      setO("marginBig", `${fmtDb(k.ln.margin)} dB`);
      Object.assign(R, { fspl: `${k.ln.path.toFixed(1)} dB`, rx: `${fmtDb(k.ln.rx)} dBm`, margin: `${fmtDb(k.ln.margin)} dB` });
      setO("pathverdict", k.ln.margin > 10 ? `<b class="good">Link works.</b> ${k.ln.margin.toFixed(1)} dB to spare; it fails near ${fmtLen(k.ln.reachM)} with these walls.` : k.ln.margin > 0 ? `<b class="warn">Just works.</b> Only ${k.ln.margin.toFixed(1)} dB to spare: fading or a person in the way can drop it.` : `<b class="bad">No link.</b> ${(-k.ln.margin).toFixed(1)} dB short. Move closer, raise power or gain, or pick a more robust modulation.`);
      const pc = q<HTMLCanvasElement>('[data-c="path"]', side);
      if (pc) drawPath(pc, col, (m) => link({ txDbm: s.dbm, lineLossDb: k.lineLoss, mismatchLossDb: k.m.mismatchLossDb, txGainDbi: k.ant.gainDbi, hz: s.hz, metres: m, extraLossDb: s.walls * s.wallDb, rxGainDbi: s.rxGain, sensitivityDbm: s.sens }).rx, s.sens, s.metres);
    }
    syncPanes();
    last = k;
  }
  let last: K = calc();

  // ---------- animation ----------
  // stage → lens of the core scene; the driver follows the bench's numbers (Γ at the antenna, length, velocity factor)
  const LENS: Record<Stage, Lens> = { signal: "chain", feed: "cable", antenna: "antenna", path: "space" };
  let focused = "", driverKey = "", cyc = 3, d0 = 0;
  const stop = loop((dt) => {
    const dc = playing ? (dt * speed) / 2.6 : 0; // one cycle every 2.6 s at 1×, the same clock as the graphs
    const np = phase + dc * Math.PI * 2; if (np >= Math.PI * 2) cyc++; phase = np % (Math.PI * 2); // the clock slider sets phase; cyc counts whole cycles
    const k = last, mono = k.mono, armWl = mono ? s.lWl : s.lWl / 2;
    const dk = `${k.m.gamma.toFixed(3)}${k.m.phase.toFixed(3)}${armWl.toFixed(3)}${s.vf}${mono}`;
    if (dk !== driverKey) {
      const armChanged = driverKey === "" || !driverKey.endsWith(`${armWl.toFixed(3)}${s.vf}${mono}`); driverKey = dk;
      const d = steadyDriver(k.m.gamma, k.m.phase, DT, s.vf, Math.max(DT * 3, armWl));
      if (armChanged) { view.setArm(d); view.setGround(mono); view.setPattern(mono ? 2 * s.lWl : s.lWl); } else view.setDriver(d);
    }
    const fk = `${follow}${s.stage}${mono}`;
    if (fk !== focused) { focused = fk; if (follow) view.setLens(LENS[s.stage]); applyLayers(); d0 = d0 || view.distance; }
    view.render(cyc + phase / (Math.PI * 2) + s.phaseDeg / 360);
    const z = q("[data-o=zoom]"); z.textContent = `${(d0 / view.distance).toFixed(1)}×`;
    const t0 = phase / (Math.PI * 2) / 3;
    if (s.stage === "signal") {
      const w = q<HTMLCanvasElement>('[data-c="wave"]', side), c2 = q<HTMLCanvasElement>('[data-c="const"]', side);
      if (w) drawWave(w, col, s.scheme, s.mod, t0); if (c2) drawConstellation(c2, col, s.mod ? s.scheme : "CW", t0);
    } else if (s.stage === "feed") {
      const lc = q<HTMLCanvasElement>('[data-c="line"]', side); if (lc) drawLine(lc, col, k.m.gamma, k.m.phase, s.lenM / k.lamLine, phase, s.lineMode);
    }
    const ck = q<HTMLInputElement>('input[data-in="clock"]'); if (document.activeElement !== ck) ck.value = String(Math.round((phase * 180) / Math.PI));
    q("[data-o=clock]").textContent = `${((phase * 180) / Math.PI).toFixed(0)}° · t = ${fmtTime(phase / (2 * Math.PI * s.hz))}`;
  });
  const fmtTime = (t: number) => (t >= 1e-3 ? `${(t * 1e3).toFixed(2)} ms` : t >= 1e-6 ? `${(t * 1e6).toFixed(2)} µs` : t >= 1e-9 ? `${(t * 1e9).toFixed(2)} ns` : `${(t * 1e12).toFixed(0)} ps`);

  let endTour = () => {};
  function startTour() { endTour(); follow = true; endTour = runTour(BENCH_TOUR, () => { endTour = () => {}; }); }
  buildSide();
  if (startStage === "tour") { s.stage = "signal"; setTimeout(startTour, 400); markSeen("bench"); }
  else if (!seen("bench")) q(".bx-hello").hidden = false;
  const onMode = () => { buildSide(); update(); };
  addEventListener("rc-mode", onMode);
  if (!playing) q('[data-a="play"]').textContent = "Play";
  update();
  const onResize = () => { view.resize(); update(); };
  addEventListener("resize", onResize);
  return () => { stop(); panes.forEach((p) => p.dispose()); view.destroy(); endTour(); removeEventListener("resize", onResize); removeEventListener("rc-mode", onMode); };
}
