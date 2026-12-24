// The published pages as plain HTML: what a search engine or a link preview reads before the app starts.
// Loaded by scripts/pages.mjs. No DOM. The app replaces the body with the interactive page.
import { marked } from "marked";
import { ADDRESSES, BASE, SITE, addressOf, urlOf, type Address } from "./addresses";
import { EXPERIMENTS } from "./experiments";
import { LESSONS } from "./lessons";
import { vault } from "./notebook";
import { pageText } from "./pagetext";
import { BANDS, USES } from "./spectrum-data";
import { linkify } from "./vault";

const notes = import.meta.glob("../experiments/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const md = (s: string) => marked.parse(linkify(s, vault), { async: false }) as string;
const hz = (f: number) => (f >= 1e9 ? `${f / 1e9} GHz` : f >= 1e6 ? `${f / 1e6} MHz` : `${f / 1e3} kHz`);
const table = (head: string[], rows: string[][]) => `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const AREA = { radio: "Radio", radar: "Radar" } as const;

/** The words of a page, from the same files the app shows. "My notes" is private to the notebook and stays out. */
export function words(a: Address): string {
  if (a.text) return pageText(a.text);
  const x = EXPERIMENTS.find((e) => `lab/${e.id}` === a.route);
  if (x?.file?.endsWith(".md")) return (marked.parse(notes[`../experiments/${x.file}`], { async: false }) as string).replace(/<h1[\s\S]*?<\/h1>/, "");
  const story = /^story\/(\d+)$/.exec(a.route), e = story ? vault.entries.find((v) => v.meta.level === "story" && String(v.meta.chapter) === story[1]) : vault.byId.get(a.route);
  if (e && story) return ["Question", "Opening", "The number", "After", "Turning point", "Takeaway"].map((k) => md(e.sections[k] ?? "")).join("");
  if (e) return Object.entries(e.sections).filter(([k]) => k !== "My notes").map(([k, v]) => `${k ? `<h2>${esc(k)}</h2>` : ""}${md(v.replace(/\nTo check against sources before publishing:[\s\S]*$/, ""))}`).join("");
  const l = LESSONS[a.route];
  if (l) return `<p>${esc(l.sub)}</p><h2>Terms</h2>${table(["Term", "Meaning", "Low", "High"], l.terms)}<h2>Best practices</h2><ul>${l.practices.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
  if (a.route === "spectrum" || a.route === "atlas") return `<h2>Bands</h2>${table(["Band", "Range", "Wavelength", "Uses"], BANDS.map((b) => [b.name, `${hz(b.lo)} to ${hz(b.hi)}`, b.wave, b.about]))}`
    + (a.route === "atlas" ? `<h2>Services</h2>${table(["Service", "Range (typical)"], USES.map((u) => [u.name, `${hz(u.lo)} to ${hz(u.hi)}`]))}<p>Band plans vary by country.</p>` : "");
  return "";
}

/** Links between pages use the published paths here, because a crawler ignores "#" addresses. */
const paths = (html: string) => html.replace(/href="#([^"]+)"/g, (all, route: string) => { const to = addressOf(route); return to ? `href="${urlOf(to.page)}${to.exact ? "" : `#${route}`}"` : all; });
const list = (section: Address["section"]) => `<ul>${ADDRESSES.filter((a) => a.section === section).map((a) => `<li><a href="${urlOf(a)}">${esc(a.name)}</a></li>`).join("")}</ul>`;

export function headOf(a: Address): string {
  const url = SITE + urlOf(a), title = `${a.title} · Mohammed Iris`, image = `${SITE}/og/${a.section === "radar" ? "radar" : a.kind === "Story" ? "story" : "chain"}.jpg`;
  const me = { "@type": "Person", "@id": `${SITE}/#me`, name: "Mohammed Iris", url: `${SITE}/` };
  const data = { "@context": "https://schema.org", "@graph": [
    { "@type": "LearningResource", "@id": url, url, name: a.title, description: a.about, learningResourceType: a.kind, inLanguage: "en", isAccessibleForFree: true, image, author: me },
    { "@type": "BreadcrumbList", itemListElement: [["Home", `${SITE}/`], [AREA[a.section], `${SITE}/${a.section}/`], [a.name, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
  ] };
  const og: [string, string][] = [["og:type", "article"], ["og:site_name", "Mohammed Iris"], ["og:title", a.title], ["og:description", a.about], ["og:url", url], ["og:image", image], ["og:image:width", "1200"], ["og:image:height", "630"]];
  return `<title>${esc(title)}</title>\n<meta name="description" content="${esc(a.about)}">\n<link rel="canonical" href="${url}">\n${og.map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).join("\n")}\n<meta name="twitter:card" content="summary_large_image">\n<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}
export const bodyOf = (a: Address) => `<main class="page lab-notes"><p><a href="/">Home</a> / <a href="/${a.section}/">${AREA[a.section]}</a></p><h1>${esc(a.name)}</h1><p>${esc(a.about)}</p>${paths(words(a))}<h2>${AREA[a.section]}</h2>${list(a.section)}</main>`;
export const indexBody = () => `<main class="page lab-notes"><h1>RF Academy</h1><h2>Radio</h2>${list("radio")}<h2>Radar</h2>${list("radar")}</main>`;
export { ADDRESSES, BASE, SITE, urlOf };
