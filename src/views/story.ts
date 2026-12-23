// The story: one page, nine chapters. Words live in notebook/story/*.md; this file only lays them out.
import { marked } from "marked";
import { dipole3d, PALETTES, type Focus, type Palette } from "../animations/dipole3d";
import { colour } from "../animations/common";
import { vault } from "../notebook";
import { linkify, type Entry } from "../vault";
import { current, el, esc, loop, still } from "./format";
import { dipole as dipoleCalc, lineMatch } from "../chain";
import { drawLine, drawPolar } from "../bench-draw";
import { Pane } from "tweakpane";
import { mountSwitch, switchFigure, switchSteps, viewFolder, GRAPH } from "./switchfig";
import { chargeFigure, mountCharges } from "./chargefig";
import { world, steadyDriver, legendHTML, legendStrip, type Lens } from "../core/world";
import * as Essentials from "@tweakpane/plugin-essentials";
import type { ButtonGridApi, RadioGridApi } from "@tweakpane/plugin-essentials";

const md = (text: string) => marked.parse(linkify(text ?? "", vault), { async: false }) as string;
export const chapters = () => vault.entries.filter((e) => e.meta.level === "story").sort((a, b) => Number(a.meta.chapter) - Number(b.meta.chapter));
const plain = (s: string) => (s ?? "").trim().replace(/\s+/g, " ");

const PARTS = [["read", "Read"], ["try", "Try it"], ["more", "Sources"]] as const;
type PartId = (typeof PARTS)[number][0];
const at = (e: Entry) => Number(e.meta.chapter);
const hasTry = (e: Entry) => Boolean(e.meta.core && (e.meta.lab === "load" || e.meta.lab === "length")) || Boolean(e.meta.switchon && e.sections["Switching on"]);
const known = (e: Entry) => e.links.map((l) => vault.resolve(l)).filter((t): t is Entry => !!t && t.id !== "library");
const partsOf = (e: Entry) => PARTS.filter(([id]) => id === "read" || (id === "try" ? hasTry(e) : Boolean(e.sections.References) || known(e).length > 0));

