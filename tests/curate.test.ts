import { describe, expect, it } from "vitest";
import treeJson from "../curation/atlas.tree.json";
import rmJson from "../curation/roadmap.syllabus.json";
import { creditLine, licence } from "../src/curate/licence.ts";
import { curateBindings, validateRoadmap, validateTree } from "../src/curate/pipeline.ts";
import type { AtlasTree, Fetch, Roadmap } from "../src/curate/types.ts";

// SYNTHETIC fixtures: they only have the shape of the real API replies, so the code can be tested offline.
// Their words are placeholders and are never written to src/curated/.
const reply = (body: unknown, status = 200, url?: string): Awaited<ReturnType<Fetch>> => ({ ok: status < 400, status, headers: { get: () => null }, json: async () => body, text: async () => String(body), url });
const fake = (routes: Record<string, unknown>): Fetch => async (url) => {
  const key = Object.keys(routes).find((k) => url.includes(k));
  return key ? reply(routes[key]) : reply({}, 404);
};
const o = (f: Fetch) => ({ fetch: f, userAgent: "test", now: "2026-01-02T00:00:00Z" });

describe("curation pipeline", () => {
  it("takes Wikipedia text verbatim with CC BY-SA attribution and pins the revision", async () => {
    const f = fake({ "page/summary/Test_band": { type: "standard", title: "Test band", extract: "PLACEHOLDER EXTRACT", description: "placeholder", revision: "123", wikibase_item: "Q1", content_urls: { desktop: { page: "https://en.wikipedia.org/wiki/Test_band" } } } });
    const { record, problems } = await curateBindings("band/test", [{ adapter: "wikipedia", role: "summary", ref: "Test band", expectTitle: "test" }], o(f));
    expect(problems).toEqual([]);
    const a = record.parts[0].attribution;
    expect(record.parts[0].text).toBe("PLACEHOLDER EXTRACT");
    expect(a.licence.spdx).toBe("CC-BY-SA-4.0");
    expect(a.revision).toBe("123");
    expect(creditLine(a)).toContain("Wikipedia contributors");
    expect(creditLine(a)).toContain("Used unchanged");
  });
  it("rejects disambiguation pages and wrong titles instead of showing them", async () => {
    const f = fake({ "summary/Mixer": { type: "disambiguation", title: "Mixer", extract: "x" }, "summary/Foo": { type: "standard", title: "Bar", extract: "x" } });
    const r = await curateBindings("x", [{ adapter: "wikipedia", role: "summary", ref: "Mixer" }, { adapter: "wikipedia", role: "summary", ref: "Foo", expectTitle: "foo" }], o(f));
    expect(r.record.parts).toHaveLength(0);
    expect(r.problems.map((p) => p.message).join("|")).toMatch(/disambiguation.*expected title/);
  });
  it("reads Wikidata quantities through the article's QID (CC0)", async () => {
    const f = fake({
      "summary/Test": { type: "standard", title: "Test", extract: "e", wikibase_item: "Q42" },
      "Q42.json": { entities: { Q42: { labels: { en: { value: "Test" } }, claims: { P1: [{ mainsnak: { datavalue: { value: { amount: "+3000", unit: "http://www.wikidata.org/entity/Q39369" } } } }] }, lastrevid: 9 } } },
    });
    const r = await curateBindings("n", [{ adapter: "wikipedia", role: "summary", ref: "Test" }, { adapter: "wikidata", role: "facts", ref: "via:wikipedia", props: ["P1"] }], o(f));
    expect(r.problems).toEqual([]);
    expect(r.record.parts[1].facts?.P1).toEqual([{ value: 3000, unit: "Q39369" }]);
    expect(r.record.parts[1].attribution.licence.spdx).toBe("CC0-1.0");
  });
  it("reads a book by ISBN and checks the title", async () => {
    const f = fake({ "isbn=1": { docs: [{ title: "Placeholder Antenna Book", author_name: ["A. Author"], first_publish_year: 2000, key: "/works/OL1W" }] } });
    const ok = await curateBindings("b", [{ adapter: "openlibrary", role: "book", ref: "1", expectTitle: "antenna" }], o(f));
    expect(ok.record.parts[0].book?.authors).toEqual(["A. Author"]);
    const bad = await curateBindings("b", [{ adapter: "openlibrary", role: "book", ref: "1", expectTitle: "cooking" }], o(f));
    expect(bad.problems).toHaveLength(1);
  });
  it("retries on 429 then succeeds, and refuses unknown licences", async () => {
    let n = 0;
    const f: Fetch = async () => (n++ === 0 ? { ...reply({}, 429), headers: { get: () => "0" } } : reply({ type: "standard", title: "T", extract: "e" }));
    const r = await curateBindings("t", [{ adapter: "wikipedia", role: "summary", ref: "T" }], o(f));
    expect(r.record.parts).toHaveLength(1);
    expect(() => licence("All-Rights-Reserved")).toThrow();
  });
});

describe("link verification", () => {
  const page = (title: string) => `<html><head><title>${title}</title><meta property="og:site_name" content="Placeholder Site"></head></html>`;
  it("records a live page's own title and site, as a pointer only", async () => {
    const f: Fetch = async (u) => reply(page("Placeholder &amp; Title"), 200, u);
    const r = await curateBindings("ref/x", [{ adapter: "link", role: "reference", ref: "https://example.org/a/b", group: "standard", expectTitle: "placeholder" }], o(f));
    expect(r.problems).toEqual([]);
    expect(r.record.parts[0].title).toBe("Placeholder & Title");
    expect(r.record.parts[0].link).toMatchObject({ url: "https://example.org/a/b", site: "Placeholder Site", group: "standard" });
    expect(r.record.parts[0].attribution.licence.spdx).toBe("pointer-only");
    expect(r.record.parts[0].text).toBeUndefined();
  });
  it("rejects dead links, moved-to-homepage links, http links and pages with no title", async () => {
    const f: Fetch = async (u) => (u.includes("gone") ? reply("", 404) : u.includes("moved") ? reply(page("Home"), 200, "https://example.org/") : reply("<html></html>", 200, u));
    const bad = (ref: string) => curateBindings("r", [{ adapter: "link", role: "reference", ref }], o(f)).then((r) => r.problems.length);
    expect(await bad("https://example.org/gone")).toBe(1);
    expect(await bad("https://example.org/moved")).toBe(1);
    expect(await bad("http://example.org/a")).toBe(1);
    expect(await bad("https://example.org/notitle")).toBe(1);
  });
});

describe("seed trees", () => {
  const tree = treeJson as unknown as AtlasTree;
  const rm = rmJson as unknown as Roadmap;
  it("are structurally valid", () => {
    expect(validateTree(tree)).toEqual([]);
    expect(validateRoadmap(rm, new Set(tree.nodes.map((n) => n.id)))).toEqual([]);
  });
  it("hold no prose of ours: every node carries only a name and source bindings", () => {
    for (const n of tree.nodes) expect(Object.keys(n).every((k) => ["id", "kind", "name", "parent", "range", "family", "type", "bindings", "edges"].includes(k))).toBe(true);
  });
  it("lay the ITU bands end to end", () => {
    const b = tree.nodes.filter((n) => n.kind === "band").map((n) => n.range!);
    for (let i = 1; i < b.length; i++) expect(b[i][0]).toBe(b[i - 1][1]);
  });
});
