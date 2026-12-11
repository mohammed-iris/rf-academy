// Atlas map: an interactive mind map of the radio world. Click a branch to open it; a solid node opens a page,
// a dashed node is planned. The tree itself is data in src/atlas-tree.ts.
import { ATLAS_TREE, layoutTree } from "../atlas-tree";
import { el, esc } from "./format";

const ROW = 56, COL = 34, W = 30; // row height in px; column step and node width in % of the map

export function atlasMapView(main: HTMLElement): () => void {
  const open = new Set<string>();
  const page = el("div", "page atlas-page");
  page.innerHTML = `<div class="rc-k hot">Atlas</div><h1>The map of radio</h1>
    <p class="lede">Click a branch to open it. Solid boxes open a page; dashed ones are topics still to come. The Spectrum ruler is the quickest way in.</p>
    <div class="amap" role="tree" aria-label="Atlas map"></div>
    <p class="cap">Each page will carry its sources. Real-world values say where they come from, or say typical.</p>`;
  const map = page.querySelector<HTMLElement>(".amap")!;
  function draw() {
    const { items, rows } = layoutTree(ATLAS_TREE, open), h = Math.max(1, rows) * ROW;
    map.style.height = `${h}px`;
    const x = (d: number) => d * COL;
    const paths = items.filter((i) => i.parent).map((i) => { const p = i.parent!, x0 = x(p.depth) + W, x1 = x(i.depth), y0 = p.row * ROW + ROW / 2, y1 = i.row * ROW + ROW / 2, m = (x0 + x1) / 2;
      return `<path d="M${x0} ${y0}C${m} ${y0} ${m} ${y1} ${x1} ${y1}" vector-effect="non-scaling-stroke"/>`; }).join("");
    const nodes = items.map(({ node: n, depth, row }) => {
      const kids = !!n.children?.length, isOpen = depth === 0 || open.has(n.id), pos = `left:${x(depth)}%;top:${row * ROW + 4}px;width:${W}%;height:${ROW - 8}px`;
      const body = `<b>${esc(n.label)}</b>${n.note && depth < 2 ? `<small>${esc(n.note)}</small>` : ""}`;
      if (depth === 0) return `<div class="an root" style="${pos}" role="treeitem">${body}</div>`;
      if (kids) return `<button class="an branch" style="${pos}" role="treeitem" aria-expanded="${isOpen}" data-id="${esc(n.id)}">${body}<i aria-hidden="true">${isOpen ? "−" : "+"}</i></button>`;
      return n.href ? `<a class="an leaf" style="${pos}" role="treeitem" href="${esc(n.href)}">${body}</a>` : `<div class="an leaf planned" style="${pos}" role="treeitem" title="Planned">${body}</div>`;
    }).join("");
    map.innerHTML = `<svg viewBox="0 0 100 ${h}" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>${nodes}`;
  }
  map.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button.branch"); if (!b) return;
    const id = b.dataset.id!; open.has(id) ? open.delete(id) : open.add(id); draw(); map.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
  });
  draw(); main.replaceChildren(page);
  return () => {};
}
