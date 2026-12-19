// Radio Lab: animations that live here, and links to the matching calculators on rftools.io (embedded on request).
// The site keeps to curated content and animation; every calculation is rftools.io's, so there is no maths of our own to maintain.
import { CALCS, CALC_GROUPS, RFTOOLS_ROOT, calcById, calcPage, embedUrl, hex6, type Calc } from "../embed";
import { el, esc, themeColours } from "./format";

/** Animations that run on this site. */
export const LAB_ANIMS = [
  { href: "#lab/chain", title: "Transmit chain bench", text: "Carrier, modulation, feed line and antenna in one scene, with the field around it.", atlas: ["Transmitter", "Power amplifier", "Antenna"] },
  { href: "#standing-waves", title: "Standing waves and VSWR", text: "Watch a wave bounce back from a mismatched load and the standing pattern build up.", atlas: ["Antenna", "Monopole antenna"] },
  { href: "#rubber-duck-antenna", title: "Rubber duck antenna", text: "Why the short whip on a handheld radio or router works, and what it gives up.", atlas: ["Monopole antenna", "Wi-Fi 2.4 GHz"] },
  { href: "#story/1", title: "From one electron", text: "How one accelerating charge makes a ripple that travels outward.", atlas: ["Antenna"] },
  { href: "#story/3", title: "Size matters", text: "Why an antenna's length in wavelengths decides how it radiates.", atlas: ["Dipole antenna", "Yagi–Uda antenna"] },
  { href: "#story/4", title: "Switching on", text: "What happens in the cable and antenna in the first nanoseconds after a transmitter starts.", atlas: ["Transmitter", "Antenna"] },
] as const;

const ext = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>`;
const chips = (l: readonly string[]) => `<div class="lab-pairs">${l.map((x) => `<span>${esc(x)}</span>`).join("")}</div>`;

export function labHubView(main: HTMLElement, group?: string): () => void {
  const page = el("div", "page lab-hub");
  const groups = (Object.keys(CALC_GROUPS) as Calc["group"][]).filter((g) => !group || group === "all" || group === g);
  const showAnim = !group || group === "all" || group === "anim";
  page.innerHTML = `<div class="rc-k">Radio Lab</div><h1>See it move here. Work it out on rftools.io.</h1>
    <p class="lede">This site keeps to curated explanations and animations computed from the physics. Every calculator is rftools.io's: open it here on request, or on its own page. Calculators are tools for real numbers; typical values and legal limits vary by country.</p>
    ${showAnim ? `<h2>Animations</h2><div class="lab-cards">${LAB_ANIMS.map((a) => `<a class="lab-card" href="${a.href}"><b>${esc(a.title)}</b><p>${esc(a.text)}</p>${chips(a.atlas)}<span class="go">Open animation →</span></a>`).join("")}</div>` : ""}
    ${groups.map((g) => `<h2>${esc(CALC_GROUPS[g])} <span class="rc-k">rftools.io</span></h2><div class="lab-cards">${CALCS.filter((c) => c.group === g).map((c) => `<a class="lab-card" href="#lab/calc/${c.id}"><b>${esc(c.title)}</b><p>${esc(c.text)}</p>${chips(c.atlas)}<span class="go">Open calculator →</span></a>`).join("")}</div>`).join("")}
    <p class="cap">Calculators are made by <a href="${RFTOOLS_ROOT}" target="_blank" rel="noopener">rftools.io</a>, a separate free site. Opening one contacts rftools.io, so it needs a connection; nothing loads until you ask.</p>`;
  main.replaceChildren(page);
  return () => {};
}

/** One calculator: click to load the rftools.io embed, with a plain link as the fallback. */
export function calcView(main: HTMLElement, id: string): () => void {
  const c = calcById(id) ?? CALCS[0];
  const page = el("div", "page lab-calc");
  page.innerHTML = `<div class="rc-k">Calculator · rftools.io</div><h1>${esc(c.title)}</h1><p class="lede">${esc(c.text)}</p>
    <div class="lab-frame" data-body><button class="btn pri" data-load>Load the calculator here</button> <a class="btn" href="${calcPage(c)}" target="_blank" rel="noopener">Open on rftools.io ${ext}</a></div>
    <p class="cap">External tool, not part of RF Academy. It is free, made by rftools.io, and always shows a “Powered by rftools.io” link. Loading it contacts rftools.io, so it needs a connection.</p>
    <h2>Related in the Atlas</h2>${chips(c.atlas)}
    <p class="cap"><a href="#lab">← Back to the Lab</a></p>`;
  main.replaceChildren(page);
  const body = page.querySelector<HTMLElement>("[data-body]")!;
  page.querySelector<HTMLButtonElement>("[data-load]")!.onclick = () => {
    const probe = themeColours(page, ["trace", "panel"]), bg = (hex6(probe.panel) ?? "ffffff").match(/../g)!.map((x) => parseInt(x, 16)), dark = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2] < 128;
    const fr = el("iframe"); fr.src = embedUrl(dark ? "dark" : "light", hex6(probe.trace), c.id); fr.title = `${c.title} (external, rftools.io)`; fr.loading = "lazy"; fr.className = "lab-ext-frame";
    body.replaceChildren(fr);
  };
  return () => {};
}
