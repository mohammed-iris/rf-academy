// Prototype page for the core scene: one world, seen through each chapter's lens, with the one legend.
import { Pane } from "tweakpane";
import * as Essentials from "@tweakpane/plugin-essentials";
import type { RadioGridApi } from "@tweakpane/plugin-essentials";
import { LENSES, legendHTML, world, type Layers, type Lens } from "../core/world";
import { el, loop, still } from "./format";

export function coreView(main: HTMLElement): () => void {
  const page = el("div", "rc-page rc-chapter");
  page.innerHTML = `<div class="rc-k hot">Prototype · for review</div><h1 class="rc-title">One world, many lenses</h1>
    <p class="rc-lede">The core scene every chapter, the bench and the Atlas would share: a radio, a cable and a half-wave dipole, with every field computed from the antenna's current. Pick a lens to see how each chapter would look at it.</p>
    <figure class="rc-fig rc-labfig rc-switch"><div class="rc-labbody"><div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of a cable and a half-wave dipole with its electric and magnetic fields and power flow. Drag to turn, scroll to zoom."></div></div>
      <div class="rc-side"><div class="rc-now">${legendHTML()}</div><div class="rc-pane"></div></div></div>
      <div class="rc-try"><p class="rc-real">Model: a half-wave dipole carrying its steady standing-wave current, I = sin(k(h − |y|)) cos ωt. The electric field lines are contours of the flux function ψ and the magnetic field is B_φ, both computed with the light-speed delay from that current (src/fieldlines.ts, tested against Ampère's law and outward power flow). Power is S = E × H. The cable is matched, so it carries a pure travelling wave. Time is slowed: one cycle takes about 9 s here, 0.42 ns at 2.4 GHz. Electron motion is magnified.</p></div></figure>`;
  main.replaceChildren(page); main.scrollTop = 0;
  const host = page.querySelector<HTMLElement>(".rc-gl")!;
  let w: ReturnType<typeof world>;
  try { w = world(host); } catch { host.innerHTML = '<p class="rc-real" style="padding:20px">This view needs WebGL, which this browser has turned off.</p>'; return () => {}; }
  const pane = new Pane({ container: page.querySelector<HTMLElement>(".rc-pane")! }); pane.registerPlugin(Essentials);
  const lensF = pane.addFolder({ title: "Lens" });
  (lensF.addBlade({ view: "radiogrid", groupName: "core-lens", size: [1, LENSES.length], value: "antenna", cells: (_x: number, y: number) => ({ title: `${LENSES[y].label} · ${LENSES[y].where}`, value: LENSES[y].id }) }) as RadioGridApi<Lens>)
    .on("change", (ev) => { w.setLens(ev.value); Object.assign(ui, w.layers); pane.refresh(); });
  const ui: Layers & { speed: number } = { ...w.layers, speed: 0.33 };
  const lay = pane.addFolder({ title: "Show" });
  const names: Record<keyof Layers, string> = { e: "electric field E", h: "magnetic field H", s: "power flow S", glow: "average power", charge: "charge + −", electrons: "electrons", cable: "cable", space: "fields in space", pattern: "radiation pattern" };
  (Object.keys(names) as (keyof Layers)[]).forEach((k) => lay.addBinding(ui, k, { label: names[k] }).on("change", (ev) => w.setLayer(k, ev.value)));
  lay.addBinding(ui, "speed", { label: "speed", min: 0.05, max: 1, step: 0.01 });
  const onResize = () => w.resize(); addEventListener("resize", onResize);
  const end = () => { pane.dispose(); w.destroy(); removeEventListener("resize", onResize); };
  if (still.matches) { w.step(1.2, 1); return end; }
  const stop = loop((dt) => w.step(Math.min(dt, 0.1), ui.speed));
  return () => { stop(); end(); };
}
