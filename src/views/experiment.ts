// Radio Lab index (#lab) and the viewer for standalone pages (#lab/<id>). The catalogue is src/experiments.ts.
// Pages are bundled as text and shown in a frame, so they keep working offline from the single file.
import { marked } from "marked";
import { LAB, byFile, hrefOf, type Experiment } from "../experiments";
import { el, esc } from "./format";
import three from "../../experiments/vendor/three.r128.min.txt?raw";

const raw = { ...import.meta.glob<string>(["../../docs/mockups/*.html", "../../experiments/*.{html,md}"], { query: "?raw", import: "default", eager: true }) };
const FILES = new Map(Object.entries(raw).map(([path, text]) => [path.split("/").pop()!, text]));

const thumbs = import.meta.glob<string>("../../experiments/thumbs/*.webp", { query: "?inline", import: "default", eager: true });
const thumb = (id: string) => thumbs[`../../experiments/thumbs/${id}.webp`];

/** Outside links open a new tab; links to another standalone page are handed to the app. */
const LINKS = `<script>addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href");
if(/^https?:/.test(h)){a.target="_blank";a.rel="noopener"}else if(/\\.html/.test(h)){e.preventDefault();parent.postMessage({labPage:h.replace(/[?#].*/,"").split("/").pop()},"*")}},true)</script>`;

/** No network at run time: web fonts are dropped (each page names a system fallback) and three.js r128 is the bundled copy. */
export function offline(html: string): string {
  return html.replace(/<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g, "")
    .replace(/<script[^>]+src="https:\/\/cdnjs[^"]*three\.min\.js"[^>]*><\/script>/, () => `<script>${three}</script>`)
    + LINKS;
}

export function labIndex(main: HTMLElement): () => void {
  const page = el("div", "page lab-index");
  page.innerHTML = `<h1>Radio Lab</h1><p class="lede">Simulations, interactive pages and notes on radio and radar. New here? <a href="#lab/tour">Take the 2-minute tour</a> of the transmit chain.</p>
    ${LAB.map((g) => `<section><h2>${esc(g.title)}</h2><div class="lab-cards">${g.items.map((x) => `<a class="rc-door" href="${hrefOf(x)}"><img src="${thumb(x.id)}" alt="" width="480" height="270"><b>${esc(x.title)}</b><span class="t">${esc(x.text)}</span><span class="k">${x.kind}</span></a>`).join("")}</div></section>`).join("")}`;
  main.replaceChildren(page);
  return () => {};
}

export function experimentView(main: HTMLElement, x: Experiment): () => void {
  const text = FILES.get(x.file!)!;
  if (x.file!.endsWith(".md")) {
    const page = el("div", "page lab-notes"); page.innerHTML = marked.parse(text, { async: false }) as string;
    main.replaceChildren(page);
    return () => {};
  }
  const url = URL.createObjectURL(new Blob([offline(text)], { type: "text/html;charset=utf-8" }));
  const frame = document.createElement("iframe"); frame.className = "lab-frame"; frame.title = x.title; frame.src = url; frame.allow = "fullscreen";
  main.replaceChildren(frame);
  const onMsg = (e: MessageEvent) => { if (e.source !== frame.contentWindow) return; const to = byFile(String(e.data?.labPage ?? "")); if (to) location.hash = hrefOf(to); };
  addEventListener("message", onMsg);
  return () => { removeEventListener("message", onMsg); frame.remove(); URL.revokeObjectURL(url); };
}
