// App shell and hash routing. The header, sidebar and path match the main site (src/site.ts).
import "./style.css";
import { FONT_CSS } from "./fonts";
import { find, LOGO, SECTIONS, siteRoot, type Hit, type SectionId } from "./site";
import { LESSONS } from "./lessons";
import { vault } from "./notebook";
import { BANDS } from "./spectrum-data";
import { current, esc } from "./views/format";
import { antennaPage } from "./antennaPage";
import { benchView } from "./views/bench";
import { chapters, storyView } from "./views/story";
import { ATLAS_TABS, atlasView } from "./views/atlas";
import { bands as atlasBands, toHash, uses as atlasUses } from "./atlas/data";
import { radarView } from "./views/radar";
import { ARCHIVE, EXPERIMENTS, LAB, ROADMAP, fileExperiment, hrefOf, sectionOf } from "./experiments";
import { experimentView } from "./views/experiment";
import { entryView } from "./views/entry";
import { lessonView } from "./views/lesson";
import { linkBudgetView } from "./views/linkbudget";
import { spectrumView } from "./views/spectrum";
import { SITE, addressOf, routeOfPath, urlOf, type Address } from "./addresses";
import { pageText } from "./pagetext";

document.head.append(Object.assign(document.createElement("style"), { textContent: FONT_CSS }));
document.documentElement.classList.add("mode-beginner"); // plain names first, technical names beside them
const ROOT = siteRoot(location.pathname), STORY = "From one electron to a radio link";
const app = document.querySelector<HTMLElement>("#app")!;
const link = (href: string, text: string, extra = "") => `<a href="${esc(href)}" ${extra}>${esc(text)}</a>`;
const group = (title: string, links: string) => `<h2>${esc(title)}</h2>${links}`;
const entries = vault.entries.filter((e) => e.meta.level !== "story" && e.id !== "library");

const BACK = `<a class="home" href="${ROOT}/"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9.5 3L4.5 8l5 5"/></svg>Main page</a>`;
const lab = (s: SectionId) => LAB.filter((g) => g.section === s).map((g) => group(g.title, g.items.map((x) => link(hrefOf(x), x.title)).join(""))).join("");
const SIDE: Record<SectionId, string> = {
  radio: BACK + group("Learn", link("#story/1", STORY, 'data-at="story"') + link("#roadmap", ROADMAP.title))
    + group("Reference", link("#atlas", "Spectrum atlas", 'data-at="atlas"') + Object.entries(LESSONS).map(([k, l]) => link(`#${k}`, l.title)).join("") + link("#antennas", "Antennas"))
    + lab("radio"),
  radar: BACK + lab("radar"),
};
const INDEX: Hit[] = [
  ...EXPERIMENTS.map((x) => ({ title: x.title, where: sectionOf(x.id) === "radar" ? "Radar" : "Radio", href: hrefOf(x), words: x.text })),
  { title: ROADMAP.title, where: "Radio", href: "#roadmap", words: ROADMAP.text },
  ...chapters().map((e) => ({ title: e.title, where: `Chapter ${e.meta.chapter}`, href: `#story/${e.meta.chapter}`, words: (e.sections.Question ?? "").trim() })),
  ...ATLAS_TABS.map(([id, label]) => ({ title: label, where: "Atlas", href: `#atlas/${id}`, words: "" })),
  ...[...atlasBands, ...atlasUses].map((n) => ({ title: n.name, where: "Atlas", href: `#atlas/spectrum/${toHash(n.id)}`, words: "band service spectrum" })),
  ...entries.filter((e) => !EXPERIMENTS.some((x) => x.page === `#${e.id}`)).map((e) => ({ title: e.title, where: "Notes", href: `#${e.id}`, words: String(e.meta.summary ?? "") })),
  ...Object.entries(LESSONS).map(([k, l]) => ({ title: l.title, where: "Radio", href: `#${k}`, words: l.sub })),
];

