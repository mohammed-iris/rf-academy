// The original interactive lessons (Wi-Fi, microwave, satellite), mounted inside the notebook shell.
import { LESSONS, type Control, type Values, type View } from "../lessons";
import { constellation, scene, scope, spectrum } from "../draw";
import { el, loop, still } from "./format";

export function lessonView(main: HTMLElement, insp: HTMLElement, kind: string): () => void {
  const L = LESSONS[kind];
  const app = el("div", "page lesson");
  main.replaceChildren(app);
  let values: Values = { ...L.start }, view: View;
  const ctx: CanvasRenderingContext2D[] = [];
  const t = (tag: keyof HTMLElementTagNameMap, cls = "", text = "") => { const e = el(tag, cls); e.textContent = text; return e; };
  const canvas = (parent: HTMLElement, w: number, h: number, caption: string) => {
    const box = el("div"), c = el("canvas"); c.width = w; c.height = h; c.setAttribute("aria-label", caption);
    box.append(t("div", "cap", caption), c); parent.append(box); return c.getContext("2d")!;
  };
  const update = () => {
    view = L.run(values);
    app.querySelector(".stats")!.replaceChildren(...view.stats.map((s) => { const d = t("div", `stat ${s.state ?? ""}`, s.label); d.append(t("b", "", s.value)); return d; }));
    for (const c of L.controls) {
      app.querySelector<HTMLInputElement>(`#c-${c.id}`)!.value = String(values[c.id]);
      app.querySelector(`#o-${c.id}`)!.textContent = `${values[c.id]} ${c.unit ?? ""}`;
    }
  };
  const control = (c: Control) => {
    const box = t("div", "ctl"), label = t("label", "", c.label), out = t("span"); out.id = `o-${c.id}`; (label as HTMLLabelElement).htmlFor = `c-${c.id}`; label.append(out);
    let input: HTMLInputElement | HTMLSelectElement;
    if (c.options) { input = el("select"); for (const o of c.options) input.append(new Option(String(o), String(o))); }
    else { input = el("input"); input.type = "range"; input.min = String(c.min); input.max = String(c.max); input.step = String(c.step ?? 1); }
    input.id = `c-${c.id}`;
    input.addEventListener("input", () => { const first = c.options?.[0]; values[c.id] = typeof first === "string" ? input.value : Number(input.value); update(); });
    box.append(label, input);
    if (c.low || c.high) box.append(t("small", "", `${c.low ? `Low: ${c.low}. ` : ""}${c.high ? `High: ${c.high}.` : ""}`));
    return box;
  };
  app.append(t("h1", "", L.title), t("p", "lede", L.sub));
  const row = t("div", "row"), note = t("div", "note", "Pick a scenario, then change one value at a time.");
  for (const [name, text, set] of L.scenarios) {
    const b = t("button", "btn", name);
    b.onclick = () => { values = { ...L.start, ...set }; note.textContent = text; row.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); update(); };
    row.append(b);
  }
  app.append(t("h2", "", "Scenarios"), row, note);
  ctx.push(canvas(app, 1060, 220, "Link animation"));
  const grid = t("div", "grid"); grid.style.marginTop = "12px"; grid.append(...L.controls.map(control));
  app.append(t("div", "stats"), grid);
  const scopes = t("div", "grid"); app.append(scopes);
  ctx.push(canvas(scopes, 420, 260, "Oscilloscope (carrier slowed down, height is illustrative)"), canvas(scopes, 420, 260, kind === "satellite" ? "Spectrum analyser (levels relative to noise)" : "Spectrum analyser (receiver input)"), canvas(scopes, 300, 300, "Constellation"));
  const table = el("table"), head = table.insertRow();
  for (const h of ["Term", "Meaning", "Low value", "High value"]) head.append(t("th", "", h));
  for (const term of L.terms) { const r = table.insertRow(); for (const cell of term) r.insertCell().textContent = cell; }
  const wrap = t("div", "tbl"); wrap.append(table);
  const list = el("ul"); list.append(...L.practices.map((p) => t("li", "", p)));
  if (L.changes) {
    const ct = el("table"), ch = ct.insertRow();
    for (const h of ["Change", "Spectrum analyser", "Scope and constellation"]) ch.append(t("th", "", h));
    for (const c of L.changes) { const r = ct.insertRow(); for (const cell of c) r.insertCell().textContent = cell; }
    const box = t("div", "tbl"); box.append(ct);
    app.append(t("h2", "", "What changes when you change a value"), box);
  }
  app.append(t("h2", "", "Definitions"), wrap, t("h2", "", "Best practices"), list, t("p", "cap", "Simplified teaching model with typical values. Use vendor data, local regulations and planning tools for real designs."));
  update();
  insp.innerHTML = `<h3>Lesson</h3><div class="card2"><p>${L.sub}</p></div><h3>Scenarios</h3><div class="card2 l">${L.scenarios.map(([n]) => `<span class="na">${n}</span>`).join("")}</div><p class="cap">Interactive lesson from the first version of RF Academy. It becomes a notebook entry later.</p>`;
  let acc = 0, time = 0;
  return loop((dt) => {
    acc += dt; time += still.matches ? 0 : dt;
    if (acc < (still.matches ? 0.6 : 0.05)) return;
    acc = 0;
    scene(ctx[0], kind, values, view, time); scope(ctx[1], view, time); spectrum(ctx[2], view); constellation(ctx[3], view);
  });
}
