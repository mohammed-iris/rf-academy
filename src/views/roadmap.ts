// Roadmap: where syllabus, textbooks, certifications and tutorials will be curated. Only the frame lives here;
// the curation framework (sources, free and open first, API collection) is built separately.
import { el, esc } from "./format";

export const SHELVES = [
  { id: "syllabus", title: "Syllabus", text: "What an RF engineer learns, in order, from decibels to radar." },
  { id: "textbooks", title: "Reference textbooks", text: "Free and open texts first, then the classics." },
  { id: "certifications", title: "Certification programmes", text: "Amateur radio licences and professional RF credentials." },
  { id: "tutorials", title: "Tutorials and video", text: "Lectures and channels worth your time." },
] as const;

export function roadmapView(main: HTMLElement, shelf?: string): () => void {
  const page = el("div", "page roadmap-page");
  page.innerHTML = `<div class="rc-k hot">Roadmap</div><h1>Your route into RF</h1>
    <p class="lede">Curated, not written here: every item will point to its source, with free and open material first.</p>
    <div class="cards rm-shelves">${SHELVES.map((s) => `<a class="card${s.id === shelf ? " on" : ""}" id="${s.id}" href="#roadmap/${s.id}"><b>${esc(s.title)}</b><p>${esc(s.text)}</p><span class="r">Coming soon</span></a>`).join("")}</div>
    <p class="cap">A first sketch of the syllabus is in the <a href="./mockups/roadmap.html">roadmap mock-up</a>.</p>`;
  main.replaceChildren(page);
  if (shelf) page.querySelector(`#${CSS.escape(shelf)}`)?.scrollIntoView({ block: "nearest" });
  return () => {};
}
