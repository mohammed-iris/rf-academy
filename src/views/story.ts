// Radio home, story index and story chapters. Words live in notebook/story/*.md; this file only lays them out.
import { marked } from "marked";
import { electron, type Motion } from "../animations/electron";
import { dipole3d, PALETTES, type Focus, type Palette } from "../animations/dipole3d";
import { colour } from "../animations/common";
import { vault } from "../notebook";
import { linkify, type Entry } from "../vault";
import { el, esc, loop, still } from "./format";
import { markSeen, seen } from "../tour";

const md = (text: string) => marked.parse(linkify(text ?? "", vault), { async: false }) as string;
export const chapters = () => vault.entries.filter((e) => e.meta.level === "story").sort((a, b) => Number(a.meta.chapter) - Number(b.meta.chapter));
const plain = (s: string) => (s ?? "").trim().replace(/\s+/g, " ");

/** Section home: the opening question and three doors. */
export function homeView(main: HTMLElement): () => void {
  const ch = chapters(), page = el("div", "rc-page rc-home");
  page.innerHTML = `
  <section class="rc-hero">
    <svg class="rc-ripples" viewBox="0 0 400 400" aria-hidden="true">${[40, 80, 125, 175].map((r, i) => `<circle cx="200" cy="200" r="${r}" style="animation-delay:${-i * 0.8}s"/>`).join("")}</svg>
    <div class="rc-k hot">Radio communication</div>
    <h1 class="rc-q">Right now, your phone is talking to a tower you cannot see. Through walls. At the speed of light.</h1>
    <p class="rc-how">How?</p>
    <div class="rc-cta"><a class="rc-btn hot" href="#story/1">Begin the story</a><a class="rc-btn" href="#bench/tour">Take the 2-minute tour</a><a class="rc-btn" href="#bench">Open the bench</a></div>
    <p class="rc-hint">New to radio? Start with the story, or let the tour show you the bench. Use <b>Beginner</b> in the top bar for plain names.</p>
  </section>
  <section class="rc-doors">
    <a class="rc-door" href="#story"><span class="rc-k">Story</span><b>From one electron to a radio link</b><span>${ch.length} chapters, each starting from a question. Every idea is built from the one before.</span></a>
    <a class="rc-door" href="#spectrum"><span class="rc-k">Atlas</span><b>The radio spectrum, zoomable</b><span>Bands, services, hardware and concepts, each with notes, real values and references.</span></a>
    <a class="rc-door" href="#bench"><span class="rc-k">Bench</span><b>Build a link and test it</b><span>Signal, feed line, antenna and path. Start from Wi-Fi, FM radio or AM and change anything.</span></a>
  </section>
  <section class="rc-road"><div><span class="rc-k">Roadmap</span><b>RF engineer, step by step</b><span>Ten modules from decibels to radar, with progress saved in your browser.</span></div><a class="rc-btn" href="./mockups/roadmap.html">Open roadmap</a></section>`;
  main.replaceChildren(page);
  return () => {};
}

/** All chapters, in order. */
export function storyIndex(main: HTMLElement): () => void {
  const page = el("div", "rc-page rc-index");
  page.innerHTML = `<div class="rc-k hot">Story</div><h1 class="rc-title">From one electron to a radio link</h1>
    <p class="rc-lede">A guided path from first principles. Each chapter starts with a question and adds one idea.</p>
    <ol class="rc-chapters">${chapters().map((e) => { const ready = e.meta.status !== "planned";
      return `<li><a href="#story/${e.meta.chapter}" class="${ready ? "" : "planned"}"><span class="rc-num">${e.meta.chapter}</span><span><b>${esc(e.title)}</b><span>${esc(plain(e.sections.Question))}</span></span><small>${ready ? "Read" : "Coming soon"}</small></a></li>`; }).join("")}</ol>`;
  main.replaceChildren(page);
  return () => {};
}

