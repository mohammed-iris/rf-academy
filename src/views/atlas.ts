// Atlas: six tabs over one curated tree. Spectrum and Reference are wired to the fetched records and the link checks;
// Antennas, Radio, Concepts and Hardware list the same tree and say plainly what has no source yet.
// Rule: every sentence shown is a source's own text with its credit line. Where there is none, the page says so.
import { Pane } from "tweakpane";
import { blockTypeOf, BLOCK_TYPES, bindingOf, byId, bands, childrenOf, compsOf, familyOf, FAMILIES, fromHash, needs, node, NODES, part, record, references, referencesFor, SECTION_LABEL, SECTION_ORDER, status, toHash, TREE, usersOf, uses, type RefItem } from "../atlas/data";
import { centre } from "../atlas/spectrum-math";
import { fmtLength, lambdaM, matchFromVswr } from "../atlas/waves";
import type { AtlasNode, Part } from "../curate/types";
import { patternPlot, swrPlot, waveStrip, type Anim } from "./atlas-anim";
import { createRuler, type RulerHandle } from "./atlas-ruler";
import { esc, fmtHz } from "./format";

export const ATLAS_TABS = [["spectrum", "Spectrum"], ["antennas", "Antennas"], ["radio", "Radio"], ["concepts", "Concepts"], ["hardware", "Hardware"], ["reference", "Reference"]] as const;
type Tab = (typeof ATLAS_TABS)[number][0];
const SPEC_TABS = ["Overview", "Services", "Examples", "Vendors", "Modulation", "Challenges", "Compare", "Sources"];
const RADIO_TABS = ["Overview", "Circuit variants", "Sub-components", "Products", "Compare"];

// ---- small renderers shared by every tab ------------------------------------------------------------------------
const paras = (t: string) => t.split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
const credit = (p: Part) => { const a = p.attribution; return `<a href="${esc(a.sourceUrl)}" target="_blank" rel="noopener">${esc(a.author)}, “${esc(a.title)}”</a>${a.revision ? `, revision ${esc(a.revision)}` : ""} · ${esc(a.licence.spdx)} · retrieved ${esc(a.retrieved.slice(0, 10))} · used unchanged`; };
const slot = (title: string, text: string) => `<div class="at-slot"><b>${esc(title)}</b><p>${esc(text)}</p></div>`;
/** The node's own sourced text, or an honest note about why there is none. */
export function sourced(n: AtlasNode): string {
  const p = part(n.id, "summary");
  if (p?.text) return `<div class="at-src">${p.tagline ? `<div class="at-tag">${esc(p.tagline)}</div>` : ""}${paras(p.text)}<div class="at-cred">${credit(p)}</div></div>`;
  const b = bindingOf(n);
  return b ? slot("Not fetched yet", `Bound to the Wikipedia article “${b.ref}”. The curate workflow has not fetched it, so there is no text here yet.`)
    : slot("No source bound yet", `Nothing is bound to ${n.name}. When a source is chosen it appears here, with its credit line.`);
}
const noSource = (kind: string, name: string, hint: string) => slot(`${kind}: no source bound yet`, `${hint} for ${name} will show here when one is chosen. Nothing is written in its place.`);
const dot = (n: AtlasNode) => ({ text: ["t", "Has sourced text"], pending: ["p", "Bound, not fetched yet"], none: ["n", "No source yet"] })[status(n)];
const kindLine = (n: AtlasNode) => `${n.kind}${n.parent && byId.get(n.parent) ? ` · in ${esc(byId.get(n.parent)!.name)}` : ""}`;
const ancestors = (n: AtlasNode): AtlasNode[] => { const out: AtlasNode[] = []; for (let c: AtlasNode | undefined = n; c; c = c.parent ? byId.get(c.parent) : undefined) out.push(c); return out; };

