// One notebook entry: title, animation with its equation sliders, then the entry's sections and an inspector.
import { marked } from "marked";
import { shortMonopole } from "../antenna";
import { rubberDuck } from "../animations/rubber-duck";
import type { Animation, Params } from "../animations/common";
import { vault } from "../notebook";
import { linkify, type Entry } from "../vault";
import { el, esc, fmtHz, loop, still } from "./format";

const ANIMATIONS: Record<string, (c: HTMLCanvasElement, p: () => Params) => Animation> = { "rubber-duck": rubberDuck };
const ORDER = ["Explanation", "Equation", "Real-world values"];
const md = (text: string) => marked.parse(linkify(text, vault), { async: false }) as string;

export function entryView(main: HTMLElement, insp: HTMLElement, e: Entry): () => void {
  const sections = Object.keys(e.sections).filter((h) => h);
  const ordered = [...ORDER.filter((h) => sections.includes(h)), ...sections.filter((h) => !ORDER.includes(h) && h !== "My notes"), ...(sections.includes("My notes") ? ["My notes"] : [])].filter((h) => e.sections[h].trim());
  const intro = e.sections[""] ?? "";
  const lede = String(e.meta.summary ?? "");
  const page = el("div", "page");
  page.innerHTML = `<h1>${esc(e.title)}</h1>${lede ? `<p class="lede">${esc(lede)}</p>` : ""}${intro ? `<div class="md lede">${md(intro)}</div>` : ""}`;
  main.replaceChildren(page);
  let stop = () => {};

  const make = ANIMATIONS[String(e.meta.animation)];
  if (make && e.meta.equation === "short-monopole") stop = stage(page, make);

  for (const h of ordered) {
    const s = el("section", `part${h === "My notes" ? " notes" : ""}`);
    s.id = `s-${h.toLowerCase().replace(/\W+/g, "-")}`;
    s.innerHTML = `<h2>${esc(h)}</h2><div class="md">${md(e.sections[h])}</div>`;
    page.append(s);
  }

  const range = Array.isArray(e.meta.range) ? (e.meta.range as number[]) : null;
  const back = vault.backlinks(e.id), links = e.links.map((l) => vault.resolve(l)).filter((t): t is Entry => !!t);
  const listed = (title: string, list: Entry[]) => (list.length ? `<h3>${title}</h3><div class="card2 l">${list.map((t) => `<a href="#${esc(t.id)}">${esc(t.title)}</a>`).join("")}</div>` : "");
  insp.innerHTML = `<h3>Outline</h3><div class="card2 l">${ordered.map((h) => `<a href="#${esc(e.id)}" data-to="s-${h.toLowerCase().replace(/\W+/g, "-")}">${esc(h)}</a>`).join("")}</div>${range ? `
    <h3>Range</h3><div class="card2">${fmtHz(range[0])} to ${fmtHz(range[1])}</div>` : ""}${listed("Links", links)}${listed("Linked from", back)}`;
  insp.querySelectorAll<HTMLAnchorElement>("[data-to]").forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); document.getElementById(a.dataset.to!)?.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" }); }));
  return () => stop();
}