/** One chapter: question, narration, animation with one "try this" control, takeaway, notes and the way on. */
export function chapterView(main: HTMLElement, n: number): () => void {
  const all = chapters(), e = all.find((x) => Number(x.meta.chapter) === n);
  if (!e) return storyIndex(main);
  const next = all.find((x) => Number(x.meta.chapter) === n + 1), S = e.sections;
  const progress = `<div class="rc-progress" aria-label="Chapter ${n} of ${all.length}">${all.map((x) => `<a href="#story/${x.meta.chapter}" class="${Number(x.meta.chapter) === n ? "now" : Number(x.meta.chapter) < n ? "done" : ""}" aria-label="Chapter ${x.meta.chapter}"></a>`).join("")}</div>`;
  const page = el("article", "rc-page rc-chapter");
  const planned = e.meta.status === "planned";
  page.innerHTML = `${progress}
    <div class="rc-k hot">Chapter ${n} · ${esc(e.title)}</div>
    <h1 class="rc-q">${esc(plain(S.Question))}</h1>
    ${planned ? `<p class="rc-lede">This chapter is still being written. Until then, explore it here:</p><p><a class="rc-btn hot" href="${esc(String(e.meta.see ?? "#bench"))}">Explore now</a></p>` : `
    <div class="rc-grid"><div class="rc-nar">${md(S.Opening)}</div>${notes(e, "The number")}</div>
    ${e.meta.animation === "electron" ? electronFigure() : e.meta.animation === "dipole3d" ? dipoleFigure(String(e.meta.camera ?? "antenna")) : `<a class="rc-soon" href="${esc(String(e.meta.see ?? "#bench"))}"><span class="rc-k">Animation in progress</span><b>See it now in the bench →</b></a>`}
    ${S["Turning point"] ? `<section class="rc-turn"><span class="rc-k hot">Turning point</span>${md(S["Turning point"])}</section>` : ""}
    <div class="rc-grid"><div class="rc-nar">${md(S.After)}<div class="rc-take"><span class="rc-k hot">Takeaway</span>${md(S.Takeaway)}</div></div>
      <aside class="rc-notes">${e.links.length ? `<span class="rc-k">Go deeper</span>` : ""}<div class="rc-chips">${e.links.map((l) => { const t = vault.resolve(l); return t ? `<a class="chip" href="#${esc(t.id)}">${esc(t.title)}</a>` : `<span class="chip na" title="Atlas entry not written yet">${esc(l.replace(/\[\[|\]\]/g, ""))}</span>`; }).join("")}</div>
      ${S.References ? `<span class="rc-k">References</span><div class="rc-refs">${md(S.References)}</div>` : ""}</aside></div>`}
    <nav class="rc-next">${next ? `<a href="#story/${n + 1}"><span class="rc-k">Next · Chapter ${n + 1}</span><b>${esc(next.title)}</b></a>` : `<a href="#bench"><span class="rc-k">The end of the story</span><b>Open the bench</b></a>`}
      <a href="#story" class="rc-all"><span class="rc-k">Story</span><b>All chapters</b></a></nav>`;
  main.replaceChildren(page);
  main.scrollTop = 0;
  if (planned) return () => {};
  if (e.meta.animation === "electron") return mountElectron(page);
  if (e.meta.animation === "dipole3d") return mountDipole(page, String(e.meta.camera ?? "antenna") as Focus);
  return () => {};
}

function notes(e: Entry, key: string) {
  return e.sections[key] ? `<aside class="rc-notes"><span class="rc-k">${esc(key)}</span><div class="rc-num-note">${md(e.sections[key])}</div></aside>` : "<aside></aside>";
}

function electronFigure() {
  return `<figure class="rc-fig"><div class="rc-stage"><canvas aria-label="Perspective view of one electron and its field lines. Drag to turn."></canvas>
    <div class="rc-cap"><span class="hot">electric field lines</span> · <span class="obs">magnetic field rings</span> · a change of motion sends a ripple of both outward at c</div></div>
    <div class="rc-try"><span class="rc-k hot">Try this</span>
      <button class="rc-btn" data-m="shake" aria-pressed="true">One sharp shake</button><button class="rc-btn" data-m="glide">Steady glide</button><button class="rc-btn" data-m="wiggle">Keep shaking</button>
      <label class="rc-rate">Shake rate <input type="range" min="0.2" max="1.5" step="0.05" value="0.6"><output>0.60 per second</output></label>
      <button class="rc-btn" data-v="mag" aria-pressed="true">Magnetic field</button><button class="rc-btn" data-v="plane" aria-pressed="true">One slice only</button><button class="rc-btn" data-v="side" aria-pressed="false">Side view</button>
      <p class="rc-real">Slowed down. Your 2.4 GHz Wi-Fi antenna does this 2.4 billion times a second; an FM station at 100 MHz, 100 million times.</p></div></figure>`;
}