app.className = "app";
app.innerHTML = `<header class="top"><a class="brand" href="${ROOT}/">${LOGO}Resonant Curiosity</a>
  <button class="menu" aria-label="Menu" aria-expanded="false" aria-controls="nav"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h16M3 11h16M3 16h16"/></svg></button>
  <nav class="topnav" id="nav" aria-label="Main">${SECTIONS.map(([id, label]) => link(`${ROOT}/${id}/`, label, `data-s="${id}"`)).join("")}<span class="gap"></span>
    <div class="find"><input type="search" placeholder="Search" aria-label="Search" autocomplete="off"><ul hidden></ul></div>
    ${link(`${ROOT}/map/`, "Map")}${link(`${ROOT}/about/`, "About")}<div class="here"></div></nav></header>
  <aside class="side" aria-label="Section"></aside><nav class="path" aria-label="Breadcrumb"></nav>
  <main class="main" id="main" tabindex="-1"></main><aside class="insp" aria-label="Details"></aside>`;
const $ = <T extends HTMLElement>(q: string) => app.querySelector<T>(q)!;
const main = $(".main"), insp = $(".insp"), path = $(".path"), side = $(".side"), nav = $(".topnav"), here = $(".here"), menu = $<HTMLButtonElement>(".menu");
const setMenu = (open: boolean) => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); };
menu.onclick = () => setMenu(!nav.classList.contains("open"));

