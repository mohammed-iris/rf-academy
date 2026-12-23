// RF notebook: app shell and hash routing (#spectrum, #band-vhf, #<entry id>, #wifi …).
import "./style.css";
import { LESSONS } from "./lessons";
import { vault } from "./notebook";
import { BANDS } from "./spectrum-data";
import { esc } from "./views/format";
import { antennaPage } from "./antennaPage";
import { benchView } from "./views/bench";
import { chapterView, chapters, homeView, storyIndex } from "./views/story";
import { atlasMapView } from "./views/atlasmap";
import { ATLAS_TABS, atlasView } from "./views/atlas";
import { bands as atlasBands, toHash, uses as atlasUses } from "./atlas/data";
import { radarView } from "./views/radar";
import { LAB, fileExperiment, hrefOf } from "./experiments";
import { experimentView, labIndex } from "./views/experiment";
import { roadmapView, SHELVES } from "./views/roadmap";
import { entryView } from "./views/entry";
import { lessonView } from "./views/lesson";
import { linkBudgetView } from "./views/linkbudget";
import { spectrumView } from "./views/spectrum";

const app = document.querySelector<HTMLElement>("#app")!;
const groups = new Map<string, typeof vault.entries>();
for (const e of vault.entries.filter((x) => x.meta.level !== "story")) { const k = String(e.meta.level ?? "other"); groups.set(k, [...(groups.get(k) ?? []), e]); }
const LEVEL: Record<string, string> = { band: "Bands", use: "Uses", channel: "Channels", symbol: "Symbols", hardware: "Hardware", concept: "Concepts", other: "Other entries" };