function mountElectron(page: HTMLElement) {
  const cv = page.querySelector<HTMLCanvasElement>(".rc-stage canvas")!, anim = electron(cv, colour(cv));
  const first = page.querySelector<HTMLButtonElement>('[data-m="shake"]')!;
  if (!seen("story-try")) { first.classList.add("rc-pulse"); first.insertAdjacentHTML("afterend", '<span class="rc-tip">Start here</span>'); }
  page.querySelectorAll<HTMLButtonElement>(".rc-try button").forEach((b) => b.addEventListener("click", () => { markSeen("story-try"); first.classList.remove("rc-pulse"); page.querySelector(".rc-tip")?.remove(); }));
  const rate = page.querySelector<HTMLInputElement>(".rc-rate input")!, out = page.querySelector<HTMLOutputElement>(".rc-rate output")!;
  page.querySelectorAll<HTMLButtonElement>("[data-m]").forEach((b) => b.addEventListener("click", () => {
    anim.set(b.dataset.m as Motion); page.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  rate.addEventListener("input", () => { anim.setRate(Number(rate.value)); anim.set("wiggle"); out.textContent = `${Number(rate.value).toFixed(2)} per second`;
    page.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", String((x as HTMLElement).dataset.m === "wiggle"))); });
  page.querySelectorAll<HTMLButtonElement>("[data-v]").forEach((b) => b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on));
    if (b.dataset.v === "plane") anim.setPlane(on); else if (b.dataset.v === "mag") anim.setMag(on); else anim.side(on);
  }));
  if (still.matches) { anim.tick(1.3, false); return () => anim.destroy(); }
  const stop = loop((dt) => anim.tick(dt, true));
  return () => { stop(); anim.destroy(); };
}

function dipoleFigure(cam: string) {
  const views: [Focus, string][] = [["cable", "Inside the cable"], ["antenna", "The antenna"], ["space", "The space around it"]];
  return `<figure class="rc-fig"><div class="rc-stage rc-3d"><div class="rc-gl" aria-label="3D view of a coax cable feeding a half-wave dipole, its electrons, and the wave leaving it. Drag to turn, scroll to zoom."></div>
    <div class="rc-cap"><span class="d3e">■ electric field</span> (and positive charge) · <span class="d3h">■ magnetic field</span> (and crowded electrons) · dots: electrons</div>
    <canvas class="rc-ray" aria-hidden="true"></canvas></div>
    <div class="rc-try"><span class="rc-k hot">Look</span>${views.map(([k, t]) => `<button class="rc-btn" data-cam="${k}" aria-pressed="${k === cam}">${t}</button>`).join("")}
      <span class="rc-k" style="margin-left:8px">Show</span>${([["electrons", "Electrons"], ["cable", "Cable fields"], ["shells", "Wave"], ["cut", "Cut away"]] as const).map(([k, t]) => `<button class="rc-btn" data-show="${k}" aria-pressed="true">${t}</button>`).join("")}
      <span class="rc-k" style="margin-left:8px">Colours</span>${Object.entries(PALETTES).map(([k, p]) => `<button class="rc-btn" data-pal="${k}">${p.label}</button>`).join("")}
      <p class="rc-real">One cycle here takes 3 seconds; at 2.4 GHz it takes 0.42 ns, so time is slowed about 7 billion times. The electrons' motion is magnified several trillion times: in a real Wi-Fi antenna each moves less than an atom's width. Near the antenna the real field is more tangled than the spheres show; from about a wavelength out it settles into them.</p></div></figure>`;
}

function mountDipole(page: HTMLElement, cam: Focus) {
  const host = page.querySelector<HTMLElement>(".rc-gl")!, col = colour(host);
  const hex = (n: string) => { const m = col(n).match(/[\d.]+/g)!.map(Number); return `#${m.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`; };
  let sc: ReturnType<typeof dipole3d>;
  try { sc = dipole3d(host, { e: hex("--b-ctl"), h: hex("--b-obs"), ink: hex("--ink"), bg: hex("--bg"), mut: hex("--mut") }); }
  catch { host.innerHTML = '<p class="rc-real" style="padding:20px">This view needs WebGL, which this browser has turned off.</p>'; return () => {}; }
  sc.focus(cam);
  let pal: Palette = "ember"; try { const v = localStorage.getItem("rc-palette"); if (v && v in PALETTES) pal = v as Palette; } catch { /* fine */ }
  const setPal = (k: Palette) => { pal = k; sc.setPalette(k); page.querySelectorAll("[data-pal]").forEach((x) => x.setAttribute("aria-pressed", String((x as HTMLElement).dataset.pal === k))); try { localStorage.setItem("rc-palette", k); } catch { /* fine */ } };
  setPal(pal);
  page.querySelectorAll<HTMLButtonElement>("[data-pal]").forEach((b) => b.addEventListener("click", () => setPal(b.dataset.pal as Palette)));
  const ray = page.querySelector<HTMLCanvasElement>(".rc-ray")!, g = ray.getContext("2d")!;
  const drawRay = () => {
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
  page.querySelectorAll<HTMLButtonElement>("[data-show]").forEach((b) => b.addEventListener("click", () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); sc.set(b.dataset.show as "electrons", on); }));
  const onResize = () => sc.resize(); addEventListener("resize", onResize);
  if (still.matches) { sc.step(0.75); drawRay(); return () => { sc.destroy(); removeEventListener("resize", onResize); }; }
  const stop = loop((dt) => { sc.step(dt); drawRay(); });
  return () => { stop(); sc.destroy(); removeEventListener("resize", onResize); };
}