/** Animation with its equation panel (short monopole sliders). */
function stage(page: HTMLElement, make: (c: HTMLCanvasElement, p: () => Params) => Animation): () => void {
  const box = el("div", "stage");
  box.innerHTML = `<div><div class="fig anim"><canvas aria-label="Animation of the antenna and its field"></canvas></div>
    <div class="views" role="tablist" aria-label="Animation views"></div>
    <div class="tb"><button class="btn" data-a="play" aria-pressed="false">Pause</button><button class="btn" data-a="speed">Speed: slow</button><button class="btn" data-a="cam">Camera: perspective</button></div></div>
    <div class="ctl"><div class="eq">R<sub>rad</sub> ≈ 40π² (h / λ)²<br>η = R<sub>rad</sub> / (R<sub>rad</sub> + R<sub>loss</sub>)</div>
    ${slider("mhz", "Frequency", 30, 520, 1, 146)}${slider("h", "Antenna length h", 40, 600, 1, 100)}${slider("loss", "Loss resistance (coil, handheld)", 0, 100, 1, 20)}
    <div class="dir" hidden>${slider("theta", "Ray direction, from the antenna axis", 0, 180, 1, 90)}</div>
    <div class="res"><div>λ<b data-o="lam"></b></div><div>h / λ<b data-o="r"></b></div><div>Radiation resistance<b data-o="rr"></b></div><div data-o="effbox">Efficiency<b data-o="eff"></b></div></div>
    <p class="cap" data-o="warn" hidden>h is over a tenth of a wavelength: the short-antenna formula is only rough here.</p></div>`;
  page.append(box);
  const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const val = (id: string) => Number(q<HTMLInputElement>(`#in-${id}`).value);
  const params = (): Params => ({ mhz: val("mhz"), heightM: val("h") / 1000, lossOhm: val("loss") / 10, thetaDeg: val("theta") });
  const anim = make(q<HTMLCanvasElement>("canvas"), params);
  let view = 0, playing = !still.matches, speed = 0.5, persp = true;
  const out = (k: string, v: string) => (q(`[data-o="${k}"]`).textContent = v);
  const ui = () => {
    const p = params(), r = shortMonopole(p.mhz, p.heightM, p.lossOhm);
    q("#o-mhz").textContent = `${p.mhz} MHz`; q("#o-h").textContent = `${Math.round(p.heightM * 100)} cm`; q("#o-loss").textContent = `${p.lossOhm.toFixed(1)} Ω`; q("#o-theta").textContent = `${p.thetaDeg}°`;
    out("lam", `${r.lam.toFixed(2)} m`); out("r", r.hOverLam.toFixed(3)); out("rr", `${r.rrad.toFixed(2)} Ω`);
    out("eff", `${(100 * r.eta).toFixed(0)}% (${r.effDb.toFixed(1)} dB)`); q('[data-o="effbox"]').className = r.eta < 0.5 ? "bad" : "";
    q('[data-o="warn"]').hidden = r.valid;
    if (!playing) anim.render();
  };
  const tabs = q(".views");
  anim.views.forEach((name, i) => { const b = el("button", "btn", esc(name)); b.setAttribute("role", "tab"); b.onclick = () => setView(i); tabs.append(b); });
  const cam = q<HTMLButtonElement>('[data-a="cam"]');
  function setView(i: number) {
    view = i; anim.setView(i);
    tabs.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", String(j === i)));
    q(".dir").hidden = !anim.directionViews.includes(i);
    cam.hidden = !anim.cameraViews.includes(i);
  }
  box.querySelectorAll("input").forEach((i) => i.addEventListener("input", ui));
  q<HTMLButtonElement>('[data-a="play"]').onclick = (ev) => { playing = !playing; const b = ev.currentTarget as HTMLButtonElement; b.textContent = playing ? "Pause" : "Play"; b.setAttribute("aria-pressed", String(!playing)); };
  q<HTMLButtonElement>('[data-a="speed"]').onclick = (ev) => { speed = speed === 0.5 ? 1 : speed === 1 ? 2 : 0.5; (ev.currentTarget as HTMLElement).textContent = `Speed: ${speed === 0.5 ? "slow" : speed === 1 ? "normal" : "fast"}`; };
  cam.onclick = () => { persp = !persp; anim.setPerspective(persp); cam.textContent = `Camera: ${persp ? "perspective" : "side"}`; };
  const fig = q(".fig"), ro = new ResizeObserver(() => anim.resize()); ro.observe(fig);
  setView(0); ui();
  const stop = loop((dt) => (playing ? anim.tick(dt * speed) : undefined));
  return () => { stop(); ro.disconnect(); };
}

const slider = (id: string, label: string, min: number, max: number, step: number, value: number) =>
  `<div><label for="in-${id}">${label} <span id="o-${id}"></span></label><input id="in-${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