/** The story on one page: a strip of chapters that stays put, and the chosen chapter sliding in under it. */
export function storyView(main: HTMLElement, n: number, want?: string): () => void {
  const all = chapters(), e = all.find((x) => at(x) === n)!, parts = partsOf(e), part: PartId = parts.find(([id]) => id === want)?.[0] ?? "read";
  let page = main.querySelector<HTMLElement>(":scope>.st");
  if (!page) {
    page = el("div", "st");
    page.innerHTML = `<nav class="st-strip" aria-label="Chapters"><div>${all.map((x) => `<a href="#story/${at(x)}"><i>${at(x)}</i>${esc(x.title)}</a>`).join("")}<span class="st-line"></span></div></nav><article class="rc-page rc-chapter"></article>`;
    main.replaceChildren(page);
  }
  const was = Number(page.dataset.n ?? n), body = page.querySelector<HTMLElement>("article")!, strip = page.querySelector<HTMLElement>(".st-strip")!;
  page.dataset.n = String(n);
  strip.querySelectorAll("a").forEach((a, i) => current(a, at(all[i]) === n));
  const place = () => { const a = strip.querySelector<HTMLElement>("[aria-current]")!, line = strip.querySelector<HTMLElement>(".st-line")!; line.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`;
    strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: still.matches ? "auto" : "smooth" }); };
  place(); document.fonts?.ready.then(place);
  addEventListener("resize", place);

  const prev = all.find((x) => at(x) === n - 1), next = all.find((x) => at(x) === n + 1);
  body.innerHTML = `<h1 class="rc-title">${esc(e.title)}</h1><p class="rc-ask">${esc(plain(e.sections.Question))}</p>
    ${parts.length > 1 ? `<nav class="st-parts" aria-label="${esc(e.title)}">${parts.map(([id, label]) => `<a href="#story/${n}${id === "read" ? "" : `/${id}`}"${id === part ? ' aria-current="true"' : ""}>${label}</a>`).join("")}</nav>` : ""}
    ${part === "try" ? tryPart(e) : part === "more" ? morePart(e) : readPart(e)}
    <nav class="rc-next" aria-label="Previous and next chapter">${prev ? `<a href="#story/${n - 1}"><span>Previous</span><b>${esc(prev.title)}</b></a>` : "<span></span>"}${next ? `<a class="fwd" href="#story/${n + 1}"><span>Next</span><b>${esc(next.title)}</b></a>` : ""}</nav>`;
  if (!still.matches && was !== n) body.animate([{ transform: `translateX(${n > was ? 48 : -48}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
  if (main.scrollTop > page.offsetTop) main.scrollTop = 0;

  const each = (q: string, mount: (f: HTMLElement) => () => void) => [...body.querySelectorAll<HTMLElement>(q)].map(mount);
  const stops = [
    ...each(".rc-charges", mountCharges), ...each(".rc-fig[data-core]", (f) => mountCore(f, f.dataset.core as Lens, f.dataset.lab as CoreLab | undefined)),
    ...each(".rc-switch:not([data-core]):not(.rc-charges)", mountSwitch), ...each(".rc-fig[data-d3]", (f) => mountDipole(f, f.dataset.d3 as Focus, f.dataset.lab as Lab | undefined)),
  ];
  return () => { removeEventListener("resize", place); stops.forEach((x) => x()); };
}

function readPart(e: Entry) {
  const S = e.sections, cam = String(e.meta.camera ?? "antenna");
  const figure = e.meta.animation === "charges" ? chargeFigure(switchSteps(S["From one electron to many"])) : e.meta.core ? coreFigure(cam as Lens) : e.meta.animation === "dipole3d" ? dipoleFigure(cam) : "";
  return `<div class="rc-grid"><div class="rc-nar">${md(S.Opening)}</div>${notes(e, "The number")}</div>${figure}
    <div class="rc-grid"><div class="rc-nar">${md(S.After)}${e.meta.see && e.meta.seeTitle ? `<p><a class="rc-btn" href="${esc(String(e.meta.see))}">${esc(String(e.meta.seeTitle))}</a></p>` : ""}<div class="rc-take">${md(S.Takeaway)}</div></div>
    ${S["Turning point"] ? `<aside class="rc-turn">${md(S["Turning point"])}</aside>` : ""}</div>`;
}
function tryPart(e: Entry) {
  return (e.meta.lab === "load" ? coreFigure("cable", "load") : e.meta.lab === "length" ? coreFigure("antenna", "length") : "")
    + (e.meta.switchon && e.sections["Switching on"] ? switchFigure(switchSteps(e.sections["Switching on"])) : "");
}
function morePart(e: Entry) {
  const links = known(e);
  return `<div class="rc-refs">${md(e.sections.References ?? "")}</div>${links.length ? `<div class="rc-chips">${links.map((t) => `<a class="chip" href="#${esc(t.id)}">${esc(t.title)}</a>`).join("")}</div>` : ""}`;
}

function notes(e: Entry, key: string) {
  return e.sections[key] ? `<aside class="rc-notes"><div class="rc-num-note">${md(e.sections[key])}</div></aside>` : "<aside></aside>";
}

type Lab = "length" | "load";
const LENGTHS: [number, string][] = [[0.1, "λ/10"], [0.5, "λ/2"], [1, "λ"], [1.5, "3λ/2"], [2, "2λ"]];
const LOADS: [number, string][] = [[0, "Short"], [25, "25 Ω"], [50, "50 Ω"], [73, "73 Ω"], [150, "150 Ω"], [300, "300 Ω"], [Infinity, "Open"]];
// impedance slider: 0..100 maps to 5 Ω..1 kΩ on a log scale
const zOf = (v: number) => 5 * 200 ** (v / 100), vOf = (z: number) => (100 * Math.log(z / 5)) / Math.log(200);

function dipoleFigure(cam: string, lab?: Lab) {
  const views: [Focus, string][] = [["cable", "Inside the cable"], ["antenna", "The antenna"], ["space", "The space around it"]];
  const head = lab === "length" ? `<div class="rc-fighead"><b>Change the antenna's length</b><span>Watch the current, the charge and the wave. Past one wavelength the doughnut splits into lobes.</span></div>`
    : lab === "load" ? `<div class="rc-fighead"><b>Change what the cable sees at the end</b><span>A 50 Ω cable meets an antenna. Any other impedance turns part of the wave back, and the two waves make a ripple that stays in place.</span></div>` : "";
  const real = lab === "length" ? `<p class="rc-real">The pattern and feed resistance are for a thin wire with a sinusoidal current, the standard textbook model (Balanis, <i>Antenna Theory</i>, ch. 4). The cable is hidden here: away from λ/2 the antenna also adds reactance, so a real cable would not be matched.</p>`
    : lab === "load" ? `<p class="rc-real">Here the antenna is treated as a plain resistance you choose; a real antenna's impedance is set by its length and shape (chapter 3). Spokes: voltage between core and shield. Rings: current. The line above the cable traces the largest voltage each point reaches. At 2.4 GHz in RG-58 (velocity factor 0.66) the quiet spots are 4.1 cm apart.</p>`
    : `<p class="rc-real">One cycle here takes 3 seconds; at 2.4 GHz it takes 0.42 ns, so time is slowed about 7 billion times. The electrons' motion is magnified several trillion times: in a real Wi-Fi antenna each moves less than an atom's width. Near the antenna the real field is more tangled than the spheres show; from about a wavelength out it settles into them.</p>`;
  return `<figure class="rc-fig${lab ? " rc-labfig" : ""}" data-d3="${cam}"${lab ? ` data-lab="${lab}"` : ""}>${head}${lab ? '<div class="rc-labbody">' : ""}<div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of a coax cable feeding a half-wave dipole, its electrons, and the wave leaving it. Drag to turn, scroll to zoom."></div>
    <div class="rc-cap"><span class="d3e">■ electric field</span> (and positive charge) · <span class="d3h">■ magnetic field</span> (and crowded electrons) · dots: electrons</div>
    <canvas class="rc-ray${lab === "length" ? " polar" : ""}" aria-hidden="true"></canvas></div>
    ${lab ? `<div class="rc-pane"></div></div><div class="rc-try">${real}</div></figure>` : `
    <div class="rc-try"><span class="rc-k hot">Look</span>${views.map(([k, t]) => `<button class="rc-btn" data-cam="${k}" aria-pressed="${k === cam}">${t}</button>`).join("")}
      <span class="rc-k" style="margin-left:8px">Show</span>${([["electrons", "Electrons"], ["cable", "Cable fields"], ["shells", "Wave"], ["cut", "Cut away"]] as const).map(([k, t]) => `<button class="rc-btn" data-show="${k}" aria-pressed="true">${t}</button>`).join("")}
      <span class="rc-k" style="margin-left:8px">Colours</span>${Object.entries(PALETTES).map(([k, p]) => `<button class="rc-btn" data-pal="${k}">${p.label}</button>`).join("")}
      ${real}</div></figure>`}`;
}

function mountDipole(page: HTMLElement, cam: Focus, lab?: Lab) {
  const host = page.querySelector<HTMLElement>(".rc-gl")!, col = colour(host);
  const hex = (n: string) => { const m = col(n).match(/[\d.]+/g)!.map(Number); return `#${m.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`; };
  let sc: ReturnType<typeof dipole3d>;
  try { sc = dipole3d(host, { e: hex("--b-ctl"), h: hex("--b-obs"), ink: hex("--ink"), bg: hex("--bg"), mut: hex("--mut") }); }
  catch { host.innerHTML = '<p class="rc-real" style="padding:20px">This view needs WebGL, which this browser has turned off.</p>'; return () => {}; }
  sc.focus(cam);
  if (lab === "length") sc.set("cable", false);
  if (lab === "load") sc.setLoad(lineMatch(50, 73).gamma, lineMatch(50, 73).phase);
  let pal: Palette = "ember"; try { const v = localStorage.getItem("rc-palette"); if (v && v in PALETTES) pal = v as Palette; } catch { /* fine */ }
  const setPal = (k: Palette) => { pal = k; sc.setPalette(k); page.querySelectorAll("[data-pal]").forEach((x) => x.setAttribute("aria-pressed", String((x as HTMLElement).dataset.pal === k))); try { localStorage.setItem("rc-palette", k); } catch { /* fine */ } };
  setPal(pal);
  const lab2 = lab ? mountLab(page, lab, sc, cam, pal, setPal) : null;
  page.querySelectorAll<HTMLButtonElement>("[data-pal]").forEach((b) => b.addEventListener("click", () => setPal(b.dataset.pal as Palette)));
  const ray = page.querySelector<HTMLCanvasElement>(".rc-ray")!, g = ray.getContext("2d")!;
  const drawRay = () => {
    if (lab2) return lab2.draw(col);
    const dpr = Math.min(2, devicePixelRatio || 1), W = ray.clientWidth, H = ray.clientHeight;
    if (ray.width !== W * dpr) { ray.width = W * dpr; ray.height = H * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = col("--panel", 0.85); g.fillRect(0, 0, W, H); g.strokeStyle = col("--line"); g.strokeRect(0.5, 0.5, W - 1, H - 1);
    g.fillStyle = col("--mut"); g.font = "11px system-ui"; g.fillText("Electric field along one ray, 0 to 4 wavelengths", 8, 14);
    g.strokeStyle = col("--line"); g.beginPath(); g.moveTo(8, H / 2 + 6); g.lineTo(W - 8, H / 2 + 6); g.stroke();
    g.strokeStyle = PALETTES[pal].e; g.lineWidth = 1.6; g.beginPath();
    for (let x = 0; x <= W - 16; x++) { const r = 0.3 + (x / (W - 16)) * 3.7, y = H / 2 + 6 - sc.eAlongRay(r) * (H / 2 - 16); x ? g.lineTo(8 + x, y) : g.moveTo(8 + x, y); }
    g.stroke();
  };
  page.querySelectorAll<HTMLButtonElement>("[data-cam]").forEach((b) => b.addEventListener("click", () => { sc.focus(b.dataset.cam as Focus); page.querySelectorAll("[data-cam]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }));
  page.querySelectorAll<HTMLButtonElement>("[data-show]").forEach((b) => {
    if (lab === "length" && b.dataset.show === "cable") b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); sc.set(b.dataset.show as "electrons", on); });
  });
  const onResize = () => sc.resize(); addEventListener("resize", onResize);
  const end = () => { lab2?.destroy(); sc.destroy(); removeEventListener("resize", onResize); };
  if (still.matches) { const redraw = () => { sc.step(0); drawRay(); }; lab2?.onChange(redraw); sc.step(0.75); drawRay(); return end; }
  const stop = loop((dt) => { sc.step(dt); drawRay(); });
  return () => { stop(); end(); };
}

/** The control panel beside a lab figure (Tweakpane): the one thing to try, its presets, live readouts, and the view. */
function mountLab(fig: HTMLElement, lab: Lab, sc: ReturnType<typeof dipole3d>, cam: Focus, pal: Palette, setPal: (k: Palette) => void) {
  const plot = fig.querySelector<HTMLCanvasElement>(".rc-ray")!;
  const pane = new Pane({ container: fig.querySelector<HTMLElement>(".rc-pane")! });
  pane.registerPlugin(Essentials);
  let after: () => void = () => {}, m = lineMatch(50, 73);
  const st = { L: 0.5, zs: vOf(73) }; // zs: position on the log impedance slider, 0 = short, 100 = open
  const zNow = () => (st.zs <= 0 ? 0 : st.zs >= 100 ? Infinity : zOf(st.zs));
  const zText = (z: number) => (z === 0 ? "short" : !isFinite(z) ? "open" : `${z < 100 ? z.toFixed(0) : Math.round(z)} Ω`);
  const pct = (x: number) => (x < 0.001 ? "0%" : x < 0.1 ? `${(x * 100).toFixed(1)}%` : `${Math.round(x * 100)}%`);
  const R: Record<string, string> = {};
  const tryIt = pane.addFolder({ title: "Try it" }), out = pane.addFolder({ title: "Readouts" });
  const list = lab === "length" ? LENGTHS : LOADS;
  if (lab === "length") tryIt.addBinding(st, "L", { label: "length (λ)", min: 0.05, max: 2.5, step: 0.01 }).on("change", apply);
  else tryIt.addBinding(st, "zs", { label: "antenna Z", min: 0, max: 100, step: 0.5, format: (v) => zText(v <= 0 ? 0 : v >= 100 ? Infinity : zOf(v)) }).on("change", apply);
  const cols = lab === "length" ? 5 : 4, rows = Math.ceil(list.length / cols);
  (tryIt.addBlade({ view: "buttongrid", size: [cols, rows], cells: (x: number, y: number) => ({ title: list[y * cols + x]?.[1] ?? "" }) }) as ButtonGridApi)
    .on("click", (ev) => { const p = list[ev.index[1] * cols + ev.index[0]]; if (!p) return;
      if (lab === "length") st.L = p[0]; else st.zs = p[0] === 0 ? 0 : !isFinite(p[0]) ? 100 : vOf(p[0]);
      pane.refresh(); apply(); });
  const keys = lab === "length" ? ["at 2.4 GHz", "feed R", "gain", "lobes", "strongest"] : ["|Γ|", "VSWR", "turned back", "reaches antenna", "return loss"];
  keys.forEach((k) => { R[k] = ""; out.addBinding(R, k, { readonly: true, interval: 0 }); });
  const view = pane.addFolder({ title: "View", expanded: false });
  (view.addBlade({ view: "radiogrid", groupName: `look-${lab}`, size: [3, 1], label: "look", value: cam,
    cells: (x: number) => ({ title: ["Cable", "Antenna", "Space"][x], value: (["cable", "antenna", "space"] as Focus[])[x] }) }) as RadioGridApi<Focus>)
    .on("change", (ev) => sc.focus(ev.value));
  const show = { electrons: true, cable: lab !== "length", shells: true, cut: true };
  (Object.keys(show) as (keyof typeof show)[]).forEach((k) => view.addBinding(show, k, { label: { electrons: "electrons", cable: "cable fields", shells: "wave", cut: "cut away" }[k] }).on("change", (ev) => sc.set(k, ev.value)));
  const colours = { pal };
  view.addBinding(colours, "pal", { label: "colours", options: Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [p.label, k])) }).on("change", (ev) => setPal(ev.value as Palette));
  function apply() {
    if (lab === "length") {
      const L = st.L; sc.setLength(L);
      const d = dipoleCalc(L);
      Object.assign(R, { "at 2.4 GHz": `${(12.5 * L).toFixed(L < 0.2 ? 2 : 1)} cm long`, "feed R": !isFinite(d.rFeed) || d.rFeed > 2000 ? "over 2 kΩ" : d.rFeed < 10 ? `${d.rFeed.toFixed(1)} Ω` : `${Math.round(d.rFeed)} Ω`,
        gain: `${d.gainDbi.toFixed(1)} dBi`, lobes: `${d.lobes} (side view)`, strongest: d.peakTiltDeg < 1 ? "the horizon" : `${Math.round(d.peakTiltDeg)}° off horizon` });
    } else {
      const z = zNow();
      m = isFinite(z) ? lineMatch(50, z) : { ...lineMatch(50, 1e12), gamma: 1, phase: 0, vswr: Infinity, returnLossDb: 0, mismatchLossDb: Infinity, delivered: 0 };
      sc.setLoad(m.gamma, m.phase);
      Object.assign(R, { "|Γ|": m.gamma.toFixed(2), VSWR: isFinite(m.vswr) ? m.vswr.toFixed(2) : "∞", "turned back": pct(m.gamma ** 2), "reaches antenna": pct(m.delivered), "return loss": isFinite(m.returnLossDb) ? `${m.returnLossDb.toFixed(1)} dB` : "∞ (none back)" });
    }
    out.refresh(); after();
  }
  apply();
  return {
    onChange(fn: () => void) { after = fn; },
    draw(col: (n: string, a?: number) => string) {
      if (lab === "length") drawPolar(plot, col, st.L, false);
      else drawLine(plot, col, m.gamma, m.phase, 1.6 / 0.66, sc.phase(), "stand"); // the 1.6 λ cable, in wavelengths inside it
    },
    destroy() { pane.dispose(); },
  };
}

// ---------- figures on the core scene (src/core/world.ts): same world, same legend, same controls everywhere ----------
type CoreLab = "load" | "length";
function coreFigure(lens: Lens, lab?: CoreLab) {
  const head = lab === "length" ? `<div class="rc-fighead"><b>Change the antenna's length</b><span>Watch the current, the charge and the field. Past one wavelength the doughnut splits into lobes.</span></div>` : lab === "load" ? `<div class="rc-fighead"><b>Change what the cable sees at the end</b><span>A 50 Ω cable meets an antenna. Any other impedance turns part of the wave back, and the two waves make a ripple that stays in place.</span></div>` : "";
  const real = lab === "length"
    ? "The current is the textbook thin-wire standing wave, I = sin(k(h − |y|))·cos ωt, drawn so its largest value is the same at every length; the fields are computed from it with the light-speed delay. The polar plot, feed resistance and gain come from the same model (Balanis, Antenna Theory, ch. 4). The cable is hidden: away from λ/2 the antenna also adds reactance, so a real cable would not be matched."
    : lab === "load"
    ? "Here the antenna is treated as a plain resistance you choose; a real antenna's impedance is set by its length and shape (chapter 3). The cable carries the wave sent plus the wave reflected, V = cos(ωt + βd) + |Γ|cos(ωt − βd + φ); the antenna gets √(1 − |Γ|²) of the field. Power arrows in the cable point back toward the radio where, at that instant, more energy is returning than arriving. At 2.4 GHz in RG-58 (velocity factor 0.66) the quiet spots are 4.1 cm apart."
    : "A half-wave dipole at the end of a matched cable, settled. Every field is computed from the antenna's current with the light-speed delay (src/fieldlines.ts). Time is slowed: one cycle takes 3 s here, 0.42 ns at 2.4 GHz. Electron motion is magnified several trillion times.";
  return `<figure class="rc-fig rc-labfig rc-switch rc-core" data-core="${lens}"${lab ? ` data-lab="${lab}"` : ""}>${head}<div class="rc-labbody"><div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of the cable and the antenna with their electric and magnetic fields and power flow. Drag to turn, scroll to zoom."></div>${legendStrip()}
    ${lab ? `<canvas class="rc-ray${lab === "length" ? " polar" : ""}" aria-hidden="true"></canvas>` : ""}</div>
    <div class="rc-side"><div class="rc-now">${legendHTML()}</div><div class="rc-pane"></div></div></div>
    <div class="rc-try"><p class="rc-real">${real}</p></div></figure>`;
}

function mountCore(fig: HTMLElement, lens: Lens, lab?: CoreLab): () => void {
  const host = fig.querySelector<HTMLElement>(".rc-gl")!, col = colour(host);
  let sc: ReturnType<typeof world>;
  const m0 = lineMatch(50, 73);
  try { sc = world(host, { driver: steadyDriver(lab === "load" ? m0.gamma : 0, lab === "load" ? m0.phase : 0), maxArm: lab === "length" ? 1 : 0.25 }); }
  catch { host.innerHTML = '<p class="rc-real" style="padding:20px">This view needs WebGL, which this browser has turned off.</p>'; return () => {}; }
  sc.setLens(lens);
  if (lab === "length") sc.setLayer("cable", false);
  const pane = new Pane({ container: fig.querySelector<HTMLElement>(".rc-pane")! }); pane.registerPlugin(Essentials);
  const ui = { speed: 1, zs: vOf(73), L: 0.5 };
  let m = m0;
  const R: Record<string, string> = {};
  if (lab === "load") {
    const tryIt = pane.addFolder({ title: "Try it" }), out = pane.addFolder({ title: "Readouts" });
    const zText = (z: number) => (z === 0 ? "short" : !isFinite(z) ? "open" : `${z < 100 ? z.toFixed(0) : Math.round(z)} Ω`), zNow = () => (ui.zs <= 0 ? 0 : ui.zs >= 100 ? Infinity : zOf(ui.zs));
    const pct = (x: number) => (x < 0.001 ? "0%" : x < 0.1 ? `${(x * 100).toFixed(1)}%` : `${Math.round(x * 100)}%`);
    ["|Γ|", "VSWR", "turned back", "reaches antenna", "return loss"].forEach((k) => { R[k] = ""; out.addBinding(R, k, { readonly: true, interval: 0 }); });
    const apply = () => {
      const z = zNow();
      m = isFinite(z) ? lineMatch(50, z) : { ...lineMatch(50, 1e12), gamma: 1, phase: 0, vswr: Infinity, returnLossDb: 0, mismatchLossDb: Infinity, delivered: 0 };
      sc.setDriver(steadyDriver(m.gamma, m.phase));
      Object.assign(R, { "|Γ|": m.gamma.toFixed(2), VSWR: isFinite(m.vswr) ? m.vswr.toFixed(2) : "∞", "turned back": pct(m.gamma ** 2), "reaches antenna": pct(m.delivered), "return loss": isFinite(m.returnLossDb) ? `${m.returnLossDb.toFixed(1)} dB` : "∞ (none back)" });
      out.refresh();
    };
    tryIt.addBinding(ui, "zs", { label: "antenna Z", min: 0, max: 100, step: 0.5, format: (v) => zText(v <= 0 ? 0 : v >= 100 ? Infinity : zOf(v)) }).on("change", apply);
    (tryIt.addBlade({ view: "buttongrid", size: [4, 2], cells: (x: number, y: number) => ({ title: LOADS[y * 4 + x]?.[1] ?? "" }) }) as ButtonGridApi)
      .on("click", (ev) => { const p = LOADS[ev.index[1] * 4 + ev.index[0]]; if (!p) return; ui.zs = p[0] === 0 ? 0 : !isFinite(p[0]) ? 100 : vOf(p[0]); pane.refresh(); apply(); });
    apply();
  }
  if (lab === "length") {
    const tryIt = pane.addFolder({ title: "Try it" }), out = pane.addFolder({ title: "Readouts" });
    ["at 2.4 GHz", "feed R", "gain", "lobes", "strongest"].forEach((k) => { R[k] = ""; out.addBinding(R, k, { readonly: true, interval: 0 }); });
    const apply = () => {
      const L = ui.L; sc.setArm(steadyDriver(0, 0, 1 / 100, 0.66, L / 2));
      const d = dipoleCalc(L);
      Object.assign(R, { "at 2.4 GHz": `${(12.5 * L).toFixed(L < 0.2 ? 2 : 1)} cm long`, "feed R": !isFinite(d.rFeed) || d.rFeed > 2000 ? "over 2 kΩ" : d.rFeed < 10 ? `${d.rFeed.toFixed(1)} Ω` : `${Math.round(d.rFeed)} Ω`,
        gain: `${d.gainDbi.toFixed(1)} dBi`, lobes: `${d.lobes} (side view)`, strongest: d.peakTiltDeg < 1 ? "the horizon" : `${Math.round(d.peakTiltDeg)}° off horizon` });
      out.refresh();
    };
    tryIt.addBinding(ui, "L", { label: "length (λ)", min: 0.1, max: 2, step: 0.01 }).on("change", apply);
    (tryIt.addBlade({ view: "buttongrid", size: [5, 1], cells: (x: number) => ({ title: LENGTHS[x][1] }) }) as ButtonGridApi).on("click", (ev) => { ui.L = LENGTHS[ev.index[0]][0]; pane.refresh(); apply(); });
    apply();
  }
  viewFolder(pane, sc, lens).addBinding(ui, "speed", { label: "speed", min: 0.1, max: 2, step: 0.05, format: (v) => `${v.toFixed(2)}×` });
  // the 2D standing-wave graph, in graph colours that are not the field colours
  const plot = fig.querySelector<HTMLCanvasElement>(".rc-ray");
  const gcol = (n: string, a?: number) => (n === "--b-ctl" ? hexA(GRAPH.a, a) : n === "--b-obs" ? hexA(GRAPH.b, a) : col(n, a));
  let t = 0;
  const frame = (dt: number) => { t += (dt * ui.speed) / 3; sc.render(t); if (plot) { if (lab === "length") drawPolar(plot, gcol, ui.L, false); else drawLine(plot, gcol, m.gamma, m.phase, 0.9 / 0.66, Math.PI * 2 * t, "stand"); } };
  const onResize = () => sc.resize(); addEventListener("resize", onResize);
  const end = () => { pane.dispose(); sc.destroy(); removeEventListener("resize", onResize); };
  if (still.matches) { frame(0.75); return end; }
  const stop = loop((dt) => { if (onScreen(fig)) frame(Math.min(dt, 0.1)); }); // figures off screen pause: each one computes its fields every frame
  return () => { stop(); end(); };
}
export const onScreen = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
const hexA = (h: string, a = 1) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
