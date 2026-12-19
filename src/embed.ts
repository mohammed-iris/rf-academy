// External tool embed: the free rftools.io RF Link Budget calculator (https://rftools.io/embed/docs/).
// Pure URL building, so it is testable. The frame is only created when the reader asks for it (see views/linkbudget.ts),
// so the offline single-file build makes no network request on its own.
export const RFTOOLS_PAGE = "https://rftools.io/calculators/rf/rf-link-budget/";
export const RFTOOLS_EMBED = "https://rftools.io/embed/rf-link-budget/";

/** Six hex digits from any computed "rgb(r, g, b)" colour, as the embed's e_accent wants (no #). */
export function hex6(css: string): string | null {
  const m = css.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return m ? [m[1], m[2], m[3]].map((x) => Math.min(255, Number(x)).toString(16).padStart(2, "0")).join("") : null;
}

/** Embed address. Theme is light or dark; accent is six hex digits or null. Parameters per rftools.io/embed/docs. */
export function embedUrl(theme: "light" | "dark", accent: string | null): string {
  const q = new URLSearchParams({ e_theme: theme, e_via: "iframe", e_font: "system", e_radius: "8" });
  if (accent && /^[0-9a-f]{6}$/i.test(accent)) q.set("e_accent", accent.toLowerCase());
  return `${RFTOOLS_EMBED}?${q}`;
}