/** Top-level sections. Each owns a sidebar; the sidebar is built per section so that new sections can add their own. */
type Section = "story" | "atlas" | "roadmap" | "lab";
const TABS: { id: Section; label: string; href: string }[] = [
  { id: "story", label: "Story", href: "#story" }, { id: "atlas", label: "Atlas", href: "#atlas" },
  { id: "roadmap", label: "Roadmap", href: "#roadmap" }, { id: "lab", label: "Lab", href: "#lab" },
];
const link = (href: string, text: string, extra = "") => `<a href="${esc(href)}" ${extra}>${text}</a>`;
const labLinks = () => LAB.map((g) => `<section><h3>${esc(g.title)}</h3><div class="nav">${g.items.map((x) => link(hrefOf(x), esc(x.title))).join("")}</div></section>`).join("");
// the Lab sidebar is a tree: groups fold, and the browser remembers which ones and whether the column is hidden
const memo = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode: fine */ } },
};
const folded = new Set((memo.get("rc-lab-folded") ?? "Earlier versions and designs").split("|"));
const labTree = () => LAB.map((g) => `<details data-g="${esc(g.title)}"${folded.has(g.title) ? "" : " open"}><summary>${esc(g.title)}<span>${g.items.length}</span></summary><div class="nav">${g.items.map((x) => link(hrefOf(x), esc(x.title))).join("")}</div></details>`).join("");
const SIDE: Record<Section, () => string> = {
  story: () => `<h3>Story</h3><div class="nav">${link("#story", "All chapters")}${chapters().map((e) => link(`#story/${e.meta.chapter}`, `${e.meta.chapter}. ${esc(e.title)}`)).join("")}</div>`,
  atlas: () => `<h3>Atlas</h3><div class="nav">${ATLAS_TABS.map(([id, label]) => link(`#atlas/${id}`, label)).join("")}</div>
    <h3>Bands and services</h3><div class="nav">${atlasBands.map((b) => link(`#atlas/spectrum/${toHash(b.id)}`, esc(b.name)) + atlasUses.filter((u) => u.parent === b.id).map((u) => link(`#atlas/spectrum/${toHash(u.id)}`, esc(u.name), 'class="sub"')).join("")).join("")}</div>
    <h3>Earlier pages</h3><div class="nav">${link("#atlas/map", "Map")}${link("#spectrum", "Spectrum (classic)")}${link("#antennas", "Antenna lessons")}</div>
    ${[...groups].map(([k, list]) => `<h3>${esc(LEVEL[k] ?? k)}</h3><div class="nav">${list.map((e) => link(`#${e.id}`, esc(e.title))).join("")}</div>`).join("")}
    <h3>Lessons</h3><div class="nav">${Object.entries(LESSONS).map(([k, l]) => link(`#${k}`, esc(l.title)) + (k === "wifi" ? link("#lab/link-budget", "Link budget and SNR", 'class="sub"') : "")).join("")}</div>`,
  roadmap: () => `<h3>Roadmap</h3><div class="nav">${link("#roadmap", "Overview")}${SHELVES.map((x) => link(`#roadmap/${x.id}`, esc(x.title))).join("")}</div>`,
  lab: () => `<div class="tree"><div class="nav">${link("#lab", "Radio Lab", 'class="root"')}</div><div class="tree-in">${labTree()}</div></div>`,
};

document.documentElement.classList.add("mode-beginner"); // plain names first, technical names beside them
app.className = "app";
app.innerHTML = `<header class="top"><button class="tg btn" aria-label="Show or hide the sidebar" aria-expanded="false">☰</button><a class="brand" href="#home">Resonant Curiosity <span>· Radio</span></a>
  <nav class="tabs" aria-label="Sections">${TABS.map((t) => { const a = `<a href="${t.href}" data-s="${t.id}">${t.label}</a>`; return t.id === "lab" ? `<span class="tabdrop">${a}<button class="drop" popovertarget="labmenu" aria-label="List of Lab experiments">▾</button></span>` : a; }).join("")}</nav>
  <div id="labmenu" class="labmenu" popover><a class="all" href="#lab">All experiments</a><div class="labmenu-g">${labLinks()}</div></div>
  <span class="crumb"></span><input type="search" list="entries" placeholder="Search entries" aria-label="Search entries"><datalist id="entries">${vault.entries.map((e) => `<option value="${esc(e.title)}">`).join("")}</datalist></header>
  <aside class="side" aria-label="Section navigation"></aside>
  <main class="main" tabindex="-1"></main><aside class="insp" aria-label="Inspector"></aside>`;
const main = app.querySelector<HTMLElement>(".main")!, insp = app.querySelector<HTMLElement>(".insp")!, crumb = app.querySelector<HTMLElement>(".crumb")!, side = app.querySelector<HTMLElement>(".side")!;
const tg = app.querySelector<HTMLButtonElement>(".tg")!;
// the Lab drop-down: opens under its tab, or above the bottom bar on a phone
const labMenu = app.querySelector<HTMLElement>("#labmenu")!, drop = app.querySelector<HTMLElement>(".drop")!;
labMenu.addEventListener("toggle", () => {
  if (!labMenu.matches(":popover-open")) return;
  const r = drop.parentElement!.getBoundingClientRect();
  labMenu.style.left = `${Math.max(8, Math.min(r.left, innerWidth - labMenu.offsetWidth - 8))}px`;
});
labMenu.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) labMenu.hidePopover(); });
// with a mouse it opens on hover; the short delay on leaving lets the pointer cross the gap to the menu
let closing = 0, hoverAt = -Infinity;
for (const zone of [drop.parentElement!, labMenu]) {
  zone.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(closing);
    if (zone !== labMenu && !labMenu.matches(":popover-open")) { labMenu.showPopover(); hoverAt = performance.now(); }
  });
  zone.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(closing); closing = window.setTimeout(() => labMenu.hidePopover(), 250); } });
}
drop.addEventListener("click", (e) => { if (performance.now() - hoverAt < 600) e.preventDefault(); }); // a click right after the hover must not close it again
const phone = () => window.matchMedia("(max-width:820px)").matches;
let sideOff = false, sideFor: Section | "" = "";
const setSide = (off: boolean) => { sideOff = off; app.classList.toggle("side-off", off); tg.setAttribute("aria-expanded", String(!off)); };
tg.onclick = () => { setSide(!sideOff); if (sideFor === "lab" && !phone()) memo.set("rc-lab-side", sideOff ? "off" : "on"); };
side.addEventListener("click", (e) => { // only a person's own folding is remembered, not a group opened to show the current page
  const d = (e.target as Element).closest("summary")?.parentElement as HTMLDetailsElement | null; if (!d?.dataset.g) return;
  if (d.open) folded.add(d.dataset.g); else folded.delete(d.dataset.g); // the click comes before the change
  memo.set("rc-lab-folded", [...folded].join("|"));
});
const search = app.querySelector<HTMLInputElement>("input[type=search]")!;
search.addEventListener("change", () => { const e = vault.resolve(search.value); if (e) { location.hash = e.id; search.value = ""; } });

let cleanup = () => {};
function route() {
  cleanup(); app.classList.remove("fit", "no-insp");
  let h = decodeURIComponent(location.hash.slice(1));
  if (h === "bench" || h.startsWith("bench/")) { h = h === "bench" ? "lab/chain" : "lab" + h.slice(5); history.replaceState(null, "", `#${h}`); } // the old name for the Lab
  if (h === "lab/tour") { h = "lab/chain"; history.replaceState(null, "", "#lab/chain"); } // the guided tour is gone; old links open the bench
  const entry = vault.byId.get(h), atlasCrumb = `<a href="#atlas">Atlas</a>`;
  let sec: Section | "" = "atlas", sideDefault = false; // sidebar hidden by default on reading and instrument pages
  if (entry) {
    const range = entry.meta.range as number[] | undefined, band = range && BANDS.find((b) => range[0] >= b.lo && range[0] < b.hi);
    crumb.innerHTML = `${atlasCrumb} › <a href="#spectrum">Spectrum</a> › ${band ? `<a href="#band-${band.name.toLowerCase()}">${band.name}</a> › ` : ""}<b>${esc(entry.title)}</b>`;
    cleanup = entryView(main, insp, entry);
  } else if (h === "" || h === "home") {
    sec = ""; crumb.innerHTML = ""; app.classList.add("no-insp"); sideDefault = true; insp.replaceChildren();
    cleanup = homeView(main);
  } else if (h === "story" || h.startsWith("story/")) {
    const n = Number(h.split("/")[1]); sec = "story"; sideDefault = true;
    crumb.innerHTML = n ? `<a href="#story">Story</a> › <b>Chapter ${n}</b>` : "";
    app.classList.add("no-insp"); insp.replaceChildren();
    cleanup = n ? chapterView(main, n) : storyIndex(main);
  } else if (h === "atlas/map") {
    crumb.innerHTML = `${atlasCrumb} › <b>Map</b>`; app.classList.add("no-insp"); insp.replaceChildren(); cleanup = atlasMapView(main);
  } else if (h === "atlas" || h.startsWith("atlas/")) {
    const [, t, sel] = h.split("/"), tab = ATLAS_TABS.find(([id]) => id === t)?.[0] ?? "spectrum";
    crumb.innerHTML = `${atlasCrumb} › <b>${ATLAS_TABS.find(([id]) => id === tab)![1]}</b>`;
    cleanup = atlasView(main, insp, tab, sel);
  } else if (h === "roadmap" || h.startsWith("roadmap/")) {
    sec = "roadmap"; crumb.innerHTML = ""; app.classList.add("no-insp"); insp.replaceChildren(); cleanup = roadmapView(main, h.split("/")[1]);
  } else if (h === "lab/link-budget" || h === "wifi-link-budget") {
    sec = "lab"; crumb.innerHTML = `<a href="#lab">Radio Lab</a> › <a href="#wifi">Wi-Fi</a> › <b>Link budget</b>`; app.classList.add("no-insp"); insp.replaceChildren(); cleanup = linkBudgetView(main);
  } else if (h === "lab/radar") {
    sec = "lab"; crumb.innerHTML = `<a href="#lab">Radio Lab</a> › <b>AESA radar</b>`;
    app.classList.add("fit", "no-insp"); insp.replaceChildren(); cleanup = radarView(main);
  } else if (h.startsWith("lab/") && fileExperiment(h.slice(4))) {
    const x = fileExperiment(h.slice(4))!;
    sec = "lab"; crumb.innerHTML = `<a href="#lab">Radio Lab</a> › <b>${esc(x.title)}</b>`;
    app.classList.add("fit", "no-insp"); insp.replaceChildren(); cleanup = experimentView(main, x);
  } else if (h.startsWith("lab/") && ["chain", "signal", "feed", "antenna", "path"].includes(h.slice(4))) {
    sec = "lab"; crumb.innerHTML = `<a href="#lab">Radio Lab</a> › <b>Transmit chain</b>`;
    app.classList.add("fit", "no-insp"); insp.replaceChildren(); cleanup = benchView(main, h.split("/")[1]);
  } else if (h === "lab" || h.startsWith("lab/")) {
    sec = "lab"; crumb.innerHTML = ""; app.classList.add("no-insp"); insp.replaceChildren(); cleanup = labIndex(main);
  } else if (h in LESSONS) {
    crumb.innerHTML = `${atlasCrumb} › <b>${esc(LESSONS[h].title)}</b>`;
    cleanup = lessonView(main, insp, h);
  } else if (h === "antennas") {
    crumb.innerHTML = `${atlasCrumb} › <b>Antennas</b>`; app.classList.add("no-insp"); insp.replaceChildren();
    const page = document.createElement("div"); page.className = "page antennas"; main.replaceChildren(page); antennaPage(page);
    cleanup = () => {};
  } else {
    const band = h.startsWith("band-") ? h.slice(5) : undefined, b = BANDS.find((x) => x.name.toLowerCase() === band);
    crumb.innerHTML = b ? `${atlasCrumb} › <a href="#spectrum">Spectrum</a> › <b>${b.name}</b>` : `${atlasCrumb} › <b>Spectrum</b>`;
    cleanup = spectrumView(main, insp, b ? band : undefined);
  }
  if (sec === "lab") sideDefault = memo.get("rc-lab-side") === "off";
  app.classList.toggle("no-side", sec === "");
  if (sec !== sideFor) { sideFor = sec; side.innerHTML = sec ? SIDE[sec]() : ""; setSide(sideDefault); }
  else setSide(sideOff);
  app.querySelectorAll<HTMLAnchorElement>(".tabs a").forEach((a) => { const on = a.dataset.s === sec; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const stage = /^lab\/(signal|feed|antenna|path)$/.test(h);
  [...side.querySelectorAll<HTMLAnchorElement>("a"), ...labMenu.querySelectorAll<HTMLAnchorElement>("a")].forEach((a) => a.classList.toggle("on", a.getAttribute("href") === `#${h}` || (h === "story" && a.getAttribute("href") === "#story") || (stage && a.getAttribute("href") === "#lab/chain") || (h === "wifi-link-budget" && a.getAttribute("href") === "#lab/link-budget")));
  const here = side.querySelector<HTMLElement>(".tree a.on"), fold = here?.closest("details"); if (fold) fold.open = true;
  if (phone()) setSide(true); else here?.scrollIntoView({ block: "nearest" }); // on a phone the sidebar is a drawer: closed after every move
  main.scrollTop = 0;
}
addEventListener("hashchange", route);
route();
