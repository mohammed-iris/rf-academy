// RF notebook: app shell and hash routing (#spectrum, #band-vhf, #<entry id>, #wifi …).
import "./style.css";
import { LESSONS } from "./lessons";
import { vault } from "./notebook";
import { BANDS } from "./spectrum-data";
import { esc } from "./views/format";
import { antennaPage } from "./antennaPage";
import { benchView } from "./views/bench";
import { coreView } from "./views/core";
import { chapterView, chapters, homeView, storyIndex } from "./views/story";
import { mode, setMode } from "./tour";
import { entryView } from "./views/entry";
import { lessonView } from "./views/lesson";
import { spectrumView } from "./views/spectrum";

const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const app = document.querySelector<HTMLElement>("#app")!;
const groups = new Map<string, typeof vault.entries>();
for (const e of vault.entries.filter((x) => x.meta.level !== "story")) { const k = String(e.meta.level ?? "other"); groups.set(k, [...(groups.get(k) ?? []), e]); }
const LEVEL: Record<string, string> = { band: "Bands", use: "Uses", channel: "Channels", symbol: "Symbols", hardware: "Hardware", concept: "Concepts", other: "Other entries" };

app.className = "app";
app.innerHTML = `<header class="top"><button class="tg btn" aria-label="Menu" aria-expanded="false">☰</button><a class="brand" href="#home">Resonant Curiosity <span>· Radio</span></a><span class="crumb"></span>
  <div class="modesw" role="group" aria-label="Level of detail"><button data-mode="beginner" title="Plain names first, advanced settings folded away">Beginner</button><button data-mode="engineer" title="Every setting and technical name">Engineer</button></div><input type="search" list="entries" placeholder="Search entries" aria-label="Search entries"><datalist id="entries">${vault.entries.map((e) => `<option value="${esc(e.title)}">`).join("")}</datalist></header>
  <nav class="rail" aria-label="Sections"><a href="#home" title="Radio home" data-r="home">${icon('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>')}</a><a href="#story" title="Story" data-r="story">${icon('<path d="M5 4h10a4 4 0 014 4v12H9a4 4 0 01-4-4zM9 8h6M9 12h6"/>')}</a><a href="#spectrum" title="Atlas: the spectrum" data-r="spectrum">${icon('<path d="M2 12h3l2-7 4 14 3-10 2 3h6"/>')}</a><a href="#bench" title="Transmit Chain Bench" data-r="bench">${icon('<path d="M3 12h4l2-5 3 10 2-5h7M18 6v12"/>')}</a><a href="#wifi" title="Lessons" data-r="lesson">${icon('<path d="M4 6h16M4 12h10M4 18h6"/>')}</a></nav>
  <aside class="side" aria-label="Navigation"><h3>Explore</h3><div class="nav"><a href="#home">Radio home</a><a href="#story">Story</a><a href="#spectrum">Atlas: spectrum</a></div>
  <h3>Story</h3><div class="nav">${chapters().map((e) => `<a href="#story/${e.meta.chapter}">${e.meta.chapter}. ${esc(e.title)}</a>`).join("")}</div>
  <h3>Labs</h3><div class="nav"><a href="#bench">Transmit Chain Bench</a></div>
  <h3>Bands</h3><div class="nav">${BANDS.map((b) => `<a href="#band-${b.name.toLowerCase()}"><span class="sw" style="background:${b.colour}"></span>${b.name}</a>`).join("")}</div>
  ${[...groups].map(([k, list]) => `<h3>${esc(LEVEL[k] ?? k)}</h3><div class="nav">${list.map((e) => `<a href="#${esc(e.id)}">${esc(e.title)}</a>`).join("")}</div>`).join("")}
  <h3>Lessons</h3><div class="nav">${Object.entries(LESSONS).map(([k, l]) => `<a href="#${k}">${esc(l.title)}</a>`).join("")}<a href="#antennas">Antennas</a></div></aside>
  <main class="main" tabindex="-1"></main><aside class="insp" aria-label="Inspector"></aside>`;
