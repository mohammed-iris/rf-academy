// The viewer for standalone pages (#lab/<id>, #roadmap). The catalogue is src/experiments.ts.
// Pages are bundled as text and shown in a frame, so they keep working offline from the single file.
import { marked } from "marked";
import { hrefOfFile, type Experiment } from "../experiments";
import { FONT_CSS } from "../fonts";
import { el } from "./format";
import three from "../../experiments/vendor/three.r128.min.txt?raw";

const raw = import.meta.glob<string>([
  "../../docs/mockups/{antenna-length-lab,one-electron,roadmap,standing-waves}.html",
  "../../experiments/{electron-ripples,matched-filter,radiating-electron,surface-radar-trainer}.html", "../../experiments/*.md",
], { query: "?raw", import: "default", eager: true });
const FILES = new Map(Object.entries(raw).map(([path, text]) => [path.split("/").pop()!, text]));

/** Outside links open a new tab; links to another standalone page are handed to the app. */
const LINKS = `<script>addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href");
if(/^https?:/.test(h)){a.target="_blank";a.rel="noopener"}else if(/\\.html/.test(h)){e.preventDefault();parent.postMessage({labPage:h.replace(/[?#].*/,"").split("/").pop()},"*")}},true)</script>`;

// The shared palette under every name the standalone pages use for it. Field, trace and plot colours are left alone.
const names = { ground: ["bg"], panel: ["panel", "surface"], raised: ["panel2", "soft", "surf", "fig"], line: ["line"], ink: ["ink", "fg"], muted: ["muted", "mut", "mute", "dim"] };
const palette = (c: Record<keyof typeof names, string>) => (Object.keys(names) as (keyof typeof names)[]).flatMap((k) => names[k].map((n) => `--${n}:${c[k]}`)).join(";");
const DARK = palette({ ground: "#081116", panel: "#0d1a21", raised: "#15262f", line: "#18303a", ink: "#e3eef0", muted: "#8aa2a9" });
const LIGHT = palette({ ground: "#f6f7f4", panel: "#ffffff", raised: "#eef1ee", line: "#d3dad7", ink: "#10191d", muted: "#51605f" });
const SERIF = `"Newsreader",Charter,Georgia,serif`, SANS = `"IBM Plex Sans",system-ui,sans-serif`;
/** The shared look, added after a page's own styles. `dark` pages draw on dark only and keep it in a light theme. */
export const frameStyle = (dark = false) => `<style>${FONT_CSS}
:root:root:root{${dark ? DARK : LIGHT};--font-display:${SERIF};--display:${SERIF};--font-body:${SANS};--body:${SANS};--sans:${SANS};scrollbar-width:none}
${dark ? "" : `@media(prefers-color-scheme:dark){:root:root:root{${DARK}}}`}
body,button,input,select,textarea{font-family:${SANS}!important}h1,h2{font-family:${SERIF}!important;font-weight:400!important;letter-spacing:-.012em!important}h1{font-size:28px!important;line-height:1.15!important}</style>`;

/** No network at run time: web fonts are replaced by the bundled ones and three.js r128 is the bundled copy. */
export function offline(html: string, dark = false): string {
  return html.replace(/<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g, "")
    .replace(/<script[^>]+src="https:\/\/cdnjs[^"]*three\.min\.js"[^>]*><\/script>/, () => `<script>${three}</script>`)
    .replace(/<\/style>(?![\s\S]*<\/style>)/, () => `</style>${frameStyle(dark)}`) + LINKS;
}

export function experimentView(main: HTMLElement, x: Experiment): () => void {
  const text = FILES.get(x.file!)!;
  if (x.file!.endsWith(".md")) {
    const page = el("div", "page lab-notes"); page.innerHTML = marked.parse(text, { async: false }) as string;
    main.replaceChildren(page);
    return () => {};
  }
  const url = URL.createObjectURL(new Blob([offline(text, x.dark)], { type: "text/html;charset=utf-8" }));
  const frame = document.createElement("iframe"); frame.className = "lab-frame"; frame.title = x.title; frame.src = url; frame.allow = "fullscreen";
  main.replaceChildren(frame);
  const onMsg = (e: MessageEvent) => { if (e.source !== frame.contentWindow) return; const to = hrefOfFile(String(e.data?.labPage ?? "")); if (to) location.hash = to; };
  addEventListener("message", onMsg);
  return () => { removeEventListener("message", onMsg); frame.remove(); URL.revokeObjectURL(url); };
}