function refCard(r: RefItem): string {
  const l = r.link, c = r.check, access = l.access ? `<span class="at-chip">${l.access === "free" ? "free" : l.access === "paid" ? "paid" : "free account"}</span>` : "";
  if (r.verified) return `<a class="at-ref" href="${esc(c?.finalUrl ?? l.url)}" target="_blank" rel="noopener"><b>${esc(c?.pageTitle ?? l.title)}</b><span>${esc(l.publisher)}</span><span class="at-row">${access}<span class="at-chip">${esc(SECTION_LABEL[l.section] ?? l.section)}</span></span><span class="at-ok">✓ link checked ${esc((c?.checked ?? "").slice(0, 10))}</span></a>`;
  const why = !c ? "Waiting for the link check" : c.status === "blocked" ? "The site refuses automated checks" : c.status === "dead" ? "The check found no page" : "The check failed";
  return `<div class="at-ref pending"><b>${esc(l.title)}</b><span>${esc(l.publisher)}</span><span class="at-wait">${why}. Not linked until a check passes.</span></div>`;
}
const refsFor = (n: AtlasNode, section?: string) => { const ids = new Set(ancestors(n).map((a) => a.id)); return references.filter((r) => (!section || r.link.section === section) && r.link.atlas?.some((a) => ids.has(a))); };
function refBlock(items: RefItem[], empty: string): string {
  if (!items.length) return empty;
  const ok = items.filter((r) => r.verified), wait = items.length - ok.length;
  return `<div class="at-refs">${items.map(refCard).join("")}</div>${wait && !ok.length ? "" : ""}`;
}

