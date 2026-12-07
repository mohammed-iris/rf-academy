import "./style.css";
import { LESSONS, type Control, type Values, type View } from "./lessons";
import { antennaPage } from "./antenna";
import { constellation, scene, scope, spectrum } from "./draw";

const app = document.querySelector<HTMLElement>("#app")!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
let kind = "wifi", values: Values = {}, view: View, ctx: CanvasRenderingContext2D[] = [];

function canvas(parent: HTMLElement, w: number, h: number, caption: string) {
  const box = el("div"); const c = el("canvas"); c.width = w; c.height = h; c.setAttribute("aria-label", caption);
  box.append(el("div", "cap", caption), c); parent.append(box); return c.getContext("2d")!;
}

function update() {
  const L = LESSONS[kind];
  view = L.run(values);
  document.querySelector(".stats")!.replaceChildren(...view.stats.map((s) => { const d = el("div", `stat ${s.state ?? ""}`, s.label); d.append(el("b", "", s.value)); return d; }));
  for (const c of L.controls) {
    document.querySelector<HTMLInputElement>(`#c-${c.id}`)!.value = String(values[c.id]);
    document.querySelector(`#o-${c.id}`)!.textContent = `${values[c.id]} ${c.unit ?? ""}`;
  }
}

function control(c: Control) {
  const box = el("div", "ctl"), label = el("label", "", c.label), out = el("span"); out.id = `o-${c.id}`; label.htmlFor = `c-${c.id}`; label.append(out);
  let input: HTMLInputElement | HTMLSelectElement;
  if (c.options) { input = el("select"); for (const o of c.options) input.append(new Option(String(o), String(o))); }
  else { input = el("input"); input.type = "range"; input.min = String(c.min); input.max = String(c.max); input.step = String(c.step ?? 1); }
  input.id = `c-${c.id}`;
  input.addEventListener("input", () => { const first = c.options?.[0]; values[c.id] = typeof first === "string" ? input.value : Number(input.value); update(); });
  box.append(label, input);
  if (c.low || c.high) box.append(el("small", "", `${c.low ? `Low: ${c.low}. ` : ""}${c.high ? `High: ${c.high}.` : ""}`));
  return box;
}

function show() {
  const name = location.hash.slice(1);
  kind = name in LESSONS || name === "antennas" ? name : "wifi";
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === `#${kind}`));
  if (kind === "antennas") return antennaPage(app);
  const L = LESSONS[kind];
  values = { ...L.start };
  app.replaceChildren(el("h1", "", L.title), el("p", "sub", L.sub));
  const row = el("div", "row"), note = el("div", "note", "Pick a scenario, then change one value at a time.");
  for (const [name, text, set] of L.scenarios) { const b = el("button", "", name); b.onclick = () => { values = { ...L.start, ...set }; note.textContent = text; row.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); update(); }; row.append(b); }
  app.append(el("h2", "", "Scenarios"), row, note);
  ctx = [canvas(app, 1060, 220, "Link animation")];
  const grid = el("div", "grid"); grid.style.marginTop = "12px"; grid.append(...L.controls.map(control));
  app.append(el("div", "stats"), grid);
  const scopes = el("div", "grid"); app.append(scopes);
  ctx.push(canvas(scopes, 420, 260, "Oscilloscope (carrier slowed down, height is illustrative)"), canvas(scopes, 420, 260, kind === "satellite" ? "Spectrum analyser (levels relative to noise)" : "Spectrum analyser (receiver input)"), canvas(scopes, 300, 300, "Constellation"));
  const table = el("table"), head = table.insertRow();
  for (const h of ["Term", "Meaning", "Low value", "High value"]) head.append(el("th", "", h));
  for (const t of L.terms) { const r = table.insertRow(); for (const cell of t) r.insertCell().textContent = cell; }
  const wrap = el("div", "tbl"); wrap.append(table);
  const list = el("ul"); list.append(...L.practices.map((p) => el("li", "", p)));
  if (L.changes) {
    const t = el("table"), th = t.insertRow();
    for (const h of ["Change", "Spectrum analyser", "Scope and constellation"]) th.append(el("th", "", h));
    for (const c of L.changes) { const r = t.insertRow(); for (const cell of c) r.insertCell().textContent = cell; }
    const box = el("div", "tbl"); box.append(t);
    app.append(el("h2", "", "What changes when you change a value"), box);
  }
  app.append(el("h2", "", "Definitions"), wrap, el("h2", "", "Best practices"), list, el("p", "cap", "Simplified teaching model with typical values. Use vendor data, local regulations and planning tools for real designs."));
  update();
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
let last = 0;
function frame(ms: number) {
  if (kind !== "antennas" && ms - last > (still.matches ? 600 : 50)) {
    last = ms; const t = still.matches ? 0 : ms / 1000;
    scene(ctx[0], kind, values, view, t); scope(ctx[1], view, t); spectrum(ctx[2], view); constellation(ctx[3], view);
  }
  requestAnimationFrame(frame);
}
addEventListener("hashchange", show);
show();
requestAnimationFrame(frame);
