// The frame shared with the main site (github.com/mohammed-iris/mohammed-iris.github.io, src/layouts/Base.astro).
// Keep the sections, their order and the logo the same in both.

/** Published next to the main site, links are root-relative, so they also work under a custom domain. Elsewhere (a file, localhost) they are absolute. */
export const siteRoot = (path: string) => (/^\/rf-academy(\/|$)/.test(path) ? "" : "https://mohammed-iris.github.io");

export type SectionId = "radio" | "radar";
export const SECTIONS = [["radio", "Radio"], ["radar", "Radar"], ["networks", "Networks"], ["apps", "Apps"], ["3d", "3D"]] as const;
export const LOGO = `<svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15.5" fill="none" stroke="var(--trace)" stroke-width="1.5"/><path d="M5 17c3-9 5-9 8 0s5 9 8 0 5-9 8 0" fill="none" stroke="var(--b-ctl)" stroke-width="2" stroke-linecap="round"/></svg>`;

export interface Hit { title: string; where: string; href: string; words: string }
/** Every word typed must match; titles come before descriptions. */
export function find(index: Hit[], query: string, most = 8): Hit[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const inTitle = (h: Hit) => Number(h.title.toLowerCase().includes(words[0]));
  return index.filter((h) => { const t = `${h.title} ${h.where} ${h.words}`.toLowerCase(); return words.every((w) => t.includes(w)); })
    .sort((a, b) => inTitle(b) - inTitle(a)).slice(0, most);
}