export function atlasView(main: HTMLElement, insp: HTMLElement, tab: Tab, selHash?: string): () => void {
  const page = document.createElement("div"); page.className = "at";
  page.innerHTML = `<nav class="at-sub" aria-label="Atlas sections">${ATLAS_TABS.map(([id, label]) => `<a href="#atlas/${id}" class="${id === tab ? "on" : ""}" ${id === tab ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav><div class="at-view"></div>`;
  main.replaceChildren(page); insp.replaceChildren();
  const view = page.querySelector<HTMLElement>(".at-view")!;
  let focus: AtlasNode | null = selHash ? node(fromHash(selHash)) ?? null : null, use: AtlasNode | null = focus?.kind === "use" ? focus : null;
  let ruler: RulerHandle | null = null, anims: Anim[] = [], pane: Pane | null = null, dtab = "Overview", waveAnim: Anim | null = null;
  const stopAnims = () => { anims.forEach((a) => a.stop()); anims = []; pane?.dispose(); pane = null; };
  const setUrl = () => history.replaceState(null, "", `#atlas/${tab}${focus ? "/" + toHash(focus.id) : ""}`);

  // ---- inspector (right column) ------------------------------------------------------------------------------
  function renderInsp(n: AtlasNode | null, withWave: boolean) {
    waveAnim?.stop(); waveAnim = null;
    const t = n ?? byId.get("spectrum")!;
    const range = t.range ? `<dl><dt>Range</dt><dd>${fmtHz(t.range[0])} to ${fmtHz(t.range[1])}</dd><dt>Centre</dt><dd>${fmtHz(centre(t.range[0], t.range[1]))}</dd><dt>Wavelength</dt><dd>${fmtLength(lambdaM(centre(t.range[0], t.range[1])))}</dd></dl>` : "";
    insp.innerHTML = `<h3>Selected</h3><div class="card2"><h4>${esc(t.name)}</h4><div class="at-kind">${kindLine(t)}</div>${range}${withWave && t.range ? `<canvas class="at-wave" data-h="84" aria-label="One wavelength drawn to scale"></canvas><p class="at-capt"></p>` : ""}${t.kind === "band" && t.range ? "<p>ITU band limits. Band plans vary by country.</p>" : t.kind === "use" ? "<p>Typical range. Band plans and power limits vary by country.</p>" : ""}</div>
      <h3>From the source</h3><div class="card2 at-srcbox">${sourced(t)}</div>
      <h3>Calculate</h3><div class="card2"><p>${/wifi|gps|satellite|microwave|mmwave/.test(t.id) ? "Put numbers on a link: power, gains, path loss and margin." : t.range ? "Turn this frequency into a wavelength and antenna lengths." : "Check a feed line or an antenna with a calculator."}</p><a class="btn pri" href="#lab/calc/${/wifi|gps|satellite|microwave|mmwave/.test(t.id) ? "rf-link-budget" : t.range ? "wavelength-frequency" : "vswr-return-loss"}">Open in the Lab</a></div>`;
    const cv = insp.querySelector<HTMLCanvasElement>(".at-wave");
    if (cv && t.range) waveAnim = waveStrip(cv, t, insp.querySelector<HTMLElement>(".at-capt")!);
  }

  // ---- block diagram (Spectrum and Radio) -----------------------------------------------------------------------
  function diagram(): string {
    const m = use ? needs(use.id) : new Map<string, AtlasNode[]>();
    return TREE.chains.map((c) => {
      const arch = use ? (needs(use.id).get(c.id === "tx" ? "system/transmitter" : "system/receiver") ?? []) : [];
      return `<div class="at-chain-h"><h3>${esc(c.name)}</h3>${arch.length ? `<span class="at-arch">${esc(arch.map((a) => a.name).join(", "))}</span>` : ""}</div><div class="at-chain">${c.blocks.map((b, i) => {
        const n = byId.get(b)!, v = m.get(b), ty = BLOCK_TYPES[blockTypeOf(n) ?? "amplifier"];
        return `${i ? '<span class="at-link" aria-hidden="true"></span>' : ""}<button class="at-blk${v ? " lit" : ""}${use && !v ? " dim" : ""}${focus?.id === b ? " sel" : ""}" data-id="${b}" style="--c:${ty.colour}" aria-pressed="${focus?.id === b}"><svg viewBox="0 0 28 20" aria-hidden="true"><path d="${ty.icon}"/></svg><span>${esc(n.name)}</span>${v ? `<small>${esc(v.map((x) => x.name).join(", "))}</small>` : ""}</button>`;
      }).join("")}</div>`;
    }).join("") + `<div class="at-legend">${Object.values(BLOCK_TYPES).map((t) => `<span><i style="background:${t.colour}"></i>${t.label}</span>`).join("")}${use ? `<span class="at-hint">Outlined blocks are used by ${esc(use.name)}; the part it uses is named under each.</span>` : `<span class="at-hint">Pick a service to light up the blocks it uses.</span>`}</div>`;
  }
  const bindDiagram = (root: HTMLElement, after: () => void) => root.querySelectorAll<HTMLButtonElement>(".at-blk").forEach((b) => (b.onclick = () => { focus = byId.get(b.dataset.id!)!; setUrl(); after(); }));

  // ---- tables ------------------------------------------------------------------------------------------------------
  function servicesTable(): string {
    const band = focus ? ancestors(focus).find((a) => a.kind === "band") : undefined, rows = uses.filter((u) => !band || u.parent === band.id);
    return `<table class="at-table"><thead><tr><th>Service</th><th>Family</th><th>Range (typical)</th><th>Band</th><th>Components</th></tr></thead><tbody>${rows.map((u) => `<tr data-id="${u.id}" tabindex="0" class="${use?.id === u.id ? "on" : ""}"><td>${esc(u.name)}</td><td><i class="at-sw" style="background:${familyOf(u).colour}"></i>${esc(familyOf(u).label)}</td><td>${fmtHz(u.range![0])} to ${fmtHz(u.range![1])}</td><td>${esc(byId.get(u.parent!)!.name)}</td><td>${esc(compsOf(u).map((c) => c.name).join(", ") || "none bound yet")}</td></tr>`).join("")}</tbody></table><p class="at-note">${band ? `Showing ${esc(band.name)}. ` : ""}Ranges are typical and vary by country; the first source fetch for a service confirms them.</p>`;
  }
  function compareTable(): string {
    const used = new Set(uses.flatMap((u) => compsOf(u).map((c) => c.parent!))), cols = [...used].map((id) => byId.get(id)!).sort((a, b) => NODES.indexOf(a) - NODES.indexOf(b));
    const band = focus ? ancestors(focus).find((a) => a.kind === "band") : undefined, rows = uses.filter((u) => (u.edges ?? []).length && (!band || u.parent === band.id));
    if (!rows.length) return slot("Nothing to compare here yet", "No service in this band has components bound. Pick another band, or bind components in the tree.");
    return `<p class="at-note">How the radio changes with the use: the component each service needs, block by block. From the tree; each component's own text is on the Radio tab.</p><table class="at-table"><thead><tr><th>Service</th>${cols.map((c) => `<th>${esc(c.name)}</th>`).join("")}</tr></thead><tbody>${rows.map((u) => `<tr data-id="${u.id}" tabindex="0" class="${use?.id === u.id ? "on" : ""}"><td>${esc(u.name)}</td>${cols.map((c) => { const x = compsOf(u).filter((k) => k.parent === c.id); return `<td class="${x.length ? "hit" : ""}">${esc(x.map((k) => k.name).join(", ") || "·")}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function sourcesTable(n: AtlasNode): string {
    const rec = record(n.id);
    if (!rec) return `${sourced(n)}`;
    return `<table class="at-table"><thead><tr><th>Part</th><th>Source</th><th>Licence</th><th>Revision</th><th>Retrieved</th></tr></thead><tbody>${rec.parts.map((p) => `<tr><td>${esc(p.role)}</td><td><a href="${esc(p.attribution.sourceUrl)}" target="_blank" rel="noopener">${esc(p.attribution.author)}: ${esc(p.attribution.title)}</a></td><td><a href="${esc(p.attribution.licence.url)}" target="_blank" rel="noopener">${esc(p.attribution.licence.spdx)}</a></td><td>${esc(p.attribution.revision ?? "")}</td><td>${esc(p.attribution.retrieved.slice(0, 10))}</td></tr>`).join("")}</tbody></table><p class="at-note">Text is shown unchanged and keeps its own licence. Share-alike text (CC BY-SA) stays under that licence.</p>`;
  }
  function variantCards(list: AtlasNode[]): string {
    return `<div class="at-cards">${list.map((c) => { const p = part(c.id, "summary"), by = usersOf(c.id); return `<div class="at-card"><b>${esc(c.name)}</b><div class="at-kind">${esc(c.parent && byId.get(c.parent)?.kind === "block" ? `a kind of ${byId.get(c.parent)!.name.toLowerCase()}` : c.parent ? `architecture of the ${byId.get(c.parent)!.name.toLowerCase()}` : "")}</div>${p?.tagline ? `<div class="at-tag">${esc(p.tagline)}</div>` : ""}<details><summary>${status(c) === "text" ? "Source text" : status(c) === "pending" ? "Not fetched yet" : "No source yet"}</summary>${sourced(c)}</details><div class="at-row">${by.map((u) => `<a class="at-chip" href="#atlas/spectrum/${toHash(u.id)}">${esc(u.name)}</a>`).join("") || '<span class="at-note">No service bound yet</span>'}</div></div>`; }).join("")}</div>`;
  }
  const bindRows = (root: HTMLElement, after: () => void) => root.querySelectorAll<HTMLElement>("tr[data-id]").forEach((r) => { const go = () => { use = byId.get(r.dataset.id!)!; focus = use; ruler?.select(use); setUrl(); after(); }; r.onclick = go; r.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }; });

  // ---- tab bodies shared by Spectrum and Radio ---------------------------------------------------------------------
  function panelHTML(t: string, radio: boolean): string {
    const n = focus ?? byId.get("spectrum")!;
    switch (t) {
      case "Overview": return radio ? ["system/transmitter", "system/receiver"].map((id) => `<h3 class="at-h">${esc(byId.get(id)!.name)}</h3>${sourced(byId.get(id)!)}`).join("") : `${sourced(n)}${use ? `<h3 class="at-h">Components ${esc(use.name)} uses</h3><div class="at-row">${compsOf(use).map((c) => `<span class="at-chip">${esc(c.name)}</span>`).join("") || '<span class="at-note">None bound yet</span>'}</div>` : ""}`;
      case "Services": return servicesTable();
      case "Compare": return compareTable();
      case "Sources": return sourcesTable(n);
      case "Vendors": case "Products": return refBlock(refsFor(n, "vendor"), noSource(t, n.name, "Manufacturer pages (pointers only)"));
      case "Circuit variants": return variantCards(use ? compsOf(use) : NODES.filter((x) => x.kind === "component" && x.parent !== "block/antenna"));
      case "Sub-components": return noSource(t, n.name, "A sourced breakdown into sub-components");
      case "Examples": return noSource(t, n.name, "Worked examples from a textbook or course");
      case "Modulation": return noSource(t, n.name, "The modulation schemes used, from a standard or encyclopedia");
      default: return noSource(t, n.name, "Challenges (interference, propagation, regulation) from a credible source");
    }
  }
  function mountPanel(host: HTMLElement, tabs: string[], radio: boolean) {
    if (!tabs.includes(dtab)) dtab = "Overview";
    host.innerHTML = `<div class="at-dtabs" role="tablist">${tabs.map((t) => `<button role="tab" aria-selected="${t === dtab}" class="${t === dtab ? "on" : ""}">${t}</button>`).join("")}</div><div class="at-panel" role="tabpanel">${panelHTML(dtab, radio)}</div>`;
    host.querySelectorAll<HTMLButtonElement>(".at-dtabs button").forEach((b) => (b.onclick = () => { dtab = b.textContent!; mountPanel(host, tabs, radio); }));
    bindRows(host, () => refreshAll());
  }
  let refreshAll = () => {};

  // ---- Spectrum --------------------------------------------------------------------------------------------------
  function spectrum() {
    view.innerHTML = `<div class="at-rulerhost"></div><section class="at-dia" aria-label="Radio blocks"></section><div class="at-detail"></div>`;
    const host = view.querySelector<HTMLElement>(".at-rulerhost")!, dia = view.querySelector<HTMLElement>(".at-dia")!, det = view.querySelector<HTMLElement>(".at-detail")!;
    refreshAll = () => { dia.innerHTML = diagram(); bindDiagram(dia, refreshAll); mountPanel(det, SPEC_TABS, false); renderInsp(focus, true); };
    ruler = createRuler(host, (n) => { use = n.kind === "use" ? n : null; focus = n; setUrl(); refreshAll(); }, focus?.range ? focus : null);
    refreshAll();
  }

  // ---- Radio -----------------------------------------------------------------------------------------------------
  function radio() {
    const withParts = uses.filter((u) => (u.edges ?? []).length);
    view.innerHTML = `<p class="at-lede">Pick a service to see which parts of a transmitter and receiver change for it.</p><div class="at-picker" role="group" aria-label="Service">${withParts.map((u) => `<button class="${use?.id === u.id ? "on" : ""}" data-id="${u.id}" style="--c:${familyOf(u).colour}">${esc(u.name)}</button>`).join("")}</div><section class="at-dia"></section><div class="at-detail"></div>`;
    const dia = view.querySelector<HTMLElement>(".at-dia")!, det = view.querySelector<HTMLElement>(".at-detail")!;
    refreshAll = () => {
      view.querySelectorAll<HTMLButtonElement>(".at-picker button").forEach((b) => b.classList.toggle("on", b.dataset.id === use?.id));
      dia.innerHTML = diagram(); bindDiagram(dia, refreshAll); mountPanel(det, RADIO_TABS, true); renderInsp(focus, false);
    };
    view.querySelectorAll<HTMLButtonElement>(".at-picker button").forEach((b) => (b.onclick = () => { use = byId.get(b.dataset.id!)!; focus = use; setUrl(); refreshAll(); }));
    refreshAll();
  }

  // ---- list and detail tabs (Antennas, Concepts, Hardware) ------------------------------------------------------------
  function listDetail(groups: { title?: string; nodes: AtlasNode[] }[], pages: string[], body: (n: AtlasNode, page: string, host: HTMLElement) => string, intro = "") {
    const all = groups.flatMap((g) => g.nodes);
    let item = focus && all.includes(focus) ? focus : all[0], pg = pages[0];
    const draw = () => {
      stopAnims(); focus = item; setUrl(); renderInsp(item, false);
      view.innerHTML = `${intro}<div class="at-split"><div class="at-list" role="listbox" aria-label="Items"><div class="at-key"><i class="at-dot t"></i>sourced <i class="at-dot p"></i>not fetched <i class="at-dot n"></i>no source</div>${groups.map((g) => `${g.title ? `<h4>${esc(g.title)}</h4>` : ""}${g.nodes.map((n) => { const d = dot(n); return `<button role="option" aria-selected="${n === item}" data-id="${n.id}" class="${n === item ? "on" : ""}"><i class="at-dot ${d[0]}" title="${d[1]}" role="img" aria-label="${d[1]}"></i>${esc(n.name)}</button>`; }).join("")}`).join("")}</div>
        <div class="at-item"><h2>${esc(item.name)}</h2><div class="at-dtabs" role="tablist">${pages.map((t) => `<button role="tab" aria-selected="${t === pg}" class="${t === pg ? "on" : ""}">${t}</button>`).join("")}</div><div class="at-panel" role="tabpanel"></div></div></div>`;
      const host = view.querySelector<HTMLElement>(".at-panel")!; host.innerHTML = body(item, pg, host);
      view.querySelectorAll<HTMLButtonElement>(".at-list button").forEach((b) => (b.onclick = () => { item = byId.get(b.dataset.id!)!; draw(); }));
      view.querySelectorAll<HTMLButtonElement>(".at-item .at-dtabs button").forEach((b) => (b.onclick = () => { pg = b.textContent!; draw(); }));
      mountAnims(host, item, pg);
    };
    draw();
  }
  let mountAnims = (_h: HTMLElement, _n: AtlasNode, _p: string) => {};

  function antennas() {
    const isPattern = (n: AtlasNode) => n.id === "component/dipole" || n.id === "component/whip";
    mountAnims = (host, n, pg) => { const cv = host.querySelector<HTMLCanvasElement>(".at-pattern"); if (cv && pg === "Beam pattern") anims.push(patternPlot(cv, n.id === "component/whip")); };
    listDetail([{ nodes: [byId.get("block/antenna")!, ...childrenOf("block/antenna")] }], ["Overview", "Terms", "Beam pattern", "Products", "Trade-offs", "Used by"], (n, pg) => {
      switch (pg) {
        case "Overview": return sourced(n);
        case "Terms": return refBlock(refsFor(n, "glossary"), noSource("Plain and technical terms", n.name, "A glossary that pairs everyday wording with the technical term, with definitions"));
        case "Beam pattern": return isPattern(n) ? `<canvas class="at-pattern" data-h="300" aria-label="Radiation pattern, cross-section"></canvas><p class="at-note">Computed, not sourced: E(θ) = cos(π/2·cos θ) / sin θ for a half-wave dipole${n.id === "component/whip" ? "; a quarter-wave monopole over ground has the upper half only" : ""}. Rings are wavefronts leaving the antenna, shaped by the pattern. Tested against the bench's antenna maths.</p>` : slot("No pattern model yet", `${n.name} needs a tested pattern function in src/ before it can be drawn. Dipole and whip are ready.`);
        case "Products": return refBlock(refsFor(n, "vendor"), noSource("Products", n.name, "Manufacturer pages (pointers only)"));
        case "Trade-offs": return noSource("Trade-offs", n.name, "A comparison of gain, bandwidth, size and cost from a credible source");
        default: { const u = n.id === "block/antenna" ? uses.filter((x) => compsOf(x).some((c) => c.parent === "block/antenna")) : usersOf(n.id); return u.length ? `<div class="at-row">${u.map((x) => `<a class="at-chip" href="#atlas/spectrum/${toHash(x.id)}">${esc(x.name)}</a>`).join("")}</div><p class="at-note">From the tree: services bound to this antenna.</p>` : slot("Not bound to a service yet", `No service in the tree uses ${n.name}.`); }
      }
    });
  }
  function concepts() {
    mountAnims = (host, n, pg) => {
      const cv = host.querySelector<HTMLCanvasElement>(".at-swr"), tp = host.querySelector<HTMLElement>(".at-pane"), out = host.querySelector<HTMLElement>(".at-swrout");
      if (!cv || !tp || !out || pg !== "How it affects") return;
      const ui = { vswr: 2 }, show = () => { const m = matchFromVswr(ui.vswr); out.innerHTML = `<dl><dt>|Γ|</dt><dd>${m.gamma.toFixed(3)}</dd><dt>Return loss</dt><dd>${m.gamma > 0 ? m.returnLossDb.toFixed(1) + " dB" : "infinite"}</dd><dt>Mismatch loss</dt><dd>${m.mismatchLossDb.toFixed(2)} dB</dd><dt>Power reflected</dt><dd>${(100 - m.deliveredPct).toFixed(1)} %</dd></dl>`; };
      const a = swrPlot(cv, () => ui.vswr); anims.push(a); pane = new Pane({ container: tp }); pane.addBinding(ui, "vswr", { label: "VSWR", min: 1, max: 10, step: 0.1, format: (v: number) => `${v.toFixed(1)} : 1` }).on("change", () => { show(); a.redraw(); }); show();
    };
    listDetail([{ nodes: childrenOf("group/concepts") }], ["What it is", "How it affects", "Fixes", "Practical example", "Ideal vs real"], (n, pg) => {
      if (pg === "What it is") return sourced(n);
      if (pg === "How it affects" && n.id === "concept/vswr") return `<div class="at-two"><div><canvas class="at-swr" data-h="190" aria-label="Standing wave on a line"></canvas><div class="at-pane at-tp"></div></div><div class="at-swrout card2"></div></div><p class="at-note">Computed, not sourced: reflection from a load of VSWR × 50 Ω on a 50 Ω line; the dashed lines are the standing-wave envelope. Tested against the bench's line maths.</p>`;
      const hint = { "How it affects": "How it changes a real radio", Fixes: "Practical fixes", "Practical example": "A worked example", "Ideal vs real": "Ideal and real figures, with where each comes from" }[pg] ?? pg;
      return noSource(pg, n.name, hint);
    });
  }
  function hardware() {
    listDetail(["group/cables", "group/connectors", "group/passive"].map((g) => ({ title: byId.get(g)!.name, nodes: childrenOf(g) })), ["Overview", "Types", "Products", "Trade-offs"], (n, pg) => {
      if (pg === "Overview") return sourced(n);
      if (pg === "Products") return refBlock(refsFor(n, "vendor"), noSource("Products", n.name, "Manufacturer pages (pointers only)"));
      return noSource(pg, n.name, pg === "Types" ? "A sourced list of the types" : "A sourced comparison of the trade-offs");
    }, `<p class="at-lede">Cables, connectors and passive parts. Amplifiers, mixers, oscillators and filters are under <a href="#atlas/radio">Radio</a>.</p>`);
  }

  // ---- Reference ---------------------------------------------------------------------------------------------------
  function reference() {
    renderInsp(null, false); insp.innerHTML = `<h3>How links are checked</h3><div class="card2"><p>Every link is fetched by a script (the <b>verify-links</b> workflow). It records the status, where the request ended up and the page's own title. A link is shown as a link only when that check passed.</p><p>Links that are blocked, dead or not yet checked are listed without a link, so nothing points at a page nobody has seen.</p></div>`;
    const scope = focus && focus.id !== "spectrum" ? focus : null;
    const pool = scope ? refsFor(scope) : references, ok = references.filter((r) => r.verified).length;
    view.innerHTML = `<p class="at-lede">Curated pointers to credible public sources. We show each page's own title and who publishes it; we copy none of its content. ${ok} of ${references.length} links have passed a check so far.</p>
      ${scope ? `<p class="at-note">Showing links for <b>${esc(scope.name)}</b>. <a href="#atlas/reference">Show all</a></p>` : ""}
      ${SECTION_ORDER.map((s) => { const items = pool.filter((r) => r.link.section === s); return items.length ? `<h3 class="at-h">${esc(SECTION_LABEL[s])}</h3><div class="at-refs">${items.sort((a, b) => Number(b.verified) - Number(a.verified)).map(refCard).join("")}</div>` : ""; }).join("") || slot("Nothing here yet", "No reference is bound to this node.")}
      <p class="at-note">Region-specific rules (band plans, power limits) vary by country: the Regulations section lists each regulator's own tables.</p>`;
  }

  ({ spectrum, antennas, radio, concepts, hardware, reference })[tab]();
  return () => { stopAnims(); waveAnim?.stop(); ruler?.destroy(); };
}

export { FAMILIES, bands };