const main = app.querySelector<HTMLElement>(".main")!, insp = app.querySelector<HTMLElement>(".insp")!, crumb = app.querySelector<HTMLElement>(".crumb")!;
const tg = app.querySelector<HTMLButtonElement>(".tg")!;
tg.onclick = () => tg.setAttribute("aria-expanded", String(app.classList.toggle("menu")));
const modeBtns = app.querySelectorAll<HTMLButtonElement>("[data-mode]");
const showMode = () => modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode())));
modeBtns.forEach((b) => b.addEventListener("click", () => { setMode(b.dataset.mode as "beginner" | "engineer"); showMode(); }));
setMode(mode()); showMode();
const search = app.querySelector<HTMLInputElement>("input[type=search]")!;
search.addEventListener("change", () => { const e = vault.resolve(search.value); if (e) { location.hash = e.id; search.value = ""; } });

let cleanup = () => {};
function route() {
  cleanup(); app.classList.remove("menu", "wide", "page-wide");
  const h = decodeURIComponent(location.hash.slice(1)), entry = vault.byId.get(h);
  let r = "spectrum";
  if (entry) {
    const range = entry.meta.range as number[] | undefined, band = range && BANDS.find((b) => range[0] >= b.lo && range[0] < b.hi);
    crumb.innerHTML = `<a href="#spectrum">Spectrum</a> › ${band ? `<a href="#band-${band.name.toLowerCase()}">${band.name}</a> › ` : ""}<b>${esc(entry.title)}</b>`;
    cleanup = entryView(main, insp, entry); r = "entry";
  } else if (h === "" || h === "home") {
    crumb.innerHTML = ""; app.classList.add("wide", "page-wide"); insp.replaceChildren();
    cleanup = homeView(main); r = "home";
  } else if (h === "story" || h.startsWith("story/")) {
    const n = Number(h.split("/")[1]);
    crumb.innerHTML = n ? `<a href="#home">Radio</a> › <a href="#story">Story</a> › <b>Chapter ${n}</b>` : `<a href="#home">Radio</a> › <b>Story</b>`;
    app.classList.add("wide", "page-wide"); insp.replaceChildren();
    cleanup = n ? chapterView(main, n) : storyIndex(main); r = "story";
  } else if (h === "core") {
    crumb.innerHTML = `Labs › <b>Core scene (prototype)</b>`;
    app.classList.add("wide", "page-wide"); insp.replaceChildren();
    cleanup = coreView(main); r = "core";
  } else if (h === "bench" || h.startsWith("bench/")) {
    crumb.innerHTML = `Labs › <b>Transmit Chain Bench</b>`;
    app.classList.add("wide"); insp.replaceChildren();
    cleanup = benchView(main, h.split("/")[1]); r = "bench";
  } else if (h in LESSONS) {
    crumb.innerHTML = `<a href="#spectrum">Spectrum</a> › <b>${esc(LESSONS[h].title)}</b>`;
    cleanup = lessonView(main, insp, h); r = "lesson";
  } else if (h === "antennas") {
    crumb.innerHTML = `<a href="#spectrum">Spectrum</a> › <b>Antennas</b>`;
    const page = document.createElement("div"); page.className = "page antennas"; main.replaceChildren(page); antennaPage(page);
    cleanup = () => {}; r = "lesson";
  } else {
    const band = h.startsWith("band-") ? h.slice(5) : undefined, b = BANDS.find((x) => x.name.toLowerCase() === band);
    crumb.innerHTML = b ? `<a href="#spectrum">Spectrum</a> › <b>${b.name}</b>` : "<b>Spectrum</b>";
    cleanup = spectrumView(main, insp, b ? band : undefined);
  }
  app.querySelectorAll<HTMLAnchorElement>(".side a, .rail a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === `#${h}` || (!h && a.getAttribute("href") === "#home") || a.dataset.r === r || (r === "bench" && a.getAttribute("href") === "#bench")));
  main.scrollTop = 0;
}
addEventListener("hashchange", route);
route();
