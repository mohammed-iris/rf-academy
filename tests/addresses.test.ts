import { describe, expect, it } from "vitest";
import { ADDRESSES, addressOf, routeOfPath, urlOf } from "../src/addresses";
import { EXPERIMENTS, hrefOf } from "../src/experiments";
import { bodyOf, headOf, words } from "../src/published";

describe("published addresses", () => {
  it("gives every page one path, title and description of its own", () => {
    for (const k of ["route", "path", "title", "about"] as const) expect(new Set(ADDRESSES.map((a) => a[k])).size, k).toBe(ADDRESSES.length);
    for (const a of ADDRESSES) { expect(a.path).toMatch(/^[a-z0-9-]+(\/[a-z0-9-]+)?$/); expect(a.title.length, a.title).toBeLessThanOrEqual(50); expect(a.about.length, a.about).toBeLessThanOrEqual(160); }
  });
  it("covers the whole catalogue", () => { for (const x of EXPERIMENTS) expect(addressOf(hrefOf(x).slice(1))?.exact, x.id).toBe(true); });
  it("opens the same route from the path", () => {
    for (const a of ADDRESSES) expect(routeOfPath(urlOf(a))).toBe(a.route);
    for (const p of ["/rf-academy/", "/rf-academy/index.html", "/", "/wifi/"]) expect(routeOfPath(p)).toBeUndefined();
  });
  it("keeps parts of a page on that page", () => {
    expect(addressOf("story/4/try")).toMatchObject({ exact: false, page: { route: "story/4" } });
    expect(addressOf("lab/feed")?.page.route).toBe("lab/chain");
    expect(addressOf("band-vhf")?.page.route).toBe("spectrum");
    expect(addressOf("library")).toBeUndefined();
  });
  it("has readable text without the app, and never publishes My notes", () => {
    for (const a of ADDRESSES) { if (a.route !== "antennas") expect(words(a).replace(/<[^>]+>/g, " ").split(/\s+/).length, a.route).toBeGreaterThan(90); expect(bodyOf(a)).not.toContain("My notes"); expect(bodyOf(a).toLowerCase()).not.toMatch(/\bkinks?\b/); }
  });
  it("writes valid structured data", () => { for (const a of ADDRESSES) expect(JSON.parse(headOf(a).match(/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"]).toHaveLength(2); });
});