// search: results open under the box; arrows move through them, Enter opens the first, Escape closes
const box = $(".find"), input = box.querySelector("input")!, list = box.querySelector("ul")!;
const close = () => { list.hidden = true; };
input.addEventListener("input", () => {
  const hits = find(INDEX, input.value);
  list.innerHTML = hits.map((h) => `<li><a href="${esc(h.href)}">${esc(h.title)}<span>${esc(h.where)}</span></a></li>`).join("") || `<li class="none">No results</li>`;
  list.hidden = !input.value.trim();
});
input.addEventListener("keydown", (e) => { if (e.key === "Enter") list.querySelector("a")?.click(); });
list.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) { input.value = ""; close(); setMenu(false); } });
box.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { close(); input.focus(); return; }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const all: HTMLElement[] = [input, ...list.querySelectorAll("a")], i = all.indexOf(document.activeElement as HTMLElement);
  e.preventDefault(); all[Math.max(0, Math.min(all.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
});
document.addEventListener("click", (e) => { if (!box.contains(e.target as Node)) close(); });

/** Addresses that moved. The site has one home, so this app's bare address opens its section there. */
function moved(h: string): string | undefined {
  if (["", "home", "story", "lab"].includes(h)) return ROOT === "" && h !== "story" ? "home" : "story/1";
  if (h === "bench" || h === "lab/tour" || h === "bench/tour") return "lab/chain";
  if (h.startsWith("bench/")) return `lab${h.slice(5)}`;
  if (h === "wifi-link-budget") return "lab/link-budget";
  if (h === "lab/study-roadmap" || h.startsWith("roadmap/")) return "roadmap";
  if (h === "atlas/map") return "atlas";
  return h.startsWith("lab/") ? ARCHIVE[h.slice(4)]?.to.slice(1) : undefined;
}

/** Beside the main site every page has a path (src/addresses.ts). In a file or on localhost the "#" address stays. */
function settle(h: string): Address | undefined {
  const at = addressOf(h);
  if (ROOT === "" && at) history.replaceState(null, "", urlOf(at.page) + (at.exact ? "" : `#${h}`));
  return at?.page;
}
/** The words under a simulation. */
function about(a: Address) {
  const text = document.createElement("article"); text.className = "page lab-notes under"; text.innerHTML = pageText(a.text!);
  main.append(text); main.classList.add("has-text");
}

let cleanup = () => {}, shown = "", last = "";
function route() {
  let h = location.hash.slice(1) || routeOfPath(location.pathname) || "";
  try { h = decodeURIComponent(h); } catch { /* a damaged address, e.g. "#%": use it as it is */ }
  const to = moved(h);
  if (to === "home") { location.replace(`${ROOT}/radio/`); return; }
  if (to) { h = to; history.replaceState(null, "", `#${h}`); }
  const page = settle(h);
  if (h === last) return; // a "#" address and the path it turned into are one visit
  last = h;
  cleanup(); cleanup = () => {}; main.classList.remove("has-text");
  app.classList.remove("fit"); app.classList.add("no-insp"); insp.replaceChildren();
  let section: SectionId = "radio", at = `#${h}`, title = "", trail: [string, string][] = [], keep = false;
  const inspector = () => app.classList.remove("no-insp"), instrument = () => app.classList.add("fit");
  const entry = vault.byId.get(h), x = h === "roadmap" ? ROADMAP : h.startsWith("lab/") ? fileExperiment(h.slice(4)) : undefined;
  const atlas: [string, string] = ["#atlas", "Spectrum atlas"];
  if (h.startsWith("story/")) {
    const [, n, part] = h.split("/"), c = chapters().find((e) => String(e.meta.chapter) === n) ?? chapters()[0];
    title = c.title; trail = [["#story/1", STORY]]; at = "story"; keep = shown === "story";
    cleanup = storyView(main, Number(c.meta.chapter), part);
  } else if (x) {
    title = x.title; section = sectionOf(x.id); if (x.file!.endsWith(".html")) instrument(); cleanup = experimentView(main, x);
  } else if (h === "lab/link-budget") {
    title = "Wi-Fi link budget"; cleanup = linkBudgetView(main);
  } else if (h === "lab/radar") {
    title = "AESA radar"; section = "radar"; instrument(); cleanup = radarView(main);
  } else if (["lab/chain", "lab/signal", "lab/feed", "lab/antenna", "lab/path"].includes(h)) {
    title = "Transmit chain"; at = "#lab/chain"; instrument(); cleanup = benchView(main, h.split("/")[1]);
  } else if (entry) {
    title = entry.title; inspector(); cleanup = entryView(main, insp, entry);
  } else if (h in LESSONS) {
    title = LESSONS[h].title; cleanup = lessonView(main, h);
  } else if (h === "antennas") {
    title = "Antennas"; const page = document.createElement("div"); page.className = "page antennas"; main.replaceChildren(page); antennaPage(page);
  } else if (h === "spectrum" || h.startsWith("band-")) {
    const b = BANDS.find((v) => `band-${v.name.toLowerCase()}` === h);
    title = b ? b.name : "Bands"; trail = b ? [atlas, ["#spectrum", "Bands"]] : [atlas]; at = "atlas"; inspector();
    cleanup = spectrumView(main, insp, b?.name.toLowerCase());
  } else { // the atlas is also where an unknown address lands
    const [, t, sel] = h.split("/"), tab = ATLAS_TABS.find(([id]) => id === t) ?? ATLAS_TABS[0];
    title = tab[1]; trail = [atlas]; at = "atlas"; if (tab[0] === "spectrum") inspector(); cleanup = atlasView(main, insp, tab[0], sel);
  }
  shown = at;
  const label = SECTIONS.find(([id]) => id === section)![1];
  if (page?.text) about(page);
  document.title = page ? `${page.title} · Mohammed Iris` : `${title} · Resonant Curiosity`;
  if (page) { document.querySelector("link[rel=canonical]")?.setAttribute("href", SITE + urlOf(page)); document.querySelector("meta[name=description]")?.setAttribute("content", page.about); }
  path.innerHTML = [[`${ROOT}/`, "Home"], [`${ROOT}/${section}/`, label], ...trail].map(([to, t]) => `${link(to, t)}<span>/</span>`).join("") + `<b>${esc(title)}</b>`;
  // pages without a heading of their own (frames, the atlas, the bench) are named by the path
  if (!main.querySelector("h1")) { const b = path.querySelector("b")!; b.setAttribute("role", "heading"); b.setAttribute("aria-level", "1"); }
  if (side.dataset.s !== section) { side.dataset.s = section; side.innerHTML = here.innerHTML = SIDE[section]; }
  for (const a of app.querySelectorAll<HTMLAnchorElement>(".side a,.here a")) current(a, a.getAttribute("href") === at || a.dataset.at === at);
  for (const a of nav.querySelectorAll<HTMLAnchorElement>("[data-s]")) current(a, a.dataset.s === section);
  side.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  setMenu(false);
  if (!keep) main.scrollTop = 0;
}
addEventListener("hashchange", route); addEventListener("popstate", route);
route();
